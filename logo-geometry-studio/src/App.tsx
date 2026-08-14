import { useEffect, useRef, useState } from 'react'
import { DiagnosticsPanel } from './components/DiagnosticsPanel'
import { Inspector } from './components/Inspector'
import { PaperCanvas } from './components/PaperCanvas'
import { ToolRail } from './components/ToolRail'
import { TopBar } from './components/TopBar'
import { loadActiveProject, saveActiveProject } from './domain/persistence'
import { defaultOptical, defaultStyle, uid } from './domain/project'
import { useSolver } from './solver/useSolver'
import { useStudioStore } from './store/studio'
import './App.css'

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
}

function App() {
  const projectInputRef = useRef<HTMLInputElement>(null)
  const referenceInputRef = useRef<HTMLInputElement>(null)
  const hydratedRef = useRef(false)
  const project = useStudioStore((state) => state.project)
  const inspectorOpen = useStudioStore((state) => state.inspectorOpen)
  const notification = useStudioStore((state) => state.notification)
  const solver = useStudioStore((state) => state.solver)
  const setNotification = useStudioStore((state) => state.setNotification)
  const setTool = useStudioStore((state) => state.setTool)
  const setMode = useStudioStore((state) => state.setMode)
  const setInspectorOpen = useStudioStore((state) => state.setInspectorOpen)
  const setDiagnosticsOpen = useStudioStore((state) => state.setDiagnosticsOpen)
  const deleteSelected = useStudioStore((state) => state.deleteSelected)
  const duplicateSelected = useStudioStore((state) => state.duplicateSelected)
  const undo = useStudioStore((state) => state.undo)
  const redo = useStudioStore((state) => state.redo)
  const addElement = useStudioStore((state) => state.addElement)
  const loadProject = useStudioStore((state) => state.loadProject)
  const [ready, setReady] = useState(false)

  useSolver()

  useEffect(() => {
    if (window.matchMedia('(max-width: 720px)').matches) {
      setInspectorOpen(false)
      setDiagnosticsOpen(false)
    }
  }, [setDiagnosticsOpen, setInspectorOpen])

  useEffect(() => {
    loadActiveProject()
      .then((saved) => { if (saved) loadProject(saved) })
      .catch(() => setNotification('本地工程读取失败，已使用示例工程'))
      .finally(() => { hydratedRef.current = true; setReady(true) })
  }, [loadProject, setNotification])

  useEffect(() => {
    if (!hydratedRef.current) return
    const timer = window.setTimeout(() => {
      saveActiveProject(project).catch(() => setNotification('自动保存失败，请导出工程 JSON'))
    }, 500)
    return () => window.clearTimeout(timer)
  }, [project, setNotification])

  useEffect(() => {
    if (!notification) return
    const timer = window.setTimeout(() => setNotification(null), 3200)
    return () => window.clearTimeout(timer)
  }, [notification, setNotification])

  useEffect(() => {
    const shortcuts: Record<string, Parameters<typeof setTool>[0]> = {
      v: 'select', c: 'circle', e: 'ellipse', r: 'rect', u: 'roundRect', l: 'line', a: 'arc', y: 'polygon', p: 'pen',
    }
    const handler = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return
      const key = event.key.toLowerCase()
      if ((event.ctrlKey || event.metaKey) && key === 'z') {
        event.preventDefault(); if (event.shiftKey) redo(); else undo()
      } else if ((event.ctrlKey || event.metaKey) && key === 'd') {
        event.preventDefault(); duplicateSelected()
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault(); deleteSelected()
      } else if (shortcuts[key]) setTool(shortcuts[key])
      else if (key === '1') setMode('geometry')
      else if (key === '2') setMode('final')
      else if (key === '3') setMode('xray')
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [deleteSelected, duplicateSelected, redo, setMode, setTool, undo])

  const importProject = async (file: File | undefined) => {
    if (!file) return
    try {
      const result = loadProject(JSON.parse(await file.text()))
      if (!result.ok) setNotification(`工程未载入：${result.error}`)
    } catch {
      setNotification('工程未载入：JSON 无法解析')
    }
  }

  const importReference = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      const image = new Image()
      image.onload = () => {
        const scale = Math.min(1, 620 / Math.max(image.width, image.height))
        const width = image.width * scale
        const height = image.height * scale
        addElement({
          id: uid('reference'), type: 'reference', name: file.name, visible: true, locked: true,
          src: reader.result as string, x: (1000 - width) / 2, y: (1000 - height) / 2, width, height,
          style: { ...defaultStyle, opacity: 0.32 }, optical: { ...defaultOptical },
        }, '置入参考图')
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  return (
    <main
      className={inspectorOpen ? 'studio-shell inspector-visible' : 'studio-shell'}
      data-ready={ready}
      data-solver-status={solver.status}
      data-solver-revision={solver.revision ?? 0}
      data-solver-ms={solver.elapsedMs?.toFixed(3) ?? ''}
    >
      <TopBar onImportProject={() => projectInputRef.current?.click()} />
      <div className="workspace">
        <ToolRail onReference={() => referenceInputRef.current?.click()} />
        <PaperCanvas />
        {inspectorOpen && <Inspector />}
      </div>
      <DiagnosticsPanel />
      <input ref={projectInputRef} aria-label="载入工程 JSON" className="visually-hidden" type="file" accept="application/json,.json" onChange={(event) => { importProject(event.target.files?.[0]); event.target.value = '' }} />
      <input ref={referenceInputRef} aria-label="置入参考图片" className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(event) => { importReference(event.target.files?.[0]); event.target.value = '' }} />
      {notification && <div className="toast" role="status">{notification}</div>}
    </main>
  )
}

export default App
