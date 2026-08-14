/// <reference lib="webworker" />
import wasmUrl from '@salusoft89/planegcs/dist/planegcs_dist/planegcs.wasm?url'
import {
  GcsWrapper,
  SolveStatus,
  init_planegcs_module,
  type Constraint,
  type SketchPrimitive,
} from '@salusoft89/planegcs'
import { pathDataFromNodes, type StudioConstraint, type StudioElement } from '../domain/project'
import { bezierTangentId, mapConstraint as mapConstraintToPlaneGcs } from './mapping'
import type { SolveRequest, SolveResponse } from './types'

type Primitive = SketchPrimitive

interface Mapping {
  primitives: Primitive[]
  geometry: Primitive[]
  constraintPrimitives: Constraint[]
  excludedDof: number
}

let wrapperPromise: Promise<GcsWrapper> | null = null

function getWrapper(): Promise<GcsWrapper> {
  if (!wrapperPromise) {
    wrapperPromise = init_planegcs_module({ locateFile: () => wasmUrl }).then((mod: any) => {
      const system = new mod.GcsSystem()
      const wrapper = new GcsWrapper(system, mod)
      wrapper.set_max_iterations(120)
      wrapper.set_convergence_threshold(1e-9)
      return wrapper
    })
  }
  return wrapperPromise as Promise<GcsWrapper>
}

const pointId = (id: string, suffix = 'c') => `p:${id}:${suffix}`
const geometryId = (id: string) => `g:${id}`

function centerOf(element: StudioElement): { x: number; y: number } {
  switch (element.type) {
    case 'circle':
    case 'ellipse':
    case 'arc':
    case 'polygon': return { x: element.cx, y: element.cy }
    case 'rect':
    case 'roundRect':
    case 'reference': return { x: element.x + element.width / 2, y: element.y + element.height / 2 }
    case 'line': return { x: (element.x1 + element.x2) / 2, y: (element.y1 + element.y2) / 2 }
    case 'path': return { x: 500, y: 500 }
  }
}

function representativePoint(id: string): string {
  return pointId(id, 'c')
}

function primitiveDof(element: StudioElement): number {
  switch (element.type) {
    case 'circle': return 3
    case 'line': return 4
    case 'arc': return 5
    case 'ellipse': return 5
    case 'rect':
    case 'roundRect': return 5
    case 'polygon': return 4
    case 'path': return 2
    case 'reference': return 0
  }
}

