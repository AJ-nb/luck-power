import type { ProjectDocumentV1, StudioConstraint, StudioElement } from '../domain/project'

export interface SolveRequest {
  type: 'solve'
  revision: number
  elements: StudioElement[]
  constraints: StudioConstraint[]
  artboard: ProjectDocumentV1['artboard']
}

export interface SolveResponse {
  type: 'solved'
  revision: number
  status: 'under' | 'fully' | 'conflict' | 'unavailable'
  dof: number | null
  conflicts: string[]
  elements: StudioElement[]
  elapsedMs: number
  error?: string
}
