import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, CircleAlert, Info, ScanLine } from 'lucide-react'
import { useMemo } from 'react'
import { analyzeProject, type DiagnosticFinding } from '../domain/diagnostics'
import { createSvg } from '../domain/export'
import { useStudioStore } from '../store/studio'

const severityIcon = {
  error: CircleAlert,
  warning: AlertTriangle,
  info: Info,
  pass: CheckCircle2,
}

function FindingRow({ finding }: { finding: DiagnosticFinding }) {
  const waive = useStudioStore((state) => state.waiveDiagnostic)
  const Icon = severityIcon[finding.severity]
  return (
    <div className={`finding-row ${finding.severity} ${finding.waived ? 'waived' : ''}`}>
      <Icon size={15} />
      <span><b>{finding.title}</b><small>{finding.detail}</small></span>
      {finding.metric && <code>{finding.metric}</code>}
      {finding.severity !== 'pass' && (
        <button type="button" onClick={() => waive(finding.id)}>{finding.waived ? '恢复诊断' : '有意保留'}</button>
      )}
    </div>
  )
}

export function DiagnosticsPanel() {
  const project = useStudioStore((state) => state.project)
  const solver = useStudioStore((state) => state.solver)
  const open = useStudioStore((state) => state.diagnosticsOpen)
  const setOpen = useStudioStore((state) => state.setDiagnosticsOpen)
  const findings = useMemo(() => analyzeProject(project, solver), [project, solver])
  const previewSvg = useMemo(() => {
    try { return createSvg(project, 'final', false) } catch { return '' }
  }, [project])
  const activeCount = findings.filter((finding) => finding.severity === 'error' || finding.severity === 'warning').length
  const opticalCount = project.elements.filter((element) => {
    const value = element.optical
    return value.dx !== 0 || value.dy !== 0 || value.scaleX !== 1 || value.scaleY !== 1 || value.rotation !== 0
  }).length

  return (
    <section className={open ? 'diagnostics-panel open' : 'diagnostics-panel'} aria-label="设计诊断">
      <button type="button" className="diagnostics-handle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <ScanLine size={16} />
        <span>诊断</span>
        <b>{activeCount ? `${activeCount} 项需复核` : '未发现阻断项'}</b>
        {open ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
      </button>
      {open && (
        <div className="diagnostics-content">
          <div className="findings-column">
            <div className="panel-heading"><span>分项证据</span><small>测量结果不合并为总分</small></div>
            <div className="findings-list">{findings.map((finding) => <FindingRow key={finding.id} finding={finding} />)}</div>
          </div>
          <div className="preview-column" tabIndex={0} aria-label="实际尺寸预览，可滚动">
            <div className="panel-heading"><span>实际尺寸</span><small>透明背景 · 1× 栅格化参照</small></div>
            <div className="size-previews">
              {[16, 24, 32, 48, 64, 128].map((size) => (
                <figure key={size}>
                  <div className="preview-tile" style={{ width: Math.max(38, size), height: Math.max(38, size) }} dangerouslySetInnerHTML={{ __html: previewSvg }} />
                  <figcaption>{size}px</figcaption>
                </figure>
              ))}
            </div>
            <div className="inverse-preview"><span>反白检查</span><div dangerouslySetInnerHTML={{ __html: previewSvg }} /></div>
          </div>
          <div className="logic-column">
            <div className="panel-heading"><span>构造逻辑</span><small>{project.constraints.length} 条关系</small></div>
            <dl>
              <div><dt>基础单位</dt><dd>{project.parameters.u === undefined ? '—' : `${project.parameters.u} u`}</dd></div>
              <div><dt>比例参考</dt><dd>{project.parameters.phi === undefined ? '未定义' : `φ ${project.parameters.phi.toFixed(6)}`}</dd></div>
              <div><dt>布尔节点</dt><dd>{project.booleans.length}</dd></div>
              <div><dt>光学校正</dt><dd>{opticalCount}</dd></div>
              <div><dt>求解状态</dt><dd>{solver.status === 'fully' ? '完全约束' : solver.status === 'conflict' ? '冲突' : solver.status === 'unavailable' ? '降级' : '可继续编辑'}</dd></div>
              <div><dt>本次求解</dt><dd>{solver.elapsedMs === undefined ? '—' : `${solver.elapsedMs.toFixed(2)} ms`}</dd></div>
            </dl>
          </div>
        </div>
      )}
    </section>
  )
}
