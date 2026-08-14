import { describe, expect, it } from 'vitest'
import { analyzeProject } from './diagnostics'
import { createDefaultProject } from './project'

describe('design diagnostics', () => {
  it('reports independent categories and never returns an aggregate score', () => {
    const findings = analyzeProject(createDefaultProject(), { status: 'under', dof: 6, conflicts: [] })
    const ids = findings.map((finding) => finding.id)

    expect(ids).toContain('geometry-constraints')
    expect(ids).toContain('geometry-curvature-consistency')
    expect(ids).toContain('optical-directional-weight')
    expect(ids).toContain('legibility-negative-space')
    expect(ids).toContain('legibility-min-feature')
    expect(ids.some((id) => id.includes('score'))).toBe(false)
  })

  it('preserves a diagnostic waiver and exposes solver conflicts', () => {
    const project = createDefaultProject()
    project.waivers.push({ diagnosticId: 'geometry-constraints', note: 'intentional' })
    const findings = analyzeProject(project, { status: 'conflict', dof: 3, conflicts: ['c-a'] })
    const constraint = findings.find((finding) => finding.id === 'geometry-constraints')

    expect(constraint).toMatchObject({ severity: 'error', waived: true, metric: '3 DOF' })
  })

  it('flags near-duplicate centers and suspiciously similar radii', () => {
    const project = createDefaultProject()
    const first = project.elements[0]
    if (first.type !== 'circle') throw new Error('fixture must be a circle')
    project.elements.push({ ...first, id: 'near', name: 'Near', cx: first.cx + 1, r: first.r * 0.98 })
    const findings = analyzeProject(project, { status: 'under', dof: 1, conflicts: [] })

    expect(findings.find((finding) => finding.id === 'geometry-near-duplicates')?.severity).toBe('warning')
    expect(findings.find((finding) => finding.id === 'geometry-curvature-consistency')?.severity).toBe('warning')
  })
})
