import {
  ArrowDown, ArrowUp, Combine, Eye, EyeOff, Group, SquaresIntersect, Lock, LockOpen,
  Minus, Plus, RotateCcw, Split, Trash2, Ungroup, Unlink, X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { constraintKinds, pathDataFromNodes, type ConstraintKind, type PathNode, type StudioElement } from '../domain/project'
import { useStudioStore } from '../store/studio'

const constraintLabels: Record<ConstraintKind, string> = {
  coincident: '重合', horizontal: '水平', vertical: '垂直', parallel: '平行', perpendicular: '垂直相交',
  tangent: '相切', concentric: '同心', symmetric: '中心对称', equalLength: '等长', equalRadius: '等半径',
  distance: '中心距离', angle: '角度', radius: '半径', diameter: '直径', pointOnObject: '点在线上', fixed: '固定', ratio: '数值比例',
}

const guideLabels = { horizontal: '水平', vertical: '垂直', circle: '同心圆', radial: '径向', golden: '黄金矩形参考' } as const

function NumberField({ label, value, onCommit, step = 1 }: { label: string; value: number; onCommit: (value: number) => void; step?: number }) {
  return (
    <label className="number-field">
      <span>{label}</span>
      <input
        key={value}
        type="number"
        defaultValue={Number(value.toFixed(3))}
        step={step}
        onBlur={(event) => {
          const next = Number(event.target.value)
          if (Number.isFinite(next) && next !== value) onCommit(next)
        }}
        onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }}
      />
    </label>
  )
}

function PathFields({ element }: { element: Extract<StudioElement, { type: 'path' }> }) {
  const updateElement = useStudioStore((state) => state.updateElement)
  if (!element.nodes) return <p className="inspector-note">旧版路径没有可编辑节点数据；重新使用钢笔绘制后可编辑锚点与手柄。</p>
  const updateNode = (index: number, updater: (node: PathNode) => PathNode) => {
    const nodes = element.nodes!.map((node, nodeIndex) => nodeIndex === index ? updater(node) : node)
    updateElement(element.id, { nodes, pathData: pathDataFromNodes(nodes, element.closed) }, '编辑贝塞尔节点')
  }
  return (
    <div className="path-editor">
      <label className="menu-check"><input type="checkbox" checked={element.closed} onChange={(event) => updateElement(element.id, { closed: event.target.checked, pathData: pathDataFromNodes(element.nodes!, event.target.checked) }, '切换路径闭合')} />闭合路径</label>
      {element.nodes.map((node, index) => (
        <section key={index} className="path-node-fields">
          <b>节点 {index + 1}</b>
          <div className="field-grid">
            <NumberField label="X" value={node.x} onCommit={(x) => updateNode(index, (value) => ({ ...value, x }))} />
            <NumberField label="Y" value={node.y} onCommit={(y) => updateNode(index, (value) => ({ ...value, y }))} />
            <NumberField label="入 X" value={node.handleIn.x} onCommit={(x) => updateNode(index, (value) => ({ ...value, handleIn: { ...value.handleIn, x } }))} />
            <NumberField label="入 Y" value={node.handleIn.y} onCommit={(y) => updateNode(index, (value) => ({ ...value, handleIn: { ...value.handleIn, y } }))} />
            <NumberField label="出 X" value={node.handleOut.x} onCommit={(x) => updateNode(index, (value) => ({ ...value, handleOut: { ...value.handleOut, x } }))} />
            <NumberField label="出 Y" value={node.handleOut.y} onCommit={(y) => updateNode(index, (value) => ({ ...value, handleOut: { ...value.handleOut, y } }))} />
          </div>
        </section>
      ))}
    </div>
  )
}

