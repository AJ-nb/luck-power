import { describe, expect, it } from 'vitest'
import type { ConstraintKind, StudioConstraint } from '../domain/project'
import { createDefaultProject } from '../domain/project'
import { mapConstraint } from './mapping'

const project = createDefaultProject()
const circleA = project.elements[0]
const circleB = project.elements[1]
const lineA = {
  ...circleA, id: 'line-a', type: 'line' as const,
  x1: 0, y1: 0, x2: 100, y2: 0,
}
const lineB = { ...lineA, id: 'line-b', y1: 40, y2: 40 }
const path = {
  ...circleA, id: 'path-a', type: 'path' as const, closed: false,
  pathData: 'M 0 0 C 30 0 70 50 100 50',
  nodes: [
    { x: 0, y: 0, handleIn: { x: 0, y: 0 }, handleOut: { x: 30, y: 0 } },
    { x: 100, y: 50, handleIn: { x: -30, y: 0 }, handleOut: { x: 0, y: 0 } },
  ],
}
const elements = [circleA, circleB, lineA, lineB, path]

function constraint(type: ConstraintKind, targets: string[], value?: number): StudioConstraint {
  return { id: `c-${type}`, type, name: type, targets, value, enabled: true }
}

describe('PlaneGCS constraint mapping', () => {
  it.each([
    ['coincident', ['outer', 'counter'], 'p2p_coincident'],
    ['concentric', ['outer', 'counter'], 'p2p_coincident'],
    ['horizontal', ['line-a'], 'horizontal_l'],
    ['vertical', ['line-a'], 'vertical_l'],
    ['parallel', ['line-a', 'line-b'], 'parallel'],
    ['perpendicular', ['line-a', 'line-b'], 'perpendicular_ll'],
    ['equalLength', ['line-a', 'line-b'], 'equal_length'],
    ['equalRadius', ['outer', 'counter'], 'equal_radius_cc'],
    ['tangent', ['outer', 'counter'], 'tangent_cc'],
    ['distance', ['outer', 'counter'], 'p2p_distance'],
    ['angle', ['line-a', 'line-b'], 'l2l_angle_ll'],
    ['radius', ['outer'], 'circle_radius'],
    ['diameter', ['outer'], 'circle_diameter'],
    ['symmetric', ['outer', 'counter'], 'p2p_symmetric_ppp'],
    ['pointOnObject', ['outer', 'line-a'], 'point_on_line_pl'],
    ['ratio', ['outer', 'counter'], 'proportional'],
  ] as const)('maps %s to %s', (kind, targets, expected) => {
    expect(mapConstraint(constraint(kind, [...targets], 1.5), elements)[0]?.type).toBe(expected)
  })

  it('maps angle degrees to radians and leaves fixed as point metadata', () => {
    const mapped = mapConstraint(constraint('angle', ['line-a', 'line-b'], 90), elements)[0]
    expect(mapped).toMatchObject({ type: 'l2l_angle_ll', angle: Math.PI / 2 })
    expect(mapConstraint(constraint('fixed', ['outer']), elements)).toEqual([])
  })

  it('maps editable Bezier paths to PlaneGCS B-spline relations', () => {
    expect(mapConstraint(constraint('tangent', ['path-a', 'line-a']), elements)[0]).toMatchObject({
      type: 'parallel', l1_id: 'g:path-a:tangent:start', l2_id: 'g:line-a',
    })
    expect(mapConstraint(constraint('pointOnObject', ['outer', 'path-a'], 0.25), elements)[0]).toMatchObject({
      type: 'point_on_bspline', pointparam: 0.25,
    })
  })
})
