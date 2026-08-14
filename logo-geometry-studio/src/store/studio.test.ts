import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultProject } from '../domain/project'
import { useStudioStore } from './studio'

describe('studio command history', () => {
  beforeEach(() => {
    useStudioStore.setState({
      project: createDefaultProject(), selectedIds: [], past: [], future: [], notification: null,
    })
  })

  it('undoes and redoes an optical correction without changing base geometry', () => {
    const store = useStudioStore.getState()
    const outer = store.project.elements[0]
    if (outer.type !== 'circle') throw new Error('fixture must be a circle')
    store.updateElement(outer.id, { optical: { ...outer.optical, dx: 12 } }, '光学校正')
    expect(useStudioStore.getState().project.elements[0].optical.dx).toBe(12)

    useStudioStore.getState().undo()
    expect(useStudioStore.getState().project.elements[0]).toMatchObject({ cx: outer.cx, optical: outer.optical })
    useStudioStore.getState().redo()
    expect(useStudioStore.getState().project.elements[0].optical.dx).toBe(12)
  })

  it('groups selection and expands later selection to the whole group', () => {
    useStudioStore.getState().setSelected(['outer', 'counter'])
    useStudioStore.getState().groupSelected()
    expect(useStudioStore.getState().project.groups).toHaveLength(1)

    useStudioStore.getState().setSelected(['outer'])
    expect(useStudioStore.getState().selectedIds.sort()).toEqual(['counter', 'outer'])
    useStudioStore.getState().ungroupSelected()
    expect(useStudioStore.getState().project.groups).toHaveLength(0)
  })

  it('refuses a damaged or future project without replacing current state', () => {
    const before = useStudioStore.getState().project
    const result = useStudioStore.getState().loadProject({ ...before, version: 9 })
    expect(result.ok).toBe(false)
    expect(useStudioStore.getState().project).toBe(before)
  })
})