function GeometryFields({ element }: { element: StudioElement }) {
  const updateElement = useStudioStore((state) => state.updateElement)
  const patch = (value: Partial<StudioElement>) => updateElement(element.id, value)
  if (element.type === 'circle') return <div className="field-grid"><NumberField label="CX" value={element.cx} onCommit={(cx) => patch({ cx } as Partial<StudioElement>)} /><NumberField label="CY" value={element.cy} onCommit={(cy) => patch({ cy } as Partial<StudioElement>)} /><NumberField label="R" value={element.r} onCommit={(r) => patch({ r: Math.max(1, r) } as Partial<StudioElement>)} /></div>
  if (element.type === 'ellipse') return <div className="field-grid"><NumberField label="CX" value={element.cx} onCommit={(cx) => patch({ cx } as Partial<StudioElement>)} /><NumberField label="CY" value={element.cy} onCommit={(cy) => patch({ cy } as Partial<StudioElement>)} /><NumberField label="RX" value={element.rx} onCommit={(rx) => patch({ rx: Math.max(1, rx) } as Partial<StudioElement>)} /><NumberField label="RY" value={element.ry} onCommit={(ry) => patch({ ry: Math.max(1, ry) } as Partial<StudioElement>)} /><NumberField label="旋转" value={element.rotation} onCommit={(rotation) => patch({ rotation } as Partial<StudioElement>)} /></div>
  if (element.type === 'rect' || element.type === 'roundRect' || element.type === 'reference') return <div className="field-grid"><NumberField label="X" value={element.x} onCommit={(x) => patch({ x } as Partial<StudioElement>)} /><NumberField label="Y" value={element.y} onCommit={(y) => patch({ y } as Partial<StudioElement>)} /><NumberField label="W" value={element.width} onCommit={(width) => patch({ width: Math.max(1, width) } as Partial<StudioElement>)} /><NumberField label="H" value={element.height} onCommit={(height) => patch({ height: Math.max(1, height) } as Partial<StudioElement>)} />{'radius' in element && <NumberField label="圆角" value={element.radius} onCommit={(radius) => patch({ radius: Math.max(0, radius) } as Partial<StudioElement>)} />}</div>
  if (element.type === 'line') return <div className="field-grid"><NumberField label="X1" value={element.x1} onCommit={(x1) => patch({ x1 } as Partial<StudioElement>)} /><NumberField label="Y1" value={element.y1} onCommit={(y1) => patch({ y1 } as Partial<StudioElement>)} /><NumberField label="X2" value={element.x2} onCommit={(x2) => patch({ x2 } as Partial<StudioElement>)} /><NumberField label="Y2" value={element.y2} onCommit={(y2) => patch({ y2 } as Partial<StudioElement>)} /></div>
  if (element.type === 'arc') return <div className="field-grid"><NumberField label="CX" value={element.cx} onCommit={(cx) => patch({ cx } as Partial<StudioElement>)} /><NumberField label="CY" value={element.cy} onCommit={(cy) => patch({ cy } as Partial<StudioElement>)} /><NumberField label="R" value={element.r} onCommit={(r) => patch({ r: Math.max(1, r) } as Partial<StudioElement>)} /><NumberField label="起点°" value={element.startAngle * 180 / Math.PI} onCommit={(value) => patch({ startAngle: value * Math.PI / 180 } as Partial<StudioElement>)} /><NumberField label="终点°" value={element.endAngle * 180 / Math.PI} onCommit={(value) => patch({ endAngle: value * Math.PI / 180 } as Partial<StudioElement>)} /></div>
  if (element.type === 'polygon') return <div className="field-grid"><NumberField label="CX" value={element.cx} onCommit={(cx) => patch({ cx } as Partial<StudioElement>)} /><NumberField label="CY" value={element.cy} onCommit={(cy) => patch({ cy } as Partial<StudioElement>)} /><NumberField label="R" value={element.r} onCommit={(r) => patch({ r: Math.max(1, r) } as Partial<StudioElement>)} /><NumberField label="边数" value={element.sides} onCommit={(sides) => patch({ sides: Math.max(3, Math.min(24, Math.round(sides))) } as Partial<StudioElement>)} /></div>
  if (element.type === 'path') return <PathFields element={element} />
  return <p className="inspector-note">参考图只参与画布对齐，不进入最终导出。</p>
}

