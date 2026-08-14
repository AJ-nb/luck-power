import { z } from 'zod'

const colorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/)

const styleSchema = z.object({
  fill: colorSchema,
  stroke: colorSchema.nullable(),
  strokeWidth: z.number().min(0),
  opacity: z.number().min(0).max(1),
})

const opticalSchema = z.object({
  dx: z.number(),
  dy: z.number(),
  scaleX: z.number().positive(),
  scaleY: z.number().positive(),
  rotation: z.number(),
})

const baseElementSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  visible: z.boolean(),
  locked: z.boolean(),
  style: styleSchema,
  optical: opticalSchema,
})

const circleSchema = baseElementSchema.extend({
  type: z.literal('circle'),
  cx: z.number(),
  cy: z.number(),
  r: z.number().positive(),
})

const ellipseSchema = baseElementSchema.extend({
  type: z.literal('ellipse'),
  cx: z.number(),
  cy: z.number(),
  rx: z.number().positive(),
  ry: z.number().positive(),
  rotation: z.number(),
})

const rectShapeSchema = baseElementSchema.extend({
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  radius: z.number().min(0),
  rotation: z.number(),
})

const rectSchema = rectShapeSchema.extend({ type: z.literal('rect') })
const roundRectSchema = rectShapeSchema.extend({ type: z.literal('roundRect') })

const lineSchema = baseElementSchema.extend({
  type: z.literal('line'),
  x1: z.number(),
  y1: z.number(),
  x2: z.number(),
  y2: z.number(),
})

const arcSchema = baseElementSchema.extend({
  type: z.literal('arc'),
  cx: z.number(),
  cy: z.number(),
  r: z.number().positive(),
  startAngle: z.number(),
  endAngle: z.number(),
})

const polygonSchema = baseElementSchema.extend({
  type: z.literal('polygon'),
  cx: z.number(),
  cy: z.number(),
  r: z.number().positive(),
  sides: z.number().int().min(3).max(24),
  rotation: z.number(),
})

const pathVectorSchema = z.object({ x: z.number(), y: z.number() })
const pathNodeSchema = z.object({
  x: z.number(),
  y: z.number(),
  handleIn: pathVectorSchema,
  handleOut: pathVectorSchema,
})

const pathSchema = baseElementSchema.extend({
  type: z.literal('path'),
  pathData: z.string().min(1),
  closed: z.boolean(),
  nodes: z.array(pathNodeSchema).min(2).optional(),
})

const referenceSchema = baseElementSchema.extend({
  type: z.literal('reference'),
  src: z.string().min(1),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
})

export const elementSchema = z.discriminatedUnion('type', [
  circleSchema,
  ellipseSchema,
  rectSchema,
  roundRectSchema,
  lineSchema,
  arcSchema,
  polygonSchema,
  pathSchema,
  referenceSchema,
])

export const constraintKinds = [
  'coincident',
  'horizontal',
  'vertical',
  'parallel',
  'perpendicular',
  'tangent',
  'concentric',
  'symmetric',
  'equalLength',
  'equalRadius',
  'distance',
  'angle',
  'radius',
  'diameter',
  'pointOnObject',
  'fixed',
  'ratio',
] as const

const constraintSchema = z.object({
  id: z.string().min(1),
  type: z.enum(constraintKinds),
  name: z.string().min(1),
  targets: z.array(z.string().min(1)).min(1),
  value: z.number().optional(),
  enabled: z.boolean(),
})

const booleanSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  operation: z.enum(['unite', 'subtract', 'intersect', 'exclude']),
  operands: z.array(z.string().min(1)).min(2),
  visible: z.boolean(),
})

const groupSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  elementIds: z.array(z.string().min(1)).min(2),
})

const guideSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['horizontal', 'vertical', 'circle', 'radial', 'golden']),
  value: z.number(),
  secondary: z.number().optional(),
  visible: z.boolean(),
})

const waiverSchema = z.object({
  diagnosticId: z.string().min(1),
  note: z.string(),
})

