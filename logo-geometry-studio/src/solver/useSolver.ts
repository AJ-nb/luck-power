import { useEffect, useRef } from 'react'
import { useStudioStore } from '../store/studio'
import type { SolveRequest, SolveResponse } from './types'

function geometryChanged(before: SolveRequest['elements'], after: SolveRequest['elements']): boolean {
  return JSON.stringify(before) !== JSON.stringify(after)
}

export function useSolver(): void {
  const project = useStudioStore((state) => state.project)
  const applySolvedElements = useStudioStore((state) => state.applySolvedElements)
  const setSolver = useStudioStore((state) => state.setSolver)
  const workerRef = useRef<Worker | null>(null)
  const revisionRef = useRef(0)
  const latestAppliedRef = useRef(0)

  useEffect(() => {
    const worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker
    worker.onerror = () => setSolver({ status: 'unavailable', dof: null, conflicts: [] })
    worker.onmessage = (event: MessageEvent<SolveResponse>) => {
      const response = event.data
      if (response.revision !== revisionRef.current || response.revision <= latestAppliedRef.current) return
      latestAppliedRef.current = response.revision
      const solver = {
        status: response.status,
        dof: response.dof,
        conflicts: response.conflicts,
        revision: response.revision,
        elapsedMs: response.elapsedMs,
      } as const
      const currentElements = useStudioStore.getState().project.elements
      if (response.status !== 'conflict' && response.status !== 'unavailable' && geometryChanged(currentElements, response.elements)) {
        applySolvedElements(response.elements, solver)
      } else {
        setSolver(solver)
      }
    }
    return () => worker.terminate()
  }, [applySolvedElements, setSolver])

  useEffect(() => {
    const worker = workerRef.current
    if (!worker) return
    revisionRef.current += 1
    const request: SolveRequest = {
      type: 'solve', revision: revisionRef.current,
      elements: project.elements, constraints: project.constraints, artboard: project.artboard,
    }
    const timer = window.setTimeout(() => worker.postMessage(request), 24)
    return () => window.clearTimeout(timer)
  }, [project.artboard, project.constraints, project.elements])
}