function AppearanceFields({ element }: { element: StudioElement }) {
  const updateElement = useStudioStore((state) => state.updateElement)
  const style = element.style
  const optical = element.optical
  return (
    <>
      <div className="section-label">外观</div>
      <div className="appearance-row">
        <label className="color-field"><span>填充</span><input type="color" value={style.fill} onChange={(event) => updateElement(element.id, { style: { ...style, fill: event.target.value } }, '修改填充')} /></label>
        <label className="color-field"><span>描边</span><input type="color" value={style.stroke ?? style.fill} onChange={(event) => updateElement(element.id, { style: { ...style, stroke: event.target.value } }, '修改描边')} /></label>
      </div>
      <div className="field-grid"><NumberField label="线宽" value={style.strokeWidth} onCommit={(strokeWidth) => updateElement(element.id, { style: { ...style, strokeWidth: Math.max(0, strokeWidth) } })} /><NumberField label="不透明度" value={style.opacity * 100} onCommit={(opacity) => updateElement(element.id, { style: { ...style, opacity: Math.max(0, Math.min(100, opacity)) / 100 } })} /></div>
      <div className="section-label"><span>光学校正</span><small>与基础几何分离</small></div>
      <div className="field-grid"><NumberField label="ΔX" value={optical.dx} onCommit={(dx) => updateElement(element.id, { optical: { ...optical, dx } }, '光学校正')} /><NumberField label="ΔY" value={optical.dy} onCommit={(dy) => updateElement(element.id, { optical: { ...optical, dy } }, '光学校正')} /><NumberField label="Scale X" value={optical.scaleX} step={0.01} onCommit={(scaleX) => updateElement(element.id, { optical: { ...optical, scaleX: Math.max(0.01, scaleX) } }, '光学校正')} /><NumberField label="Scale Y" value={optical.scaleY} step={0.01} onCommit={(scaleY) => updateElement(element.id, { optical: { ...optical, scaleY: Math.max(0.01, scaleY) } }, '光学校正')} /><NumberField label="旋转" value={optical.rotation} onCommit={(rotation) => updateElement(element.id, { optical: { ...optical, rotation } }, '光学校正')} /></div>
      <button type="button" className="subtle-command" onClick={() => updateElement(element.id, { optical: { dx: 0, dy: 0, scaleX: 1, scaleY: 1, rotation: 0 } }, '重置光学校正')}><RotateCcw size={14} />重置光学校正</button>
    </>
  )
}

