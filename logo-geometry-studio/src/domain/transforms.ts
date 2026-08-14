import { pathDataFromNodes, type StudioElement } from './project'

export function elementCenter(element: StudioElement): { x: number; y: number } {
  switch (element.type) {
    case 'circle':
    case 'ellipse':
    case 'arc':
    case 'polygon':
      return { x: element.cx, y: element.cy }
    case 'rect':
    case 'roundRect':
    case 'reference':
      return { x: element.x + element.width / 2, y: element.y + element.height / 2 }
    case 'line':
      return { x: (element.x1 + element.x2) / 2, y: (element.y1 + element.y2) / 2 }
    case 'path':
      return element.nodes?.length
        ? {
            x: element.nodes.reduce((sum, node) => sum + node.x, 0) / element.nodes.length,
            y: element.nodes.reduce((sum, node) => sum + node.y, 0) / element.nodes.length,
          }
        : { x: 500, y: 500 }
  }
}

export function moveElement(element: StudioElement, dx: number, dy: number): StudioElement {
  switch (element.type) {
    case 'circle':
    case 'ellipse':
    case 'arc':
    case 'polygon':
      return { ...element, cx: element.cx + dx, cy: element.cy + dy }
    case 'rect':
    case 'roundRect':
    case 'reference':
      return { ...element, x: element.x + dx, y: element.y + dy }
    case 'line':
      return { ...element, x1: element.x1 + dx, y1: element.y1 + dy, x2: element.x2 + dx, y2: element.y2 + dy }
    case 'path': {
      if (!element.nodes) return element
      const nodes = element.nodes.map((node) => ({ ...node, x: node.x + dx, y: node.y + dy }))
      return { ...element, nodes, pathData: pathDataFromNodes(nodes, element.closed) }
    }
  }
}