function toPrimitives(elements: StudioElement[], constraints: StudioConstraint[], width: number, height: number): Mapping {
  const fixed = new Set(constraints.filter((constraint) => constraint.enabled && constraint.type === 'fixed').flatMap((constraint) => constraint.targets))
  const active = new Set(constraints.filter((constraint) => constraint.enabled && constraint.type !== 'fixed').flatMap((constraint) => constraint.targets))
  const activeElements = elements.filter((element) => element.type !== 'reference' && active.has(element.id))
  const excludedDof = elements
    .filter((element) => element.type !== 'reference' && !active.has(element.id) && !fixed.has(element.id) && !element.locked)
    .reduce((sum, element) => sum + primitiveDof(element), 0)
  const points: Primitive[] = []
  const geometry: Primitive[] = []

  for (const element of activeElements) {
    const center = centerOf(element)
    points.push({ id: representativePoint(element.id), type: 'point', x: center.x, y: center.y, fixed: fixed.has(element.id) || element.locked })

    if (element.type === 'circle') {
      geometry.push({ id: geometryId(element.id), type: 'circle', c_id: representativePoint(element.id), radius: element.r })
    } else if (element.type === 'line') {
      points.push(
        { id: pointId(element.id, '1'), type: 'point', x: element.x1, y: element.y1, fixed: fixed.has(element.id) || element.locked },
        { id: pointId(element.id, '2'), type: 'point', x: element.x2, y: element.y2, fixed: fixed.has(element.id) || element.locked },
      )
      geometry.push({ id: geometryId(element.id), type: 'line', p1_id: pointId(element.id, '1'), p2_id: pointId(element.id, '2') })
    } else if (element.type === 'arc') {
      points.push(
        {
          id: pointId(element.id, '1'), type: 'point',
          x: element.cx + Math.cos(element.startAngle) * element.r,
          y: element.cy + Math.sin(element.startAngle) * element.r,
          fixed: fixed.has(element.id) || element.locked,
        },
        {
          id: pointId(element.id, '2'), type: 'point',
          x: element.cx + Math.cos(element.endAngle) * element.r,
          y: element.cy + Math.sin(element.endAngle) * element.r,
          fixed: fixed.has(element.id) || element.locked,
        },
      )
      geometry.push({
        id: geometryId(element.id), type: 'arc', c_id: representativePoint(element.id), radius: element.r,
        start_angle: element.startAngle, end_angle: element.endAngle,
        start_id: pointId(element.id, '1'), end_id: pointId(element.id, '2'),
      })
      geometry.push({ id: `rule:${element.id}`, type: 'arc_rules', a_id: geometryId(element.id) })
    } else if (element.type === 'ellipse') {
      const major = Math.max(element.rx, element.ry)
      const minor = Math.min(element.rx, element.ry)
      const focusDistance = Math.sqrt(Math.max(0, major ** 2 - minor ** 2))
      const angle = (element.rotation + (element.ry > element.rx ? 90 : 0)) * Math.PI / 180
      points.push({
        id: pointId(element.id, 'focus'), type: 'point',
        x: element.cx + Math.cos(angle) * focusDistance,
        y: element.cy + Math.sin(angle) * focusDistance,
        fixed: fixed.has(element.id) || element.locked,
      })
      geometry.push({ id: geometryId(element.id), type: 'ellipse', c_id: representativePoint(element.id), focus1_id: pointId(element.id, 'focus'), radmin: minor })
    } else if (element.type === 'path' && element.nodes && !element.closed) {
      const poleIds: string[] = []
      const addPole = (index: number, x: number, y: number) => {
        const id = pointId(element.id, `pole:${index}`)
        poleIds.push(id)
        points.push({ id, type: 'point', x, y, fixed: fixed.has(element.id) || element.locked })
      }
      addPole(0, element.nodes[0].x, element.nodes[0].y)
      for (let index = 0; index < element.nodes.length - 1; index += 1) {
        const current = element.nodes[index]
        const next = element.nodes[index + 1]
        addPole(index * 3 + 1, current.x + current.handleOut.x, current.y + current.handleOut.y)
        addPole(index * 3 + 2, next.x + next.handleIn.x, next.y + next.handleIn.y)
        addPole(index * 3 + 3, next.x, next.y)
      }
      const segmentCount = element.nodes.length - 1
      geometry.push({
        id: geometryId(element.id), type: 'bspline', pole_ids: poleIds,
        weights: poleIds.map(() => 1),
        knots: Array.from({ length: segmentCount + 1 }, (_, index) => index),
        mult: Array.from({ length: segmentCount + 1 }, (_, index) => index === 0 || index === segmentCount ? 4 : 3),
        degree: 3, periodic: false,
      })
      geometry.push(
        { id: bezierTangentId(element.id, 'start'), type: 'line', p1_id: poleIds[0], p2_id: poleIds[1] },
        { id: bezierTangentId(element.id, 'end'), type: 'line', p1_id: poleIds.at(-2)!, p2_id: poleIds.at(-1)! },
      )
    }
  }

  points.push({ id: 'p:artboard:center', type: 'point', x: width / 2, y: height / 2, fixed: true })
  const constraintPrimitives = constraints
    .filter((constraint) => constraint.enabled && constraint.type !== 'fixed')
    .flatMap((constraint) => mapConstraintToPlaneGcs(constraint, elements))
  return { primitives: [...points, ...geometry, ...constraintPrimitives], geometry, constraintPrimitives, excludedDof }
}

function pointMap(primitives: Primitive[]): Map<string, Extract<Primitive, { type: 'point' }>> {
  const map = new Map<string, Extract<Primitive, { type: 'point' }>>()
  primitives.forEach((primitive) => {
    if (primitive.type === 'point') map.set(primitive.id, primitive)
  })
  return map
}

