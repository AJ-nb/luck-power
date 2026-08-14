import {
  ChevronDown, Download, FileJson, FilePlus2, Grid3X3, ImageDown, Magnet,
  PanelRightClose, PanelRightOpen, Redo2, Scan, Undo2, ZoomIn, ZoomOut,
} from 'lucide-react'
import { exportPngFile, exportProjectFile, exportSvgFile } from '../domain/export'
import type { CanvasMode } from '../domain/project'
import { useStudioStore } from '../store/studio'
import { useState } from 'react'

const modes: Array<{ id: CanvasMode; label: string }> = [
  { id: 'geometry', label: '几何' },
  { id: 'final', label: '最终' },
  { id: 'xray', label: 'X-Ray' },
]

export function TopBar({ onImportProject }: { onImportProject: () => void }) {
  const project = useStudioStore((state) => state.project)
  const mode = useStudioStore((state) => state.mode)
  const setMode = useStudioStore((state) => state.setMode)
  const zoom = useStudioStore((state) => state.zoom)
  const setZoom = useStudioStore((state) => state.setZoom)
  const undo = useStudioStore((state) => state.undo)
  const redo = useStudioStore((state) => state.redo)
  const past = useStudioStore((state) => state.past)
  const future = useStudioStore((state) => state.future)
  const renameProject = useStudioStore((state) => state.renameProject)
  const newProject = useStudioStore((state) => state.newProject)
  const gridVisible = useStudioStore((state) => state.gridVisible)
  const setGridVisible = useStudioStore((state) => state.setGridVisible)
  const snapEnabled = useStudioStore((state) => state.snapEnabled)
  const setSnapEnabled = useStudioStore((state) => state.setSnapEnabled)
  const inspectorOpen = useStudioStore((state) => state.inspectorOpen)
  const setInspectorOpen = useStudioStore((state) => state.setInspectorOpen)
  const solver = useStudioStore((state) => state.solver)
  const setNotification = useStudioStore((state) => state.setNotification)
  const [pngSize, setPngSize] = useState(1024)
  const [includeBackground, setIncludeBackground] = useState(false)

  const solverLabel = solver.status === 'fully'
    ? '完全约束'
    : solver.status === 'conflict'
      ? '约束冲突'
      : solver.status === 'under'
        ? `${solver.dof ?? '—'} DOF`
        : solver.status === 'unavailable'
          ? '自由编辑'
          : '求解中'

  const runExport = async (action: () => void | Promise<void>, message: string) => {
    try {
      await action()
      setNotification(message)
    } catch (error) {
      setNotification(error instanceof Error ? error.message : '导出失败')
    }
  }

  return (
    <header className="top-bar">
      <div className="brand-lockup" aria-label="构线 Formline">
        <span className="brand-mark" aria-hidden="true"><i /><b /></span>
        <span className="brand-name">构线 <small>Formline</small></span>
      </div>
      <span className="top-divider" />
      <input
        key={project.meta.name}
        className="project-name"
        aria-label="工程名称"
        defaultValue={project.meta.name}
        onBlur={(event) => renameProject(event.target.value.trim() || '未命名工程')}
        onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }}
      />
      <div className="history-controls">
        <button type="button" className="icon-button" disabled={!past.length} onClick={undo} aria-label="撤销" title="撤销 · Ctrl+Z"><Undo2 size={17} /></button>
        <button type="button" className="icon-button" disabled={!future.length} onClick={redo} aria-label="重做" title="重做 · Ctrl+Shift+Z"><Redo2 size={17} /></button>
      </div>
      <div className="mode-switch" aria-label="画布模式">
        {modes.map((item) => (
          <button key={item.id} type="button" className={mode === item.id ? 'active' : ''} aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="top-spacer" />
      <span className={`solver-chip ${solver.status}`}><i />{solverLabel}</span>
      <button type="button" className={gridVisible ? 'icon-button active' : 'icon-button'} aria-pressed={gridVisible} aria-label="显示网格" title="网格" onClick={() => setGridVisible(!gridVisible)}><Grid3X3 size={17} /></button>
      <button type="button" className={snapEnabled ? 'icon-button active' : 'icon-button'} aria-pressed={snapEnabled} aria-label="启用吸附" title="吸附" onClick={() => setSnapEnabled(!snapEnabled)}><Magnet size={17} /></button>
      <div className="zoom-controls">
        <button type="button" className="icon-button" aria-label="缩小" title="缩小" onClick={() => setZoom(zoom / 1.2)}><ZoomOut size={17} /></button>
        <output>{Math.round(zoom * 100)}%</output>
        <button type="button" className="icon-button" aria-label="放大" title="放大" onClick={() => setZoom(zoom * 1.2)}><ZoomIn size={17} /></button>
      </div>
      <button type="button" className="icon-button panel-toggle" aria-label={inspectorOpen ? '收起检查器' : '展开检查器'} title="检查器" onClick={() => setInspectorOpen(!inspectorOpen)}>
        {inspectorOpen ? <PanelRightClose size={17} /> : <PanelRightOpen size={17} />}
      </button>
      <details className="file-menu">
        <summary className="command-button"><Download size={16} />导出<ChevronDown size={14} /></summary>
        <div className="menu-popover export-popover">
          <div className="menu-section-title">矢量</div>
          <button type="button" onClick={() => runExport(() => exportSvgFile(project, 'final', includeBackground), 'SVG 已导出')}><Scan size={16} />最终 SVG</button>
          <button type="button" onClick={() => runExport(() => exportSvgFile(project, 'geometry', includeBackground), '构造 SVG 已导出')}><Grid3X3 size={16} />构造 SVG</button>
          <div className="menu-section-title">位图</div>
          <label className="menu-field"><span>宽度</span><input type="number" list="png-size-presets" min="1" max="8192" value={pngSize} onChange={(event) => setPngSize(Math.max(1, Math.min(8192, Number(event.target.value) || 1)))} /><datalist id="png-size-presets">{[16, 24, 32, 64, 128, 512, 1024, 2048].map((size) => <option key={size} value={size} />)}</datalist><small>px</small></label>
          <button type="button" onClick={() => runExport(() => exportPngFile(project, pngSize, includeBackground), 'PNG 已导出')}><ImageDown size={16} />导出 PNG</button>
          <label className="menu-check"><input type="checkbox" checked={includeBackground} onChange={(event) => setIncludeBackground(event.target.checked)} />包含画板背景</label>
          <div className="menu-section-title">工程</div>
          <button type="button" onClick={() => runExport(() => exportProjectFile(project), '工程 JSON 已导出')}><FileJson size={16} />工程 JSON</button>
          <button type="button" onClick={onImportProject}><FilePlus2 size={16} />载入工程</button>
          <button type="button" className="menu-danger" onClick={newProject}>新建示例工程</button>
        </div>
      </details>
    </header>
  )
}
