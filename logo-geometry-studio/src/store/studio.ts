import { create } from 'zustand'
import type {
  BooleanNode,
  CanvasMode,
  ConstraintKind,
  ProjectDocumentV1,
  StudioElement,
  ToolKind,
} from '../domain/project'
import { createDefaultProject, defaultOptical, defaultStyle, projectSchema, uid } from '../domain/project'
import { moveElement } from '../domain/transforms'
import type { SolverSnapshot } from '../domain/diagnostics'

type RightTab = 'layers' | 'geometry' | 'constraints'

interface HistoryEntry {
  label: string
  project: ProjectDocumentV1
}

interface StudioState {
  project: ProjectDocumentV1
  selectedIds: string[]
  tool: ToolKind
  mode: CanvasMode
  zoom: number
  rightTab: RightTab
  diagnosticsOpen: boolean
  inspectorOpen: boolean
  gridVisible: boolean
  snapEnabled: boolean
  solver: SolverSnapshot
  notification: string | null
  past: HistoryEntry[]
  future: HistoryEntry[]
  setTool: (tool: ToolKind) => void
  setMode: (mode: CanvasMode) => void
  setZoom: (zoom: number) => void
  setRightTab: (tab: RightTab) => void
  setDiagnosticsOpen: (open: boolean) => void
  setInspectorOpen: (open: boolean) => void
  setGridVisible: (visible: boolean) => void
  setSnapEnabled: (enabled: boolean) => void
  setSelected: (ids: string[]) => void
  setNotification: (message: string | null) => void
  renameProject: (name: string) => void
  updateElement: (id: string, patch: Partial<StudioElement>, label?: string) => void
  replaceElementTransient: (element: StudioElement) => void
  moveSelectedTransient: (dx: number, dy: number) => void
  commitTransient: (before: ProjectDocumentV1, label: string) => void
  addElement: (element: StudioElement, label?: string) => void
  deleteSelected: () => void
  duplicateSelected: () => void
  groupSelected: () => void
  ungroupSelected: () => void
  toggleVisible: (id: string) => void
  toggleLocked: (id: string) => void
  reorderElement: (id: string, direction: -1 | 1) => void
  createBoolean: (operation: BooleanNode['operation']) => void
  toggleBoolean: (id: string) => void
  removeBoolean: (id: string) => void
  addConstraint: (type: ConstraintKind, value?: number) => void
  removeConstraint: (id: string) => void
  toggleConstraint: (id: string) => void
  waiveDiagnostic: (id: string) => void
  addGuide: (type: ProjectDocumentV1['guides'][number]['type']) => void
  toggleGuide: (id: string) => void
  removeGuide: (id: string) => void
  setParameter: (name: string, value: number) => void
  removeParameter: (name: string) => void
  updateArtboard: (patch: Partial<ProjectDocumentV1['artboard']>) => void
  applySolvedElements: (elements: StudioElement[], solver: SolverSnapshot) => void
  setSolver: (solver: SolverSnapshot) => void
  loadProject: (project: unknown) => { ok: boolean; error?: string }
  newProject: () => void
  undo: () => void
  redo: () => void
}

function cloneProject(project: ProjectDocumentV1): ProjectDocumentV1 {
  return structuredClone(project)
}

function withUpdatedTime(project: ProjectDocumentV1): ProjectDocumentV1 {
  return { ...project, meta: { ...project.meta, updatedAt: new Date().toISOString() } }
}

function commit(
  state: StudioState,
  label: string,
  updater: (project: ProjectDocumentV1) => ProjectDocumentV1,
): Partial<StudioState> {
  const next = withUpdatedTime(updater(cloneProject(state.project)))
  return {
    project: next,
    past: [...state.past.slice(-79), { label, project: cloneProject(state.project) }],
    future: [],
  }
}

function nextName(type: StudioElement['type'], count: number): string {
  const labels: Record<StudioElement['type'], string> = {
    circle: '圆', ellipse: '椭圆', rect: '矩形', roundRect: '圆角矩形', line: '直线',
    arc: '圆弧', polygon: '多边形', path: '贝塞尔路径', reference: '参考图',
  }
  return `${labels[type]} ${String(count + 1).padStart(2, '0')}`
}