function applySolution(elements: StudioElement[], primitives: Primitive[]): StudioElement[] {
  const points = pointMap(primitives)
  const geometry = new Map(primitives.map((primitive) => [primitive.id, primitive]))
  return elements.map((element): StudioElement => {
    const center = points.get(representativePoint(element.id))
    if (!center) return element
    if (element.type === 'circle') {
      const circle = geometry.get(geometryId(element.id)) as Extract<Primitive, { type: 'circle' }> | undefined
      return circle ? { ...element, cx: center.x, cy: center.y, r: Math.abs(circle.radius) } : element
    }
    if (element.type === 'line') {
      const p1 = points.get(pointId(element.id, '1'))
      const p2 = points.get(pointId(element.id, '2'))
      return p1 && p2 ? { ...element, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y } : element
    }
    if (element.type === 'arc') {
      const arc = geometry.get(geometryId(element.id)) as Extract<Primitive, { type: 'arc' }> | undefined
      return arc ? { ...element, cx: center.x, cy: center.y, r: Math.abs(arc.radius), startAngle: arc.start_angle, endAngle: arc.end_angle } : element
    }
    if (element.type === 'ellipse') {
      const ellipse = geometry.get(geometryId(element.id)) as Extract<Primitive, { type: 'ellipse' }> | undefined
      const focus = points.get(pointId(element.id, 'focus'))
      if (!ellipse || !focus) return element
      const focusDistance = Math.hypot(focus.x - center.x, focus.y - center.y)
      const major = Math.sqrt(focusDistance ** 2 + ellipse.radmin ** 2)
      const rotation = Math.atan2(focus.y - center.y, focus.x - center.x) * 180 / Math.PI
      return { ...element, cx: center.x, cy: center.y, rx: major, ry: Math.abs(ellipse.radmin), rotation }
    }
    if (element.type === 'path' && element.nodes && !element.closed) {
      const nodes = element.nodes.map((node, index) => {
        const anchor = points.get(pointId(element.id, `pole:${index * 3}`))
        const incoming = index > 0 ? points.get(pointId(element.id, `pole:${index * 3 - 1}`)) : undefined
        const outgoing = index < element.nodes!.length - 1 ? points.get(pointId(element.id, `pole:${index * 3 + 1}`)) : undefined
        if (!anchor) return node
        return {
          x: anchor.x,
          y: anchor.y,
          handleIn: incoming ? { x: incoming.x - anchor.x, y: incoming.y - anchor.y } : node.handleIn,
          handleOut: outgoing ? { x: outgoing.x - anchor.x, y: outgoing.y - anchor.y } : node.handleOut,
        }
      })
      return { ...element, nodes, pathData: pathDataFromNodes(nodes, element.closed) }
    }
    return element
  })
}

self.onmessage = async (event: MessageEvent<SolveRequest>) => {
  if (event.data.type !== 'solve') return
  const request = event.data
  const started = performance.now()
  try {
    const wrapper = await getWrapper()
    wrapper.clear_data()
    const mapping = toPrimitives(request.elements, request.constraints, request.artboard.width, request.artboard.height)
    wrapper.push_primitives_and_params(mapping.primitives)
    const solveStatus = wrapper.solve()
    const conflicts = wrapper.get_gcs_conflicting_constraints()
    const conflict = solveStatus === SolveStatus.Failed || solveStatus === SolveStatus.SuccessfulSolutionInvalid || conflicts.length > 0
    if (!conflict) wrapper.apply_solution()
    const solvedPrimitives = conflict ? mapping.primitives : wrapper.sketch_index.get_primitives()
    const dof = wrapper.gcs.dof() + mapping.excludedDof
    const response: SolveResponse = {
      type: 'solved',
      revision: request.revision,
      status: conflict ? 'conflict' : dof === 0 ? 'fully' : 'under',
      dof,
      conflicts,
      elements: conflict ? request.elements : applySolution(request.elements, solvedPrimitives),
      elapsedMs: performance.now() - started,
    }
    self.postMessage(response)
  } catch (error) {
    const response: SolveResponse = {
      type: 'solved', revision: request.revision, status: 'unavailable', dof: null, conflicts: [],
      elements: request.elements, elapsedMs: performance.now() - started,
      error: error instanceof Error ? error.message : String(error),
    }
    self.postMessage(response)
  }
}
