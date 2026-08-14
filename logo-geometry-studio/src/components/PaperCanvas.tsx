import { useEffect, useMemo, useRef, useState } from 'react'
import paper from 'paper'
import { renderProject, fitView } from '../domain/geometry'
import type { ProjectDocumentV1, StudioElement } from '../domain/project'
import { defaultOptical, defaultStyle, pathDataFromNodes, uid } from '../domain/project'
import { createElement, useStudioStore } from '../store/studio'

interface PointValue { x: number; y: number }

function snapPoint(point: PointValue, grid: number, enabled: boolean): PointValue {
  if (!enabled) return point
  return { x: Math.round(point.x / grid) * grid, y: Math.round(point.y / grid) * grid }
}

function addGridAndGuides(scope: paper.PaperScope, project: ProjectDocumentV1, gridVisible: boolean): void {
  const artboard = scope.project.getItem({ match: (item: paper.Item) => item.data.role === 'artboard' })
  if (!artboard) return
  let anchor = artboard
  const addLine = (from: paper.Point, to: paper.Point, color: string, width: number, dash?: number[]) => {
    const line = new scope.Path.Line(from, to)
    line.strokeColor = new scope.Color(color)
    line.strokeWidth = width
    line.strokeScaling = false
    line.opacity = 0.72
    if (dash) line.dashArray = dash
    line.data = { role: 'guide' }
    line.insertAbove(anchor)
    anchor = line
  }

  if (gridVisible) {
    for (let x = project.artboard.grid; x < project.artboard.width; x += project.artboard.grid) {
      const major = x % (project.artboard.grid * 5) === 0
      addLine(new scope.Point(x, 0), new scope.Point(x, project.artboard.height), major ? '#d7dde6' : '#e9edf2', major ? 0.8 : 0.5)
    }
    for (let y = project.artboard.grid; y < project.artboard.height; y += project.artboard.grid) {
      const major = y % (project.artboard.grid * 5) === 0
      addLine(new scope.Point(0, y), new scope.Point(project.artboard.width, y), major ? '#d7dde6' : '#e9edf2', major ? 0.8 : 0.5)
    }
  }

  project.guides.filter((guide) => guide.visible).forEach((guide) => {
    if (guide.type === 'vertical') addLine(new scope.Point(guide.value, 0), new scope.Point(guide.value, project.artboard.height), '#2556d9', 1, [9, 7])
    if (guide.type === 'horizontal') addLine(new scope.Point(0, guide.value), new scope.Point(project.artboard.width, guide.value), '#2556d9', 1, [9, 7])
    if (guide.type === 'circle') {
      const circle = new scope.Path.Circle(new scope.Point(project.artboard.width / 2, project.artboard.height / 2), guide.value)
      circle.strokeColor = new scope.Color('#2556d9')
      circle.strokeWidth = 1
      circle.strokeScaling = false
      circle.dashArray = [9, 7]
      circle.opacity = 0.72
      circle.data = { role: 'guide' }
      circle.insertAbove(anchor)
      anchor = circle
    }
    if (guide.type === 'radial') {
      const cx = guide.value
      const cy = guide.secondary ?? guide.value
      for (let angle = 0; angle < 360; angle += 30) {
        const rad = angle * Math.PI / 180
        const length = Math.max(project.artboard.width, project.artboard.height)
        addLine(new scope.Point(cx, cy), new scope.Point(cx + Math.cos(rad) * length, cy + Math.sin(rad) * length), '#8f98a8', 0.8, [5, 8])
      }
    }
    if (guide.type === 'golden') {
      const width = project.artboard.width * 0.62
      const height = width / 1.61803398875
      const rect = new scope.Path.Rectangle(new scope.Rectangle((project.artboard.width - width) / 2, (project.artboard.height - height) / 2, width, height))
      rect.strokeColor = new scope.Color('#16836e')
      rect.strokeWidth = 1
      rect.strokeScaling = false
      rect.dashArray = [6, 8]
      rect.opacity = 0.7
      rect.data = { role: 'guide' }
      rect.insertAbove(anchor)
      anchor = rect
    }
  })
}

