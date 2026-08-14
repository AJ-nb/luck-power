import { describe, expect, it } from 'vitest'
import { createDefaultProject, projectSchema } from './project'

describe('ProjectDocumentV1', () => {
  it('round-trips the sample project without losing editable data', () => {
    const project = createDefaultProject()
    const parsed = projectSchema.parse(JSON.parse(JSON.stringify(project)))

    expect(parsed).toEqual(project)
    expect(parsed.version).toBe(1)
    expect(parsed.artboard).toMatchObject({ width: 1000, height: 1000 })
    expect(parsed.elements.some((element) => element.optical.dx !== 0)).toBe(true)
  })

  it('migrates an early v1 document that has no groups', () => {
    const project = createDefaultProject()
    const legacy = { ...project } as Record<string, unknown>
    delete legacy.groups

    expect(projectSchema.parse(legacy).groups).toEqual([])
  })

  it('rejects future versions and corrupted geometry', () => {
    const project = createDefaultProject()
    expect(projectSchema.safeParse({ ...project, version: 2 }).success).toBe(false)
    expect(projectSchema.safeParse({ ...project, elements: [{ type: 'circle', r: -2 }] }).success).toBe(false)
  })
})
