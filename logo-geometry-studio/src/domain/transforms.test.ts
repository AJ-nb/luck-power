import { describe, expect, it } from 'vitest'
import { createDefaultProject } from './project'
import { elementCenter, moveElement } from './transforms'

describe('geometry transforms', () => {
  it('moves base geometry without changing optical correction', () => {
    const circle = createDefaultProject().elements[2]
    if (circle.type !== 'circle') throw new Error('fixture must be a circle')

    const moved = moveElement(circle, 10, -15)
    expect(moved.type).toBe('circle')
    if (moved.type !== 'circle') return
    expect(elementCenter(moved)).toEqual({ x: circle.cx + 10, y: circle.cy - 15 })
    expect(moved.optical).toEqual(circle.optical)
  })

  it('keeps raw path data stable when moving unsupported path nodes', () => {
    const project = createDefaultProject()
    const path = {
      ...project.elements[0], id: 'path', type: 'path' as const,
      pathData: 'M 0 0 C 20 0 20 20 40 20', closed: false,
    }
    expect(moveElement(path, 20, 20)).toEqual(path)
  })

  it('moves editable Bezier nodes and regenerates path data', () => {
    const project = createDefaultProject()
    const path = {
      ...project.elements[0], id: 'editable-path', type: 'path' as const, closed: false,
      pathData: 'M 0 0 C 10 0 20 20 30 20',
      nodes: [
        { x: 0, y: 0, handleIn: { x: 0, y: 0 }, handleOut: { x: 10, y: 0 } },
        { x: 30, y: 20, handleIn: { x: -10, y: 0 }, handleOut: { x: 0, y: 0 } },
      ],
    }
    const moved = moveElement(path, 5, 7)
    if (moved.type !== 'path') throw new Error('fixture must remain a path')
    expect(moved.nodes?.[0]).toMatchObject({ x: 5, y: 7, handleOut: { x: 10, y: 0 } })
    expect(moved.pathData).toContain('M 5 7 C 15 7')
  })
})