function addReferenceLayers(scope: paper.PaperScope, project: ProjectDocumentV1): void {
  const artboard = scope.project.getItem({ match: (item: paper.Item) => item.data.role === 'artboard' })
  if (!artboard) return
  project.elements.forEach((element) => {
    if (element.type !== 'reference' || !element.visible) return
    const raster = new scope.Raster({ source: element.src, position: new scope.Point(element.x + element.width / 2, element.y + element.height / 2) })
    raster.opacity = element.style.opacity
    raster.data = { elementId: element.id, view: 'reference' }
    raster.onLoad = () => {
      raster.fitBounds(new scope.Rectangle(element.x, element.y, element.width, element.height), true)
      scope.view.update()
    }
    raster.insertAbove(artboard)
  })
}

export function PaperCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const scopeRef = useRef<paper.PaperScope | null>(null)
  const dragRef = useRef<{
    kind: 'draw' | 'move' | 'pen'
    start: PointValue
    last: PointValue
    before: ProjectDocumentV1
    points: PointValue[]
  } | null>(null)
  const [draft, setDraft] = useState<StudioElement | null>(null)
  const [cursor, setCursor] = useState<PointValue | null>(null)
  const [xrayOpacity, setXrayOpacity] = useState(34)

  const project = useStudioStore((state) => state.project)
  const selectedIds = useStudioStore((state) => state.selectedIds)
  const tool = useStudioStore((state) => state.tool)
  const mode = useStudioStore((state) => state.mode)
  const zoom = useStudioStore((state) => state.zoom)
  const gridVisible = useStudioStore((state) => state.gridVisible)
  const snapEnabled = useStudioStore((state) => state.snapEnabled)
  const setSelected = useStudioStore((state) => state.setSelected)
  const setZoom = useStudioStore((state) => state.setZoom)
  const addElement = useStudioStore((state) => state.addElement)
  const moveSelectedTransient = useStudioStore((state) => state.moveSelectedTransient)
  const commitTransient = useStudioStore((state) => state.commitTransient)

  const renderDocument = useMemo(() => draft ? { ...project, elements: [...project.elements, draft] } : project, [draft, project])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const scope = new paper.PaperScope()
    scope.setup(canvas)
    scopeRef.current = scope
    const observer = new ResizeObserver(([entry]) => {
      const state = useStudioStore.getState()
      fitView(scope, entry.contentRect.width, entry.contentRect.height, state.project, state.zoom)
      scope.view.update()
    })
    observer.observe(container)
    return () => {
      observer.disconnect()
      scope.project.remove()
      scopeRef.current = null
    }
  }, [])

  useEffect(() => {
    const scope = scopeRef.current
    const container = containerRef.current
    if (!scope || !container) return
    const { booleanErrors } = renderProject(scope, renderDocument, mode, selectedIds)
    addReferenceLayers(scope, renderDocument)
    addGridAndGuides(scope, renderDocument, gridVisible)
    if (mode === 'xray') {
      scope.project.getItems({ match: (item: paper.Item) => item.data.view === 'geometry' }).forEach((item) => {
        item.opacity = xrayOpacity / 100
      })
    }
    fitView(scope, container.clientWidth, container.clientHeight, renderDocument, zoom)
    scope.view.update()
    if (booleanErrors.length) useStudioStore.getState().setNotification(`布尔运算未收敛：${booleanErrors.join(', ')}`)
  }, [gridVisible, mode, renderDocument, selectedIds, xrayOpacity, zoom])

  const eventPoint = (event: React.PointerEvent<HTMLCanvasElement>): PointValue | null => {
    const scope = scopeRef.current
    if (!scope) return null
    const rect = event.currentTarget.getBoundingClientRect()
    const projectPoint = scope.view.viewToProject(new scope.Point(event.clientX - rect.left, event.clientY - rect.top))
    return snapPoint({ x: projectPoint.x, y: projectPoint.y }, project.artboard.grid, snapEnabled && tool !== 'select')
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const scope = scopeRef.current
    const point = eventPoint(event)
    if (!scope || !point) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const before = structuredClone(project)

    if (tool === 'select') {
      const hit = scope.project.hitTest(new scope.Point(point.x, point.y), { fill: true, stroke: true, tolerance: 10 / scope.view.zoom })
      const id = hit?.item.data.elementId as string | undefined
      if (!id || hit?.item.data.role === 'guide' || hit?.item.data.role === 'artboard') {
        setSelected([])
        return
      }
      const additive = event.shiftKey
      const next = additive ? [...new Set([...selectedIds, id])] : selectedIds.includes(id) ? selectedIds : [id]
      setSelected(next)
      if (project.elements.some((element) => element.id === id && !element.locked)) {
        dragRef.current = { kind: 'move', start: point, last: point, before, points: [] }
      }
      return
    }

    if (tool === 'pen') {
      dragRef.current = { kind: 'pen', start: point, last: point, before, points: [point] }
      return
    }

    dragRef.current = { kind: 'draw', start: point, last: point, before, points: [] }
    setDraft(createElement(tool, point, { x: point.x + 8, y: point.y + 8 }))
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const point = eventPoint(event)
    if (!point) return
    setCursor(point)
    const drag = dragRef.current
    if (!drag) return
    if (drag.kind === 'draw') {
      setDraft(createElement(tool, drag.start, point))
      drag.last = point
    } else if (drag.kind === 'move') {
      moveSelectedTransient(point.x - drag.last.x, point.y - drag.last.y)
      drag.last = point
    } else if (drag.kind === 'pen') {
      if (Math.hypot(point.x - drag.last.x, point.y - drag.last.y) > 6) {
        drag.points.push(point)
        drag.last = point
        const scope = scopeRef.current
        if (scope && drag.points.length > 1) {
          const path = new scope.Path({ segments: drag.points.map((value) => new scope.Point(value.x, value.y)), insert: false })
          path.simplify(2.5)
          path.smooth({ type: 'continuous' })
          const nodes = path.segments.map((segment) => ({
            x: segment.point.x,
            y: segment.point.y,
            handleIn: { x: segment.handleIn.x, y: segment.handleIn.y },
            handleOut: { x: segment.handleOut.x, y: segment.handleOut.y },
          }))
          setDraft({
            id: 'draft-path', type: 'path', name: '路径草稿', visible: true, locked: false,
            pathData: pathDataFromNodes(nodes, false), nodes, closed: false,
            style: { ...defaultStyle, stroke: '#181b20', strokeWidth: 8 }, optical: { ...defaultOptical },
          })
          path.remove()
        }
      }
    }
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    const drag = dragRef.current
    dragRef.current = null
    if (!drag) return
    if (drag.kind === 'move') {
      commitTransient(drag.before, '移动对象')
    } else if (draft) {
      const finalElement = draft.id === 'draft-path' ? { ...draft, id: uid('path') } : draft
      addElement(finalElement, drag.kind === 'pen' ? '添加贝塞尔路径' : '添加几何对象')
      setDraft(null)
    }
  }

  return (
    <div ref={containerRef} className="canvas-stage" data-testid="canvas-stage">
      <canvas
        ref={canvasRef}
        className={`paper-canvas tool-${tool}`}
        aria-label="Logo 几何编辑画布"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={(event) => {
          event.preventDefault()
          setZoom(zoom * (event.deltaY > 0 ? 0.9 : 1.1))
        }}
      />
      <div className="canvas-rulers" aria-hidden="true">
        <span className="ruler-corner">u</span>
        <span className="ruler-top" />
        <span className="ruler-left" />
      </div>
      {mode === 'xray' && (
        <label className="xray-control">
          <span>X-Ray</span>
          <input
            aria-label="构造线透明度"
            type="range"
            min="8"
            max="80"
            value={xrayOpacity}
            onChange={(event) => setXrayOpacity(Number(event.target.value))}
          />
          <output>{xrayOpacity}%</output>
        </label>
      )}
      <div className="canvas-readout" aria-live="polite">
        <span>{Math.round(zoom * 100)}%</span>
        <span>{cursor ? `${cursor.x.toFixed(1)}, ${cursor.y.toFixed(1)}` : '—, —'}</span>
        <span>{project.artboard.width} × {project.artboard.height}</span>
      </div>
    </div>
  )
}