export const useStudioStore = create<StudioState>((set) => ({
  project: createDefaultProject(),
  selectedIds: [],
  tool: 'select',
  mode: 'xray',
  zoom: 1,
  rightTab: 'geometry',
  diagnosticsOpen: true,
  inspectorOpen: true,
  gridVisible: true,
  snapEnabled: true,
  solver: { status: 'loading', dof: null, conflicts: [] },
  notification: null,
  past: [],
  future: [],
  setTool: (tool) => set({ tool }),
  setMode: (mode) => set({ mode }),
  setZoom: (zoom) => set({ zoom: Math.min(4, Math.max(0.25, zoom)) }),
  setRightTab: (rightTab) => set({ rightTab, inspectorOpen: true }),
  setDiagnosticsOpen: (diagnosticsOpen) => set({ diagnosticsOpen }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  setGridVisible: (gridVisible) => set({ gridVisible }),
  setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
  setSelected: (selectedIds) => set((state) => {
    const expanded = new Set(selectedIds)
    state.project.groups.forEach((group) => {
      if (group.elementIds.some((id) => expanded.has(id))) group.elementIds.forEach((id) => expanded.add(id))
    })
    return { selectedIds: [...expanded] }
  }),
  setNotification: (notification) => set({ notification }),
  renameProject: (name) => set((state) => commit(state, '重命名工程', (project) => ({ ...project, meta: { ...project.meta, name } }))),
  updateElement: (id, patch, label = '修改对象') => set((state) => commit(state, label, (project) => ({
    ...project,
    elements: project.elements.map((element) => element.id === id ? ({ ...element, ...patch } as StudioElement) : element),
  }))),
  replaceElementTransient: (replacement) => set((state) => ({
    project: {
      ...state.project,
      elements: state.project.elements.map((element) => element.id === replacement.id ? replacement : element),
    },
  })),
  moveSelectedTransient: (dx, dy) => set((state) => ({
    project: {
      ...state.project,
      elements: state.project.elements.map((element) => state.selectedIds.includes(element.id) && !element.locked ? moveElement(element, dx, dy) : element),
    },
  })),
  commitTransient: (before, label) => set((state) => ({
    project: withUpdatedTime(state.project),
    past: [...state.past.slice(-79), { label, project: before }],
    future: [],
  })),
  addElement: (element, label = '添加对象') => set((state) => ({
    ...commit(state, label, (project) => ({ ...project, elements: [...project.elements, { ...element, name: nextName(element.type, project.elements.length) }] })),
    selectedIds: [element.id],
    tool: 'select',
  })),
  deleteSelected: () => set((state) => {
    if (!state.selectedIds.length) return state
    const selected = new Set(state.selectedIds)
    return {
      ...commit(state, '删除对象', (project) => ({
        ...project,
        elements: project.elements.filter((element) => !selected.has(element.id)),
        booleans: project.booleans.filter((node) => !selected.has(node.id) && !node.operands.some((id) => selected.has(id))),
        constraints: project.constraints.filter((constraint) => !constraint.targets.some((id) => selected.has(id))),
        groups: project.groups.map((group) => ({ ...group, elementIds: group.elementIds.filter((id) => !selected.has(id)) })).filter((group) => group.elementIds.length > 1),
      })),
      selectedIds: [],
    }
  }),
  duplicateSelected: () => set((state) => {
    const selected = state.project.elements.filter((element) => state.selectedIds.includes(element.id))
    if (!selected.length) return state
    const copies = selected.map((element) => ({ ...moveElement(element, 24, 24), id: uid(element.type), name: `${element.name} 副本` }))
    return {
      ...commit(state, '复制对象', (project) => ({ ...project, elements: [...project.elements, ...copies] })),
      selectedIds: copies.map((element) => element.id),
    }
  }),
  groupSelected: () => set((state) => {
    const elementIds = state.project.elements.filter((element) => state.selectedIds.includes(element.id)).map((element) => element.id)
    if (elementIds.length < 2) return { notification: '至少选择两个对象才能编组' }
    const selected = new Set(elementIds)
    return commit(state, '对象编组', (project) => ({
      ...project,
      groups: [
        ...project.groups
          .map((group) => ({ ...group, elementIds: group.elementIds.filter((id) => !selected.has(id)) }))
          .filter((group) => group.elementIds.length > 1),
        { id: uid('group'), name: `编组 ${project.groups.length + 1}`, elementIds },
      ],
    }))
  }),
  ungroupSelected: () => set((state) => {
    const selected = new Set(state.selectedIds)
    const affected = state.project.groups.some((group) => group.elementIds.some((id) => selected.has(id)))
    if (!affected) return { notification: '所选对象不在编组中' }
    return commit(state, '取消编组', (project) => ({
      ...project,
      groups: project.groups.filter((group) => !group.elementIds.some((id) => selected.has(id))),
    }))
  }),
  toggleVisible: (id) => set((state) => commit(state, '切换可见性', (project) => ({
    ...project,
    elements: project.elements.map((element) => element.id === id ? { ...element, visible: !element.visible } : element),
  }))),
  toggleLocked: (id) => set((state) => commit(state, '切换锁定', (project) => ({
    ...project,
    elements: project.elements.map((element) => element.id === id ? { ...element, locked: !element.locked } : element),
  }))),
  reorderElement: (id, direction) => set((state) => commit(state, '调整层级', (project) => {
    const index = project.elements.findIndex((element) => element.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= project.elements.length) return project
    const elements = [...project.elements]
    ;[elements[index], elements[target]] = [elements[target], elements[index]]
    return { ...project, elements }
  })),
  createBoolean: (operation) => set((state) => {
    if (state.selectedIds.length < 2) return { notification: '至少选择两个对象才能创建布尔关系' }
    const node: BooleanNode = { id: uid('boolean'), name: `布尔 ${operation}`, operation, operands: [...state.selectedIds], visible: true }
    return {
      ...commit(state, '创建布尔关系', (project) => ({ ...project, booleans: [...project.booleans, node] })),
      selectedIds: [node.id],
    }
  }),
  toggleBoolean: (id) => set((state) => commit(state, '切换布尔可见性', (project) => ({
    ...project,
    booleans: project.booleans.map((node) => node.id === id ? { ...node, visible: !node.visible } : node),
  }))),
  removeBoolean: (id) => set((state) => commit(state, '解除布尔关系', (project) => ({
    ...project,
    booleans: project.booleans.filter((node) => node.id !== id && !node.operands.includes(id)),
  }))),
  addConstraint: (type, value) => set((state) => {
    if (!state.selectedIds.length) return { notification: '先选择要约束的对象' }
    const labelMap: Record<ConstraintKind, string> = {
      coincident: '重合', horizontal: '水平', vertical: '垂直', parallel: '平行', perpendicular: '垂直相交',
      tangent: '相切', concentric: '同心', symmetric: '对称', equalLength: '等长', equalRadius: '等半径',
      distance: '距离', angle: '角度', radius: '半径', diameter: '直径', pointOnObject: '点在线上', fixed: '固定', ratio: '比例',
    }
    const constraint = {
      id: uid('constraint'), type, name: labelMap[type], targets: [...state.selectedIds], value, enabled: true,
    }
    return commit(state, '添加约束', (project) => ({ ...project, constraints: [...project.constraints, constraint] }))
  }),
  removeConstraint: (id) => set((state) => commit(state, '删除约束', (project) => ({ ...project, constraints: project.constraints.filter((constraint) => constraint.id !== id) }))),
  toggleConstraint: (id) => set((state) => commit(state, '切换约束', (project) => ({
    ...project,
    constraints: project.constraints.map((constraint) => constraint.id === id ? { ...constraint, enabled: !constraint.enabled } : constraint),
  }))),
  waiveDiagnostic: (id) => set((state) => commit(state, '标记有意保留', (project) => {
    const exists = project.waivers.some((waiver) => waiver.diagnosticId === id)
    return { ...project, waivers: exists ? project.waivers.filter((waiver) => waiver.diagnosticId !== id) : [...project.waivers, { diagnosticId: id, note: '设计师确认有意保留' }] }
  })),
  addGuide: (type) => set((state) => commit(state, '添加辅助线', (project) => ({
    ...project,
    guides: [...project.guides, {
      id: uid('guide'), type,
      value: type === 'circle' ? Math.min(project.artboard.width, project.artboard.height) * 0.25 : project.artboard.width / 2,
      secondary: type === 'radial' ? project.artboard.height / 2 : undefined,
      visible: true,
    }],
  }))),
  toggleGuide: (id) => set((state) => commit(state, '切换辅助线', (project) => ({
    ...project,
    guides: project.guides.map((guide) => guide.id === id ? { ...guide, visible: !guide.visible } : guide),
  }))),
  removeGuide: (id) => set((state) => commit(state, '删除辅助线', (project) => ({ ...project, guides: project.guides.filter((guide) => guide.id !== id) }))),
  setParameter: (name, value) => set((state) => commit(state, '修改命名参数', (project) => ({
    ...project, parameters: { ...project.parameters, [name]: value },
  }))),
  removeParameter: (name) => set((state) => commit(state, '删除命名参数', (project) => {
    const parameters = { ...project.parameters }
    delete parameters[name]
    return { ...project, parameters }
  })),
  updateArtboard: (patch) => set((state) => commit(state, '修改画板', (project) => ({
    ...project, artboard: { ...project.artboard, ...patch },
  }))),
  applySolvedElements: (elements, solver) => set((state) => ({ ...state, project: { ...state.project, elements }, solver })),
  setSolver: (solver) => set({ solver }),
  loadProject: (unknownProject) => {
    const parsed = projectSchema.safeParse(unknownProject)
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? '工程格式无效' }
    set({ project: parsed.data, selectedIds: [], past: [], future: [], notification: '工程已载入' })
    return { ok: true }
  },
  newProject: () => set({ project: createDefaultProject(), selectedIds: [], past: [], future: [], notification: '已创建新工程' }),
  undo: () => set((state) => {
    const entry = state.past.at(-1)
    if (!entry) return state
    return {
      project: cloneProject(entry.project),
      past: state.past.slice(0, -1),
      future: [{ label: entry.label, project: cloneProject(state.project) }, ...state.future].slice(0, 80),
      selectedIds: [],
    }
  }),
  redo: () => set((state) => {
    const entry = state.future[0]
    if (!entry) return state
    return {
      project: cloneProject(entry.project),
      past: [...state.past, { label: entry.label, project: cloneProject(state.project) }].slice(-80),
      future: state.future.slice(1),
      selectedIds: [],
    }
  }),
}))