export function Inspector() {
  const project = useStudioStore((state) => state.project)
  const selectedIds = useStudioStore((state) => state.selectedIds)
  const rightTab = useStudioStore((state) => state.rightTab)
  const solverConflicts = useStudioStore((state) => state.solver.conflicts)
  const setRightTab = useStudioStore((state) => state.setRightTab)
  const setSelected = useStudioStore((state) => state.setSelected)
  const toggleVisible = useStudioStore((state) => state.toggleVisible)
  const toggleLocked = useStudioStore((state) => state.toggleLocked)
  const reorderElement = useStudioStore((state) => state.reorderElement)
  const deleteSelected = useStudioStore((state) => state.deleteSelected)
  const duplicateSelected = useStudioStore((state) => state.duplicateSelected)
  const groupSelected = useStudioStore((state) => state.groupSelected)
  const ungroupSelected = useStudioStore((state) => state.ungroupSelected)
  const createBoolean = useStudioStore((state) => state.createBoolean)
  const toggleBoolean = useStudioStore((state) => state.toggleBoolean)
  const removeBoolean = useStudioStore((state) => state.removeBoolean)
  const addConstraint = useStudioStore((state) => state.addConstraint)
  const removeConstraint = useStudioStore((state) => state.removeConstraint)
  const toggleConstraint = useStudioStore((state) => state.toggleConstraint)
  const addGuide = useStudioStore((state) => state.addGuide)
  const toggleGuide = useStudioStore((state) => state.toggleGuide)
  const removeGuide = useStudioStore((state) => state.removeGuide)
  const setParameter = useStudioStore((state) => state.setParameter)
  const removeParameter = useStudioStore((state) => state.removeParameter)
  const updateArtboard = useStudioStore((state) => state.updateArtboard)
  const [constraintType, setConstraintType] = useState<ConstraintKind>('tangent')
  const [constraintValue, setConstraintValue] = useState('')
  const selected = useMemo(() => project.elements.filter((element) => selectedIds.includes(element.id)), [project.elements, selectedIds])
  const primary = selected[0]

  return (
    <aside className="inspector" aria-label="属性检查器">
      <div className="inspector-tabs" role="tablist">
        {(['layers', 'geometry', 'constraints'] as const).map((tab) => (
          <button key={tab} type="button" role="tab" aria-selected={rightTab === tab} className={rightTab === tab ? 'active' : ''} onClick={() => setRightTab(tab)}>
            {tab === 'layers' ? '图层' : tab === 'geometry' ? '几何' : '约束'}
          </button>
        ))}
      </div>

      {rightTab === 'layers' && (
        <div className="inspector-scroll">
          <div className="layer-actions">
            <button type="button" onClick={duplicateSelected} disabled={!selected.length} title="复制"><Plus size={15} />复制</button>
            <button type="button" onClick={deleteSelected} disabled={!selectedIds.length} title="删除"><Trash2 size={15} />删除</button>
            <button type="button" onClick={groupSelected} disabled={selected.length < 2} title="编组"><Group size={15} />编组</button>
            <button type="button" onClick={ungroupSelected} disabled={!selected.length} title="取消编组"><Ungroup size={15} />解组</button>
          </div>
          <div className="layer-list">
            {[...project.elements].reverse().map((element) => (
              <div key={element.id} className={selectedIds.includes(element.id) ? 'layer-row selected' : 'layer-row'} onClick={(event) => setSelected(event.shiftKey ? [...selectedIds, element.id] : [element.id])}>
                <button type="button" className="mini-icon" aria-label={element.visible ? '隐藏' : '显示'} onClick={(event) => { event.stopPropagation(); toggleVisible(element.id) }}>{element.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                <span className="layer-glyph">{element.type === 'circle' ? '○' : element.type === 'line' ? '／' : element.type === 'path' ? '⌁' : '◇'}</span>
                <span className="layer-name">{element.name}<small>{element.type}</small></span>
                <button type="button" className="mini-icon" aria-label={element.locked ? '解锁' : '锁定'} onClick={(event) => { event.stopPropagation(); toggleLocked(element.id) }}>{element.locked ? <Lock size={13} /> : <LockOpen size={13} />}</button>
                <button type="button" className="mini-icon" aria-label="上移" onClick={(event) => { event.stopPropagation(); reorderElement(element.id, 1) }}><ArrowUp size={13} /></button>
                <button type="button" className="mini-icon" aria-label="下移" onClick={(event) => { event.stopPropagation(); reorderElement(element.id, -1) }}><ArrowDown size={13} /></button>
              </div>
            ))}
          </div>
          <div className="section-label">布尔关系</div>
          <div className="boolean-actions">
            <button type="button" onClick={() => createBoolean('unite')}><Combine size={15} />联合</button>
            <button type="button" onClick={() => createBoolean('subtract')}><Minus size={15} />减去</button>
            <button type="button" onClick={() => createBoolean('intersect')}><SquaresIntersect size={15} />相交</button>
            <button type="button" onClick={() => createBoolean('exclude')}><Split size={15} />排除</button>
          </div>
          {project.booleans.map((node) => <div className={selectedIds.includes(node.id) ? 'boolean-row selected' : 'boolean-row'} key={node.id}><button type="button" className="mini-icon" aria-label={node.visible ? '隐藏布尔结果' : '显示布尔结果'} onClick={() => toggleBoolean(node.id)}>{node.visible ? <Eye size={13} /> : <EyeOff size={13} />}</button><button type="button" className="boolean-select" onClick={() => setSelected([node.id])}><span>{node.name}</span><small>{node.operands.length} 个源</small></button><button type="button" className="mini-icon" aria-label="解除布尔关系" onClick={() => removeBoolean(node.id)}><Unlink size={14} /></button></div>)}
        </div>
      )}

      {rightTab === 'geometry' && (
        <div className="inspector-scroll">
          {primary ? (
            <>
              <div className="selection-heading"><span>{primary.name}</span><small>{selected.length > 1 ? `另有 ${selected.length - 1} 项` : primary.type}</small></div>
              <GeometryFields element={primary} />
              <AppearanceFields element={primary} />
            </>
          ) : <div className="empty-inspector">选择一个几何对象以编辑精确数值。</div>}
          <div className="section-label"><span>构造辅助</span><small>不进入最终导出</small></div>
          <div className="guide-add-row">
            {(Object.keys(guideLabels) as Array<keyof typeof guideLabels>).map((type) => <button type="button" key={type} onClick={() => addGuide(type)}><Plus size={13} />{guideLabels[type]}</button>)}
          </div>
          <div className="guide-list">
            {project.guides.map((guide) => (
              <div key={guide.id}><button type="button" className="mini-icon" aria-label="切换辅助线" onClick={() => toggleGuide(guide.id)}>{guide.visible ? <Eye size={13} /> : <EyeOff size={13} />}</button><span>{guideLabels[guide.type]}</span><code>{guide.value.toFixed(1)}</code><button type="button" className="mini-icon" aria-label="删除辅助线" onClick={() => removeGuide(guide.id)}><X size={13} /></button></div>
            ))}
          </div>
          <div className="section-label"><span>画板</span><small>无单位 viewBox</small></div>
          <div className="field-grid"><NumberField label="宽" value={project.artboard.width} onCommit={(width) => updateArtboard({ width: Math.max(1, width) })} /><NumberField label="高" value={project.artboard.height} onCommit={(height) => updateArtboard({ height: Math.max(1, height) })} /><NumberField label="网格" value={project.artboard.grid} onCommit={(grid) => updateArtboard({ grid: Math.max(1, grid) })} /></div>
          <div className="section-label"><span>命名参数与比例</span><small>几何参考，不是审美定律</small></div>
          <div className="parameter-list">
            {Object.entries(project.parameters).map(([name, value]) => <div key={name}><code>{name}</code><NumberField label="值" value={value} step={0.001} onCommit={(next) => setParameter(name, next)} /><button type="button" className="mini-icon" aria-label={`删除参数 ${name}`} onClick={() => removeParameter(name)}><X size={13} /></button></div>)}
          </div>
          <button type="button" className="subtle-command" onClick={() => setParameter(`dimension_${Object.keys(project.parameters).length + 1}`, 100)}><Plus size={14} />添加命名尺寸</button>
        </div>
      )}

      {rightTab === 'constraints' && (
        <div className="inspector-scroll">
          <div className="constraint-builder">
            <label><span>关系</span><select value={constraintType} onChange={(event) => setConstraintType(event.target.value as ConstraintKind)}>{constraintKinds.map((kind) => <option key={kind} value={kind}>{constraintLabels[kind]}</option>)}</select></label>
            <label><span>数值</span><input type="number" placeholder="自动" value={constraintValue} onChange={(event) => setConstraintValue(event.target.value)} /></label>
            {constraintType === 'ratio' && <div className="ratio-presets" aria-label="比例预设">{[['1:1', 1], ['φ', 1.61803398875], ['√2', Math.SQRT2], ['3:2', 1.5]].map(([label, value]) => <button type="button" key={String(label)} onClick={() => setConstraintValue(String(value))}>{label}</button>)}</div>}
            <button type="button" className="primary-button" onClick={() => addConstraint(constraintType, constraintValue === '' ? undefined : Number(constraintValue))}><Plus size={15} />添加到所选项</button>
          </div>
          <div className="constraint-list">
            {project.constraints.map((constraint) => (
              <div key={constraint.id} className={`${constraint.enabled ? 'constraint-row' : 'constraint-row disabled'} ${solverConflicts.includes(constraint.id) ? 'conflict' : ''}`}>
                <button type="button" className="constraint-toggle" aria-label="启用或停用约束" onClick={() => toggleConstraint(constraint.id)}><i /></button>
                <span><b>{constraint.name}</b><small>{constraint.targets.join(' · ')}</small></span>
                {constraint.value !== undefined && <code>{Number(constraint.value.toFixed(3))}</code>}
                <button type="button" className="mini-icon" aria-label="删除约束" onClick={() => removeConstraint(constraint.id)}><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  )
}
