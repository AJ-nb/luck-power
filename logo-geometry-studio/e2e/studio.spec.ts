import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, readFile } from 'node:fs/promises'

const screenshots = 'output/playwright'

async function waitForSolver(page: import('@playwright/test').Page) {
  await expect(page.locator('main')).toHaveAttribute('data-ready', 'true')
  await expect.poll(async () => page.locator('main').getAttribute('data-solver-status')).toMatch(/under|fully|conflict/)
}

test.beforeAll(async () => {
  await mkdir(screenshots, { recursive: true })
})

test('complete logo workflow, persistence, validation and exports', async ({ page }) => {
  const consoleErrors: string[] = []
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('pageerror', (error) => consoleErrors.push(error.message))

  await page.goto('/')
  await waitForSolver(page)
  await expect(page.locator('main')).not.toHaveAttribute('data-solver-status', 'unavailable')

  const canvas = page.getByRole('img', { name: 'Logo 几何编辑画布' }).or(page.locator('canvas[aria-label="Logo 几何编辑画布"]'))
  const box = await canvas.boundingBox()
  if (!box) throw new Error('canvas has no bounds')

  await page.getByRole('button', { name: /^圆 \(C\)$/ }).click()
  await page.mouse.move(box.x + box.width * 0.28, box.y + box.height * 0.38)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.36, box.y + box.height * 0.38)
  await page.mouse.up()
  await page.getByRole('button', { name: /^圆 \(C\)$/ }).click()
  await page.mouse.move(box.x + box.width * 0.56, box.y + box.height * 0.38)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.64, box.y + box.height * 0.38)
  await page.mouse.up()

  await page.getByRole('tab', { name: '图层' }).click()
  const layers = page.locator('.layer-row')
  await expect(layers).toHaveCount(6)
  await layers.nth(0).click()
  await layers.nth(1).click({ modifiers: ['Shift'] })
  await page.getByRole('button', { name: '编组' }).click()

  await page.getByRole('tab', { name: '约束' }).click()
  await page.locator('.constraint-builder select').selectOption('equalRadius')
  await page.getByRole('button', { name: '添加到所选项' }).click()
  await page.locator('.constraint-builder select').selectOption('tangent')
  await page.getByRole('button', { name: '添加到所选项' }).click()
  await expect(page.locator('.constraint-row')).toHaveCount(6)

  await page.getByRole('tab', { name: '几何' }).click()
  const deltaX = page.locator('label.number-field').filter({ hasText: 'ΔX' }).locator('input')
  await deltaX.fill('6')
  await deltaX.press('Enter')
  await page.getByRole('button', { name: '几何', exact: true }).click()
  await page.getByRole('button', { name: '最终', exact: true }).click()
  await page.getByRole('button', { name: 'X-Ray', exact: true }).click()
  await expect(page.getByLabel('构造线透明度')).toBeVisible()

  const referenceInput = page.locator('input[accept^="image/"]')
  await referenceInput.setInputFiles({
    name: 'reference-only.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="red"/></svg>'),
  })

  await page.locator('summary').filter({ hasText: '导出' }).click()
  const svgDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '最终 SVG' }).click()
  const svgDownload = await svgDownloadPromise
  const svgPath = await svgDownload.path()
  if (!svgPath) throw new Error('SVG download path unavailable')
  const svg = await readFile(svgPath, 'utf8')
  expect(svg).toMatch(/viewBox="0(?:,| )0(?:,| )1000(?:,| )1000"/)
  expect(svg).not.toContain('reference-only')
  expect(svg).not.toContain('data:image')

  const pngDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 PNG' }).click()
  const pngDownload = await pngDownloadPromise
  expect(pngDownload.suggestedFilename()).toMatch(/-1024\.png$/)

  const jsonDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '工程 JSON', exact: true }).click()
  const jsonDownload = await jsonDownloadPromise
  const jsonPath = await jsonDownload.path()
  if (!jsonPath) throw new Error('JSON download path unavailable')
  const document = JSON.parse(await readFile(jsonPath, 'utf8'))
  expect(document.version).toBe(1)
  expect(document.groups).toHaveLength(1)
  expect(document.elements.some((element: { type: string }) => element.type === 'reference')).toBe(true)

  const nameInput = page.getByLabel('工程名称')
  await nameInput.fill('持久化测试')
  await nameInput.press('Enter')
  await page.waitForTimeout(700)
  await page.reload()
  await waitForSolver(page)
  await expect(page.getByLabel('工程名称')).toHaveValue('持久化测试')

  const projectInput = page.locator('input[accept="application/json,.json"]')
  await projectInput.setInputFiles({
    name: 'future.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...document, version: 99, meta: { ...document.meta, name: '不应载入' } })),
  })
  await expect(page.locator('.toast')).toContainText('工程未载入')
  await expect(page.getByLabel('工程名称')).toHaveValue('持久化测试')

  await page.keyboard.press('Tab')
  const focusStyle = await page.evaluate(() => {
    const active = document.activeElement
    return active ? getComputedStyle(active).outlineStyle : 'none'
  })
  expect(focusStyle).not.toBe('none')

  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''))).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('editable Bezier path solves a PlaneGCS tangent relation', async ({ page }) => {
  await page.goto('/')
  await waitForSolver(page)
  const now = new Date().toISOString()
  const style = { fill: '#181b20', stroke: '#181b20', strokeWidth: 6, opacity: 1 }
  const optical = { dx: 0, dy: 0, scaleX: 1, scaleY: 1, rotation: 0 }
  const document = {
    version: 1, meta: { name: 'Bezier Tangent', createdAt: now, updatedAt: now },
    artboard: { width: 1000, height: 1000, background: '#ffffff', grid: 25 }, parameters: { u: 25 },
    elements: [
      {
        id: 'curve', type: 'path', name: '可编辑曲线', visible: true, locked: false, style, optical, closed: false,
        pathData: 'M 200 500 C 300 500 400 400 500 500',
        nodes: [
          { x: 200, y: 500, handleIn: { x: 0, y: 0 }, handleOut: { x: 100, y: 0 } },
          { x: 500, y: 500, handleIn: { x: -100, y: -100 }, handleOut: { x: 0, y: 0 } },
        ],
      },
      { id: 'tangent-line', type: 'line', name: '端点切线', visible: true, locked: false, style, optical, x1: 200, y1: 500, x2: 400, y2: 500 },
    ],
    groups: [], booleans: [], guides: [], waivers: [],
    constraints: [{ id: 'bezier-tangent', type: 'tangent', name: '贝塞尔端点切线', targets: ['curve', 'tangent-line'], value: 0, enabled: true }],
  }
  const previousRevision = Number(await page.locator('main').getAttribute('data-solver-revision'))
  await page.locator('input[accept="application/json,.json"]').setInputFiles({
    name: 'bezier-tangent.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(document)),
  })
  await page.waitForFunction((previous) => Number(document.querySelector('main')?.getAttribute('data-solver-revision')) > previous, previousRevision)
  await expect(page.locator('main')).toHaveAttribute('data-solver-status', /under|fully/)

  await page.getByRole('tab', { name: '图层' }).click()
  await page.locator('.layer-row').filter({ hasText: '可编辑曲线' }).click()
  await page.getByRole('tab', { name: '几何' }).click()
  await expect(page.locator('.path-node-fields')).toHaveCount(2)
  const nodeX = page.locator('.path-node-fields').first().locator('label.number-field').filter({ hasText: /^X/ }).locator('input')
  await nodeX.fill('210')
  await nodeX.press('Enter')
  await expect(page.locator('main')).toHaveAttribute('data-solver-status', /under|fully/)
})

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
]) {
  test(`layout and canvas pixels at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await waitForSolver(page)
    const layout = await page.evaluate(() => {
      const rect = (selector: string) => {
        const box = document.querySelector(selector)?.getBoundingClientRect()
        return box ? { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height } : null
      }
      const canvas = document.querySelector('canvas') as HTMLCanvasElement | null
      const context = canvas?.getContext('2d')
      const pixels = canvas && context ? context.getImageData(0, 0, canvas.width, canvas.height).data : new Uint8ClampedArray()
      const colors = new Set<string>()
      for (let index = 0; index < pixels.length; index += Math.max(4, Math.floor(pixels.length / 4000 / 4) * 4)) {
        colors.add(`${pixels[index]},${pixels[index + 1]},${pixels[index + 2]},${pixels[index + 3]}`)
      }
      return {
        top: rect('.top-bar'), workspace: rect('.workspace'), canvas: rect('.canvas-stage'),
        inspector: rect('.inspector'), diagnostics: rect('.diagnostics-panel'), tools: rect('.tool-rail'),
        colorCount: colors.size,
      }
    })
    expect(layout.canvas?.width).toBeGreaterThan(100)
    expect(layout.canvas?.height).toBeGreaterThan(100)
    expect(layout.colorCount).toBeGreaterThan(8)
    expect((layout.top?.bottom ?? 0) <= (layout.workspace?.top ?? 0) + 1).toBe(true)
    expect((layout.workspace?.bottom ?? 0) <= (layout.diagnostics?.top ?? Infinity) + 1).toBe(true)
    if (viewport.width > 720) {
      expect((layout.canvas?.right ?? 0) <= (layout.inspector?.left ?? Infinity) + 1).toBe(true)
    } else {
      expect(layout.inspector).toBeNull()
      expect((layout.tools?.bottom ?? Infinity) <= (layout.canvas?.bottom ?? 0)).toBe(true)
    }
    await page.screenshot({ path: `${screenshots}/viewport-${viewport.width}x${viewport.height}.png`, fullPage: true })
  })
}
