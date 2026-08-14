import type { ProjectDocumentV1, StudioElement } from './project'

export type DiagnosticSeverity = 'error' | 'warning' | 'info' | 'pass'

export interface DiagnosticFinding {
  id: string
  category: 'geometry' | 'optical' | 'legibility' | 'export'
  severity: DiagnosticSeverity
  title: string
  detail: string
  elementIds: string[]
  metric?: string
  waived: boolean
}

export interface SolverSnapshot {
  status: 'idle' | 'loading' | 'under' | 'fully' | 'conflict' | 'unavailable'
  dof: number | null
  conflicts: string[]
  revision?: number
  elapsedMs?: number
}

function areaAndCenter(element: StudioElement): { area: number; x: number; y: number } | null {
  if (!element.visible || element.type === 'reference' || element.type === 'line' || element.type === 'arc' || element.type === 'path') return null
  if (element.type === 'circle') return { area: Math.PI * element.r ** 2, x: element.cx, y: element.cy }
  if (element.type === 'ellipse') return { area: Math.PI * element.rx * element.ry, x: element.cx, y: element.cy }
  if (element.type === 'polygon') {
    const area = element.sides * element.r ** 2 * Math.sin((Math.PI * 2) / element.sides) / 2
    return { area, x: element.cx, y: element.cy }
  }
  return { area: element.width * element.height, x: element.x + element.width / 2, y: element.y + element.height / 2 }
}

function minimumFeature(element: StudioElement): number | null {
  switch (element.type) {
    case 'circle': return element.r * 2
    case 'ellipse': return Math.min(element.rx, element.ry) * 2
    case 'rect':
    case 'roundRect':
    case 'reference': return Math.min(element.width, element.height)
    case 'line': return element.style.strokeWidth || 6
    case 'arc': return element.style.strokeWidth || 6
    case 'polygon': return element.r
    case 'path': return element.style.strokeWidth || null
  }
}

function isWaived(project: ProjectDocumentV1, id: string): boolean {
  return project.waivers.some((waiver) => waiver.diagnosticId === id)
}

interface SamplePoint { x: number; y: number }

function orientation(a: SamplePoint, b: SamplePoint, c: SamplePoint): number {
  return (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)
}

function segmentsCross(a: SamplePoint, b: SamplePoint, c: SamplePoint, d: SamplePoint): boolean {
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)
  return o1 * o2 < 0 && o3 * o4 < 0
}

function pathSelfIntersects(pathData: string): boolean | null {
  if (typeof document === 'undefined') return null
  try {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', pathData)
    const length = path.getTotalLength()
    const steps = Math.max(24, Math.min(240, Math.ceil(length / 8)))
    const points = Array.from({ length: steps + 1 }, (_, index) => path.getPointAtLength(length * index / steps))
    for (let i = 0; i < points.length - 1; i += 1) {
      for (let j = i + 2; j < points.length - 1; j += 1) {
        if (i === 0 && j === points.length - 2) continue
        if (segmentsCross(points[i], points[i + 1], points[j], points[j + 1])) return true
      }
    }
    return false
  } catch {
    return null
  }
}

function circleGap(first: Extract<StudioElement, { type: 'circle' }>, second: Extract<StudioElement, { type: 'circle' }>): number {
  const distance = Math.hypot(first.cx - second.cx, first.cy - second.cy)
  return distance >= first.r + second.r
    ? distance - first.r - second.r
    : Math.abs(first.r - second.r) > distance
      ? Math.abs(first.r - second.r) - distance
      : 0
}

