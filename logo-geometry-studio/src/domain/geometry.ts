import paper from 'paper'
import type { BooleanNode, CanvasMode, ProjectDocumentV1, StudioElement } from './project'
import { elementCenter } from './transforms'

function applyStyle(item: paper.Item, element: StudioElement, mode: CanvasMode): void {
  const construction = mode === 'geometry'
  item.fillColor = construction || element.type === 'line' || element.type === 'arc'
    ? null
    : new paper.Color(element.style.fill)
  item.strokeColor = new paper.Color(
    construction ? '#2556d9' : element.style.stroke ?? element.style.fill,
  )
  item.strokeWidth = construction ? 1.25 : Math.max(element.style.strokeWidth, element.type === 'line' || element.type === 'arc' ? 6 : 0)
  item.opacity = construction ? 0.72 : element.style.opacity
  item.strokeScaling = false
  item.data = { elementId: element.id }
}

function createPathItem(scope: paper.PaperScope, element: StudioElement, mode: CanvasMode): paper.Item {
  let item: paper.Item
  switch (element.type) {
    case 'circle':
      item = new scope.Path.Circle(new scope.Point(element.cx, element.cy), element.r)
      break
    case 'ellipse':
      item = new scope.Path.Ellipse({
        center: new scope.Point(element.cx, element.cy),
        radius: new scope.Size(element.rx, element.ry),
      })
      item.rotate(element.rotation)
      break
    case 'rect':
    case 'roundRect':
      item = new scope.Path.Rectangle({
        rectangle: new scope.Rectangle(element.x, element.y, element.width, element.height),
        radius: element.type === 'roundRect' ? element.radius : 0,
      })
      item.rotate(element.rotation)
      break
    case 'line':
      item = new scope.Path.Line(new scope.Point(element.x1, element.y1), new scope.Point(element.x2, element.y2))
      break
    case 'arc': {
      const start = new scope.Point(
        element.cx + Math.cos(element.startAngle) * element.r,
        element.cy + Math.sin(element.startAngle) * element.r,
      )
      const middleAngle = (element.startAngle + element.endAngle) / 2
      const through = new scope.Point(
        element.cx + Math.cos(middleAngle) * element.r,
        element.cy + Math.sin(middleAngle) * element.r,
      )
      const end = new scope.Point(
        element.cx + Math.cos(element.endAngle) * element.r,
        element.cy + Math.sin(element.endAngle) * element.r,
      )
      item = new scope.Path.Arc(start, through, end)
      break
    }
    case 'polygon':
      item = new scope.Path.RegularPolygon(new scope.Point(element.cx, element.cy), element.sides, element.r)
      item.rotate(element.rotation)
      break
    case 'path': {
      const path = element.nodes
        ? new scope.Path({
            segments: element.nodes.map((node) => ({
              point: new scope.Point(node.x, node.y),
              handleIn: new scope.Point(node.handleIn.x, node.handleIn.y),
              handleOut: new scope.Point(node.handleOut.x, node.handleOut.y),
            })),
          })
        : new scope.Path(element.pathData)
      path.closed = element.closed
      item = path
      break
    }
    case 'reference': {
      const placeholder = new scope.Path.Rectangle(new scope.Rectangle(element.x, element.y, element.width, element.height))
      placeholder.fillColor = new scope.Color('#e8ebf0')
      placeholder.strokeColor = new scope.Color('#8f98a8')
      placeholder.dashArray = [8, 8]
      item = placeholder
      break
    }
  }

  applyStyle(item, element, mode)
  item.data = { ...item.data, view: mode === 'geometry' ? 'geometry' : 'final' }
  if (mode !== 'geometry') {
    const center = elementCenter(element)
    item.translate(new scope.Point(element.optical.dx, element.optical.dy))
    item.scale(element.optical.scaleX, element.optical.scaleY, new scope.Point(center.x, center.y))
    item.rotate(element.optical.rotation, new scope.Point(center.x, center.y))
  }
  return item
}

