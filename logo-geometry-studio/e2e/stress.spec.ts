import { expect, test } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'

function stressProject(revision: number) {
  const now = new Date().toISOString()
  const style = { fill: '#181b20', stroke: null, strokeWidth: 0, opacity: 1 }
  const optical = { dx: 0, dy: 0, scaleX: 1, scaleY: 1, rotation: 0 }
  const elements = Array.from({ length: 200 }, (_, index) => ({
    id: `stress-${index}`, type: 'circle', name: `Circle ${index}`, visible: true, locked: false,
    cx: 40 + index % 20 * 48 + (index === 0 ? revision * 0.01 : 0),
    cy: 40 + Math.floor(index / 20) * 96,
    r: 16 + index % 5, style, optical,
  }))
  const constraints = [
    ...elements.map((element, index) => ({ id: `fixed-${index}`, type: 'fixed', name: 'Fixed', targets: [element.id], enabled: true })),
    ...elements.slice(0, 100).map((element, index) => ({ id: `radius-${index}`, type: 'radius', name: 'Radius', targets: [element.id], value: element.r, enabled: true })),
  ]
  return {
    version: 1, meta: { name: 'Stress 200/300', createdAt: now, updatedAt: now },
    artboard: { width: 1000, height: 1000, background: '#ffffff', grid: 10 },
    parameters: { u: 10 }, elements, groups: [], booleans: [], constraints, guides: [], waivers: [],
  }
}

test('200 objects and 300 constraints keep warm P95 under 100 ms', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main')).toHaveAttribute('data-ready', 'true')
  const input = page.locator('input[accept="application/json,.json"]')
  const samples: number[] = []

  for (let index = 0; index < 25; index += 1) {
    const previousRevision = Number(await page.locator('main').getAttribute('data-solver-revision'))
    await input.setInputFiles({
      name: `stress-${index}.json`, mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(stressProject(index))),
    })
    await page.waitForFunction((previous) => Number(document.querySelector('main')?.getAttribute('data-solver-revision')) > previous, previousRevision)
    const status = await page.locator('main').getAttribute('data-solver-status')
    expect(status).toMatch(/under|fully/)
    samples.push(Number(await page.locator('main').getAttribute('data-solver-ms')))
  }

  const warm = samples.slice(5).sort((a, b) => a - b)
  const p95 = warm[Math.ceil(warm.length * 0.95) - 1]
  await mkdir('output/playwright', { recursive: true })
  await writeFile('output/playwright/stress-metrics.json', JSON.stringify({ samples, warmSamples: warm, p95Ms: p95 }, null, 2))
  expect(p95).toBeLessThanOrEqual(100)
})