export function createElement(tool: ToolKind, start: { x: number; y: number }, end: { x: number; y: number }): StudioElement | null {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const distance = Math.max(8, Math.hypot(dx, dy))
  const base = {
    id: uid(tool), name: tool, visible: true, locked: false,
    style: { ...defaultStyle }, optical: { ...defaultOptical },
  }
  switch (tool) {
    case 'circle': return { ...base, type: 'circle', cx: start.x, cy: start.y, r: distance }
    case 'ellipse': return { ...base, type: 'ellipse', cx: start.x, cy: start.y, rx: Math.max(8, Math.abs(dx)), ry: Math.max(8, Math.abs(dy)), rotation: 0 }
    case 'rect':
    case 'roundRect': return {
      ...base, type: tool, x: Math.min(start.x, end.x), y: Math.min(start.y, end.y),
      width: Math.max(8, Math.abs(dx)), height: Math.max(8, Math.abs(dy)), radius: tool === 'roundRect' ? Math.min(40, distance / 4) : 0, rotation: 0,
    }
    case 'line': return { ...base, type: 'line', x1: start.x, y1: start.y, x2: end.x, y2: end.y, style: { ...defaultStyle, fill: '#181b20', stroke: '#181b20', strokeWidth: 6 } }
    case 'arc': return { ...base, type: 'arc', cx: start.x, cy: start.y, r: distance, startAngle: Math.PI * 0.15, endAngle: Math.PI * 1.72, style: { ...defaultStyle, stroke: '#181b20', strokeWidth: 10 } }
    case 'polygon': return { ...base, type: 'polygon', cx: start.x, cy: start.y, r: distance, sides: 6, rotation: -90 }
    case 'select':
    case 'pen': return null
  }
}