function booleanResult(
  scope: paper.PaperScope,
  node: BooleanNode,
  project: ProjectDocumentV1,
  mode: CanvasMode,
  cache: Map<string, paper.Item>,
): paper.Item | null {
  const resolve = (id: string): paper.Item | null => {
    const cached = cache.get(id)
    if (cached) return cached.clone({ insert: false })
    const element = project.elements.find((candidate) => candidate.id === id)
    if (element) return createPathItem(scope, element, mode)
    const nested = project.booleans.find((candidate) => candidate.id === id)
    if (nested) return booleanResult(scope, nested, project, mode, cache)
    return null
  }

  const operands = node.operands.map(resolve).filter((item): item is paper.Item => item !== null)
  if (operands.length < 2) return null
  let result = operands[0]
  try {
    for (const operand of operands.slice(1)) {
      const pathResult = node.operation === 'unite'
        ? (result as paper.PathItem).unite(operand as paper.PathItem, { insert: false })
        : node.operation === 'subtract'
          ? (result as paper.PathItem).subtract(operand as paper.PathItem, { insert: false })
          : node.operation === 'intersect'
            ? (result as paper.PathItem).intersect(operand as paper.PathItem, { insert: false })
            : (result as paper.PathItem).exclude(operand as paper.PathItem, { insert: false })
      result.remove()
      operand.remove()
      result = pathResult
    }
    result.data = { elementId: node.id, booleanId: node.id }
    cache.set(node.id, result.clone({ insert: false }))
    return result
  } catch {
    operands.forEach((item) => item.remove())
    return null
  }
}

export function renderProject(
  scope: paper.PaperScope,
  project: ProjectDocumentV1,
  mode: CanvasMode,
  selectedIds: string[] = [],
): { rendered: paper.Item[]; booleanErrors: string[] } {
  scope.activate()
  scope.project.clear()
  const rendered: paper.Item[] = []
  const booleanErrors: string[] = []

  const artboard = new scope.Path.Rectangle(new scope.Rectangle(0, 0, project.artboard.width, project.artboard.height))
  artboard.fillColor = new scope.Color(project.artboard.background)
  artboard.strokeColor = new scope.Color('#cfd5de')
  artboard.strokeWidth = 1
  artboard.strokeScaling = false
  artboard.data = { role: 'artboard' }

  const consumed = new Set(project.booleans.flatMap((node) => node.operands))
  if (mode === 'geometry' || mode === 'xray') {
    project.elements.filter((element) => element.visible && element.type !== 'reference').forEach((element) => {
      const item = createPathItem(scope, element, 'geometry')
      if (mode === 'xray') item.opacity = 0.28
      rendered.push(item)
    })
  }

  if (mode !== 'geometry') {
    project.elements
      .filter((element) => element.visible && !consumed.has(element.id) && element.type !== 'reference')
      .forEach((element) => rendered.push(createPathItem(scope, element, 'final')))

    const cache = new Map<string, paper.Item>()
    const nestedIds = new Set(project.booleans.flatMap((node) => node.operands.filter((id) => project.booleans.some((candidate) => candidate.id === id))))
    project.booleans.filter((node) => node.visible && !nestedIds.has(node.id)).forEach((node) => {
      const item = booleanResult(scope, node, project, 'final', cache)
      if (item) rendered.push(item)
      else booleanErrors.push(node.id)
    })
  }

  rendered.forEach((item) => {
    const id = item.data.elementId as string | undefined
    if (id && selectedIds.includes(id)) {
      item.selected = true
      item.selectedColor = new scope.Color('#2556d9')
    }
  })
  return { rendered, booleanErrors }
}

export function fitView(scope: paper.PaperScope, width: number, height: number, project: ProjectDocumentV1, zoom: number): void {
  scope.view.viewSize = new scope.Size(width, height)
  scope.view.center = new scope.Point(project.artboard.width / 2, project.artboard.height / 2)
  const fit = Math.min((width - 88) / project.artboard.width, (height - 88) / project.artboard.height)
  scope.view.zoom = Math.max(0.08, fit * zoom)
}
