import type { Constraint } from '@salusoft89/planegcs'
import type { StudioConstraint, StudioElement } from '../domain/project'

export const pointId = (id: string, suffix = 'c') => `p:${id}:${suffix}`
export const geometryId = (id: string) => `g:${id}`
export const bezierTangentId = (id: string, endpoint: 'start' | 'end') => `g:${id}:tangent:${endpoint}`

const representativePoint = (id: string): string => pointId(id, 'c')

export function mapConstraint(constraint: StudioConstraint, elements: StudioElement[]): Constraint[] {
  const targets = constraint.targets
    .map((id) => elements.find((element) => element.id === id))
    .filter((value): value is StudioElement => value !== undefined)
  const first = targets[0]
  const second = targets[1]
  const id = constraint.id
  if (!first) return []

  switch (constraint.type) {
    case 'coincident':
    case 'concentric':
      return second ? [{ id, type: 'p2p_coincident', p1_id: representativePoint(first.id), p2_id: representativePoint(second.id) }] : []
    case 'horizontal':
      if (first.type === 'line') return [{ id, type: 'horizontal_l', l_id: geometryId(first.id) }]
      return second ? [{ id, type: 'horizontal_pp', p1_id: representativePoint(first.id), p2_id: representativePoint(second.id) }] : []
    case 'vertical':
      if (first.type === 'line') return [{ id, type: 'vertical_l', l_id: geometryId(first.id) }]
      return second ? [{ id, type: 'vertical_pp', p1_id: representativePoint(first.id), p2_id: representativePoint(second.id) }] : []
    case 'parallel':
      return first.type === 'line' && second?.type === 'line' ? [{ id, type: 'parallel', l1_id: geometryId(first.id), l2_id: geometryId(second.id) }] : []
    case 'perpendicular':
      return first.type === 'line' && second?.type === 'line' ? [{ id, type: 'perpendicular_ll', l1_id: geometryId(first.id), l2_id: geometryId(second.id) }] : []
    case 'equalLength':
      return first.type === 'line' && second?.type === 'line' ? [{ id, type: 'equal_length', l1_id: geometryId(first.id), l2_id: geometryId(second.id) }] : []
    case 'equalRadius':
      if (first.type === 'circle' && second?.type === 'circle') return [{ id, type: 'equal_radius_cc', c1_id: geometryId(first.id), c2_id: geometryId(second.id) }]
      if (first.type === 'arc' && second?.type === 'arc') return [{ id, type: 'equal_radius_aa', a1_id: geometryId(first.id), a2_id: geometryId(second.id) }]
      if (first.type === 'circle' && second?.type === 'arc') return [{ id, type: 'equal_radius_ca', c1_id: geometryId(first.id), a2_id: geometryId(second.id) }]
      return []
    case 'tangent':
      if (first.type === 'circle' && second?.type === 'circle') return [{ id, type: 'tangent_cc', c1_id: geometryId(first.id), c2_id: geometryId(second.id) }]
      if (first.type === 'line' && second?.type === 'circle') return [{ id, type: 'tangent_lc', l_id: geometryId(first.id), c_id: geometryId(second.id) }]
      if (first.type === 'circle' && second?.type === 'line') return [{ id, type: 'tangent_lc', l_id: geometryId(second.id), c_id: geometryId(first.id) }]
      if (first.type === 'arc' && second?.type === 'arc') return [{ id, type: 'tangent_aa', a1_id: geometryId(first.id), a2_id: geometryId(second.id) }]
      if (first.type === 'path' && first.nodes && !first.closed && second?.type === 'line') return [{ id, type: 'parallel', l1_id: bezierTangentId(first.id, (constraint.value ?? 0) > 0 ? 'end' : 'start'), l2_id: geometryId(second.id) }]
      if (first.type === 'line' && second?.type === 'path' && second.nodes && !second.closed) return [{ id, type: 'parallel', l1_id: bezierTangentId(second.id, (constraint.value ?? 0) > 0 ? 'end' : 'start'), l2_id: geometryId(first.id) }]
      return []
    case 'distance':
      return second ? [{ id, type: 'p2p_distance', p1_id: representativePoint(first.id), p2_id: representativePoint(second.id), distance: constraint.value ?? 100 }] : []
    case 'angle':
      if (first.type === 'line' && second?.type === 'line') return [{ id, type: 'l2l_angle_ll', l1_id: geometryId(first.id), l2_id: geometryId(second.id), angle: (constraint.value ?? 90) * Math.PI / 180 }]
      if (first.type === 'line') return [{ id, type: 'p2p_angle', p1_id: pointId(first.id, '1'), p2_id: pointId(first.id, '2'), angle: (constraint.value ?? 0) * Math.PI / 180 }]
      return []
    case 'radius':
      if (first.type === 'circle') return [{ id, type: 'circle_radius', c_id: geometryId(first.id), radius: constraint.value ?? first.r }]
      if (first.type === 'arc') return [{ id, type: 'arc_radius', a_id: geometryId(first.id), radius: constraint.value ?? first.r }]
      return []
    case 'diameter':
      if (first.type === 'circle') return [{ id, type: 'circle_diameter', c_id: geometryId(first.id), diameter: constraint.value ?? first.r * 2 }]
      if (first.type === 'arc') return [{ id, type: 'arc_diameter', a_id: geometryId(first.id), diameter: constraint.value ?? first.r * 2 }]
      return []
    case 'ratio':
      if ((first.type === 'circle' || first.type === 'arc') && (second?.type === 'circle' || second?.type === 'arc')) {
        return [{
          id,
          type: 'proportional',
          param1: { o_id: geometryId(first.id), prop: 'radius' },
          param2: { o_id: geometryId(second.id), prop: 'radius' },
          ratio: constraint.value ?? 1.61803398875,
        }]
      }
      return []
    case 'symmetric':
      return second ? [{ id, type: 'p2p_symmetric_ppp', p1_id: representativePoint(first.id), p2_id: representativePoint(second.id), p_id: 'p:artboard:center' }] : []
    case 'pointOnObject':
      if (second?.type === 'line') return [{ id, type: 'point_on_line_pl', p_id: representativePoint(first.id), l_id: geometryId(second.id) }]
      if (second?.type === 'circle') return [{ id, type: 'point_on_circle', p_id: representativePoint(first.id), c_id: geometryId(second.id) }]
      if (second?.type === 'arc') return [{ id, type: 'point_on_arc', p_id: representativePoint(first.id), a_id: geometryId(second.id) }]
      if (second?.type === 'path' && second.nodes && !second.closed) return [{ id, type: 'point_on_bspline', p_id: representativePoint(first.id), b_id: geometryId(second.id), pointparam: constraint.value ?? 0.5 }]
      return []
    case 'fixed':
      return []
  }
}