export function analyzeProject(project: ProjectDocumentV1, solver: SolverSnapshot): DiagnosticFinding[] {
  const findings: DiagnosticFinding[] = []
  const visible = project.elements.filter((element) => element.visible && element.type !== 'reference')
  const constrained = new Set(project.constraints.filter((constraint) => constraint.enabled).flatMap((constraint) => constraint.targets))
  const unconstrained = visible.filter((element) => !constrained.has(element.id))
  const pathElements = visible.filter((element): element is Extract<StudioElement, { type: 'path' }> => element.type === 'path')
  const openPaths = pathElements.filter((element) => !element.closed)
  const circles = visible.filter((element): element is Extract<StudioElement, { type: 'circle' }> => element.type === 'circle')
  const metrics = visible.map(areaAndCenter).filter((value): value is NonNullable<typeof value> => value !== null)
  const totalArea = metrics.reduce((sum, item) => sum + item.area, 0)

  const constraintId = 'geometry-constraints'
  findings.push({
    id: constraintId,
    category: 'geometry',
    severity: solver.status === 'conflict' ? 'error' : unconstrained.length > 0 || solver.status === 'under' ? 'warning' : 'pass',
    title: solver.status === 'conflict' ? '约束存在冲突' : unconstrained.length > 0 ? '仍有自由几何' : '约束关系稳定',
    detail: solver.status === 'conflict'
      ? `求解器保留了最后稳定结果；冲突项 ${solver.conflicts.length} 条。`
      : `${constrained.size}/${visible.length} 个可见对象已进入约束关系。`,
    elementIds: unconstrained.map((element) => element.id),
    metric: solver.dof === null ? undefined : `${solver.dof} DOF`,
    waived: isWaived(project, constraintId),
  })

  const checkedPaths = pathElements.map((element) => ({ id: element.id, intersects: pathSelfIntersects(element.pathData) }))
  const selfIntersecting = checkedPaths.filter((value) => value.intersects === true)
  const uncheckedPathCount = checkedPaths.filter((value) => value.intersects === null).length
  const selfId = 'geometry-self-intersections'
  findings.push({
    id: selfId,
    category: 'geometry',
    severity: selfIntersecting.length ? 'error' : uncheckedPathCount ? 'info' : 'pass',
    title: selfIntersecting.length ? '路径存在自交' : uncheckedPathCount ? '部分路径无法采样' : '未发现路径自交',
    detail: selfIntersecting.length
      ? '基于路径长度均匀采样发现轮廓交叉，导出前应复核节点。'
      : uncheckedPathCount ? '当前运行环境无法测量 SVG 路径；此项未被判定为通过。' : '采样检查未发现非相邻线段交叉。',
    elementIds: selfIntersecting.map((value) => value.id),
    metric: `${selfIntersecting.length}`,
    waived: isWaived(project, selfId),
  })

  const openId = 'geometry-open-paths'
  findings.push({
    id: openId,
    category: 'geometry',
    severity: openPaths.length ? 'warning' : 'pass',
    title: openPaths.length ? '存在开放路径' : '轮廓均已闭合',
    detail: openPaths.length ? '开放路径不会形成填充轮廓，请确认它们是否只作为线性元素使用。' : '未发现开放的填充路径。',
    elementIds: openPaths.map((element) => element.id),
    metric: `${openPaths.length}`,
    waived: isWaived(project, openId),
  })

  const suspiciousRadii: string[] = []
  for (let i = 0; i < circles.length; i += 1) {
    for (let j = i + 1; j < circles.length; j += 1) {
      const delta = Math.abs(circles[i].r - circles[j].r) / Math.max(circles[i].r, circles[j].r)
      if (delta > 0.005 && delta < 0.05) suspiciousRadii.push(circles[i].id, circles[j].id)
    }
  }
  const roundRects = visible.filter((element): element is Extract<StudioElement, { type: 'roundRect' }> => element.type === 'roundRect')
  if (roundRects.length > 1) {
    const mean = roundRects.reduce((sum, element) => sum + element.radius, 0) / roundRects.length
    roundRects.forEach((element) => { if (mean > 0 && Math.abs(element.radius - mean) / mean > 0.05) suspiciousRadii.push(element.id) })
  }
  const curvatureId = 'geometry-curvature-consistency'
  findings.push({
    id: curvatureId,
    category: 'geometry',
    severity: suspiciousRadii.length ? 'warning' : 'pass',
    title: suspiciousRadii.length ? '近似半径并不一致' : '未发现可疑半径漂移',
    detail: suspiciousRadii.length ? '发现看似重复但相差 0.5%–5% 的圆半径，或偏离同组均值的圆角。' : '重复曲率没有落入可疑的近似区间。',
    elementIds: [...new Set(suspiciousRadii)],
    waived: isWaived(project, curvatureId),
  })

  const nearPairs: string[] = []
  for (let i = 0; i < circles.length; i += 1) {
    for (let j = i + 1; j < circles.length; j += 1) {
      const distance = Math.hypot(circles[i].cx - circles[j].cx, circles[i].cy - circles[j].cy)
      if (distance > 0 && distance < project.artboard.width * 0.004) nearPairs.push(circles[i].id, circles[j].id)
    }
  }
  const duplicateId = 'geometry-near-duplicates'
  findings.push({
    id: duplicateId,
    category: 'geometry',
    severity: nearPairs.length ? 'warning' : 'pass',
    title: nearPairs.length ? '发现近重复圆心' : '没有近重复圆心',
    detail: nearPairs.length ? '极近但不重合的圆心可能是意外偏差。' : '圆心关系没有落入 4/1000 画板宽度的可疑区间。',
    elementIds: [...new Set(nearPairs)],
    waived: isWaived(project, duplicateId),
  })

  const centerX = project.artboard.width / 2
  const centerY = project.artboard.height / 2
  const leftWeight = metrics.filter((item) => item.x < centerX).reduce((sum, item) => sum + item.area, 0)
  const rightWeight = metrics.filter((item) => item.x >= centerX).reduce((sum, item) => sum + item.area, 0)
  const topWeight = metrics.filter((item) => item.y < centerY).reduce((sum, item) => sum + item.area, 0)
  const bottomWeight = metrics.filter((item) => item.y >= centerY).reduce((sum, item) => sum + item.area, 0)
  const horizontalImbalance = totalArea ? Math.abs(leftWeight - rightWeight) / totalArea : 0
  const verticalImbalance = totalArea ? Math.abs(topWeight - bottomWeight) / totalArea : 0
  const weightId = 'optical-directional-weight'
  findings.push({
    id: weightId,
    category: 'optical',
    severity: Math.max(horizontalImbalance, verticalImbalance) > 0.35 ? 'warning' : 'info',
    title: '四向视觉重量估算',
    detail: '按对象面积和中心所在半区估算左右、上下差异；它是复核线索，不是对称性要求。',
    elementIds: [],
    metric: `H ${(horizontalImbalance * 100).toFixed(0)}% · V ${(verticalImbalance * 100).toFixed(0)}%`,
    waived: isWaived(project, weightId),
  })

  const centroid = totalArea > 0
    ? {
        x: metrics.reduce((sum, item) => sum + item.area * item.x, 0) / totalArea,
        y: metrics.reduce((sum, item) => sum + item.area * item.y, 0) / totalArea,
      }
    : { x: project.artboard.width / 2, y: project.artboard.height / 2 }
  const centerOffset = Math.hypot(centroid.x - project.artboard.width / 2, centroid.y - project.artboard.height / 2)
  const opticalId = 'optical-centroid'
  findings.push({
    id: opticalId,
    category: 'optical',
    severity: centerOffset > project.artboard.width * 0.06 ? 'warning' : 'info',
    title: '面积质心偏移',
    detail: '这是测量值，不是必须归零的错误；非对称标志经常有意保留偏移。',
    elementIds: [],
    metric: `${centerOffset.toFixed(1)} u`,
    waived: isWaived(project, opticalId),
  })

  const positiveGaps: number[] = []
  for (let i = 0; i < circles.length; i += 1) {
    for (let j = i + 1; j < circles.length; j += 1) {
      const gap = circleGap(circles[i], circles[j])
      if (gap > 0) positiveGaps.push(gap)
    }
  }
  const minGap = positiveGaps.length ? Math.min(...positiveGaps) : null
  const gapAt16 = minGap === null ? null : minGap / project.artboard.width * 16
  const negativeSpaceId = 'legibility-negative-space'
  findings.push({
    id: negativeSpaceId,
    category: 'legibility',
    severity: gapAt16 !== null && gapAt16 < 1 ? 'warning' : minGap === null ? 'info' : 'pass',
    title: minGap === null ? '负空间需要目视复核' : gapAt16 !== null && gapAt16 < 1 ? '最小负空间可能闭合' : '圆形负空间可保留',
    detail: minGap === null ? '当前对象没有可测量的正圆边界间隙。' : `圆边界最小正间隙约 ${minGap.toFixed(1)} u，在 16 px 输出时约 ${gapAt16?.toFixed(2)} px。`,
    elementIds: [],
    metric: minGap === null ? undefined : `${minGap.toFixed(1)} u`,
    waived: isWaived(project, negativeSpaceId),
  })

  const adjusted = visible.filter((element) => {
    const value = element.optical
    return value.dx !== 0 || value.dy !== 0 || value.scaleX !== 1 || value.scaleY !== 1 || value.rotation !== 0
  })
  const deltaId = 'optical-deltas'
  findings.push({
    id: deltaId,
    category: 'optical',
    severity: adjusted.length ? 'info' : 'pass',
    title: adjusted.length ? '已记录光学校正' : '未使用光学校正',
    detail: adjusted.length ? '所有偏移都与基础几何分离，可在 X-Ray 模式中复核。' : '最终轮廓与基础几何完全一致。',
    elementIds: adjusted.map((element) => element.id),
    metric: `${adjusted.length} 项`,
    waived: isWaived(project, deltaId),
  })

  const featureValues = visible.map(minimumFeature).filter((value): value is number => value !== null && value > 0)
  const minFeature = featureValues.length ? Math.min(...featureValues) : 0
  const pixelsAt16 = minFeature / project.artboard.width * 16
  const legibilityId = 'legibility-min-feature'
  findings.push({
    id: legibilityId,
    category: 'legibility',
    severity: pixelsAt16 < 1 ? 'warning' : 'pass',
    title: pixelsAt16 < 1 ? '小尺寸特征可能消失' : '最小特征可保留',
    detail: `按 16 px 输出估算，最小特征约为 ${pixelsAt16.toFixed(2)} px。`,
    elementIds: [],
    metric: `${minFeature.toFixed(1)} u`,
    waived: isWaived(project, legibilityId),
  })

  const exportId = 'export-integrity'
  const invalid = visible.filter((element) => element.style.opacity === 0 || element.style.fill === '#ffffff' && project.artboard.background === '#ffffff')
  findings.push({
    id: exportId,
    category: 'export',
    severity: invalid.length ? 'info' : 'pass',
    title: invalid.length ? '存在低可见性对象' : '导出结构完整',
    detail: invalid.length ? '透明或与背景同色的对象仍会保留在工程中，请确认用途。' : '可见对象均具有可导出的矢量外观。',
    elementIds: invalid.map((element) => element.id),
    waived: isWaived(project, exportId),
  })

  return findings
}