export const projectSchema = z.object({
  version: z.literal(1),
  meta: z.object({
    name: z.string().min(1),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
  artboard: z.object({
    width: z.number().positive(),
    height: z.number().positive(),
    background: colorSchema,
    grid: z.number().positive(),
  }),
  parameters: z.record(z.string(), z.number()),
  elements: z.array(elementSchema),
  groups: z.array(groupSchema).default([]),
  booleans: z.array(booleanSchema),
  constraints: z.array(constraintSchema),
  guides: z.array(guideSchema),
  waivers: z.array(waiverSchema),
})

export type StudioElement = z.infer<typeof elementSchema>
export type CircleElement = Extract<StudioElement, { type: 'circle' }>
export type LineElement = Extract<StudioElement, { type: 'line' }>
export type ArcElement = Extract<StudioElement, { type: 'arc' }>
export type PathNode = z.infer<typeof pathNodeSchema>
export type StudioConstraint = z.infer<typeof constraintSchema>
export type ConstraintKind = StudioConstraint['type']
export type BooleanNode = z.infer<typeof booleanSchema>
export type ElementGroup = z.infer<typeof groupSchema>
export type Guide = z.infer<typeof guideSchema>
export type ProjectDocumentV1 = z.infer<typeof projectSchema>
export type CanvasMode = 'geometry' | 'final' | 'xray'
export type ToolKind =
  | 'select'
  | 'circle'
  | 'ellipse'
  | 'rect'
  | 'roundRect'
  | 'line'
  | 'arc'
  | 'polygon'
  | 'pen'

export const defaultStyle = {
  fill: '#181b20',
  stroke: null,
  strokeWidth: 0,
  opacity: 1,
} as const

export const defaultOptical = {
  dx: 0,
  dy: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
} as const

export function uid(prefix: string): string {
  const value = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)
  return `${prefix}-${value}`
}

export function pathDataFromNodes(nodes: PathNode[], closed: boolean): string {
  if (nodes.length < 2) return 'M 0 0'
  const parts = [`M ${nodes[0].x} ${nodes[0].y}`]
  for (let index = 0; index < nodes.length - 1; index += 1) {
    const current = nodes[index]
    const next = nodes[index + 1]
    parts.push(`C ${current.x + current.handleOut.x} ${current.y + current.handleOut.y} ${next.x + next.handleIn.x} ${next.y + next.handleIn.y} ${next.x} ${next.y}`)
  }
  if (closed) {
    const last = nodes.at(-1)!
    const first = nodes[0]
    parts.push(`C ${last.x + last.handleOut.x} ${last.y + last.handleOut.y} ${first.x + first.handleIn.x} ${first.y + first.handleIn.y} ${first.x} ${first.y} Z`)
  }
  return parts.join(' ')
}

export function createDefaultProject(): ProjectDocumentV1 {
  const now = new Date().toISOString()
  return {
    version: 1,
    meta: { name: 'Aperture 01', createdAt: now, updatedAt: now },
    artboard: { width: 1000, height: 1000, background: '#ffffff', grid: 50 },
    parameters: { u: 50, phi: 1.61803398875 },
    elements: [
      {
        id: 'outer', type: 'circle', name: '外轮廓', visible: true, locked: false,
        cx: 500, cy: 500, r: 275, style: { ...defaultStyle }, optical: { ...defaultOptical },
      },
      {
        id: 'counter', type: 'circle', name: '内负形', visible: true, locked: false,
        cx: 500, cy: 500, r: 142, style: { ...defaultStyle }, optical: { ...defaultOptical },
      },
      {
        id: 'notch', type: 'circle', name: '开口切圆', visible: true, locked: false,
        cx: 688, cy: 344, r: 118, style: { ...defaultStyle },
        optical: { ...defaultOptical, dx: 7, dy: -5, scaleX: 1.04, scaleY: 0.96 },
      },
      {
        id: 'seed', type: 'circle', name: '平衡点', visible: true, locked: false,
        cx: 690, cy: 535, r: 46, style: { ...defaultStyle }, optical: { ...defaultOptical, dx: -2 },
      },
    ],
    groups: [],
    booleans: [
      { id: 'ring', name: '基础圆环', operation: 'subtract', operands: ['outer', 'counter'], visible: true },
      { id: 'aperture', name: '开口主体', operation: 'subtract', operands: ['ring', 'notch'], visible: true },
    ],
    constraints: [
      { id: 'c-concentric', type: 'concentric', name: '内外圆同心', targets: ['outer', 'counter'], enabled: true },
      { id: 'c-outer-radius', type: 'radius', name: '外圆半径 275', targets: ['outer'], value: 275, enabled: true },
      { id: 'c-counter-radius', type: 'radius', name: '负形半径 142', targets: ['counter'], value: 142, enabled: true },
      { id: 'c-seed-radius', type: 'radius', name: '平衡点半径 46', targets: ['seed'], value: 46, enabled: true },
    ],
    guides: [
      { id: 'g-x', type: 'vertical', value: 500, visible: true },
      { id: 'g-y', type: 'horizontal', value: 500, visible: true },
      { id: 'g-radial', type: 'radial', value: 500, secondary: 500, visible: true },
    ],
    waivers: [],
  }
}
