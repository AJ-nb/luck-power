import paper from 'paper'
import { renderProject } from './geometry'
import type { CanvasMode, ProjectDocumentV1 } from './project'

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function safeName(name: string): string {
  return name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-|-$/g, '') || 'formline-logo'
}

export function projectJson(project: ProjectDocumentV1): string {
  return JSON.stringify(project, null, 2)
}

export function exportProjectFile(project: ProjectDocumentV1): void {
  downloadBlob(new Blob([projectJson(project)], { type: 'application/json' }), `${safeName(project.meta.name)}.formline.json`)
}

export function createSvg(project: ProjectDocumentV1, mode: CanvasMode = 'final', includeBackground = false): string {
  const scope = new paper.PaperScope()
  scope.setup(new scope.Size(project.artboard.width, project.artboard.height))
  renderProject(scope, project, mode)
  const artboard = scope.project.getItem({ match: (item: paper.Item) => item.data.role === 'artboard' })
  if (artboard) {
    if (includeBackground) {
      artboard.strokeColor = null
    } else {
      artboard.remove()
    }
  }
  const svg = scope.project.exportSVG({
    asString: true,
    bounds: new scope.Rectangle(0, 0, project.artboard.width, project.artboard.height),
    precision: 4,
  }) as string
  scope.project.remove()
  return svg
}

export function exportSvgFile(project: ProjectDocumentV1, mode: CanvasMode, includeBackground: boolean): void {
  const suffix = mode === 'geometry' ? '-construction' : ''
  downloadBlob(new Blob([createSvg(project, mode, includeBackground)], { type: 'image/svg+xml' }), `${safeName(project.meta.name)}${suffix}.svg`)
}

export async function exportPngFile(project: ProjectDocumentV1, size: number, includeBackground: boolean): Promise<void> {
  const ratio = project.artboard.height / project.artboard.width
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = Math.max(1, Math.round(size * ratio))
  const scope = new paper.PaperScope()
  scope.setup(canvas)
  renderProject(scope, project, 'final')
  const artboard = scope.project.getItem({ match: (item: paper.Item) => item.data.role === 'artboard' })
  if (artboard) {
    if (includeBackground) artboard.strokeColor = null
    else artboard.remove()
  }
  scope.view.center = new scope.Point(project.artboard.width / 2, project.artboard.height / 2)
  scope.view.zoom = size / project.artboard.width
  scope.view.update()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  scope.project.remove()
  if (!blob) throw new Error('PNG 编码失败')
  downloadBlob(blob, `${safeName(project.meta.name)}-${size}.png`)
}
