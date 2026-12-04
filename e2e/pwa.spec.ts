import { expect, test } from '@playwright/test'
import { expectScreen, playToFinal, startMatch } from './helpers'

test.use({ serviceWorkers: 'allow' })

test('manifest is valid', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  expect(href).toBeTruthy()
  const res = await request.get(`/${href!.replace(/^\//, '')}`)
  expect(res.ok()).toBe(true)
  const m = await res.json()
  expect(m.name).toBe('Quizit')
  expect(m.short_name).toBeTruthy()
  expect(m.start_url).toBeTruthy()
  expect(m.display).toBe('standalone')
  const sizes = m.icons.map((i: { sizes: string }) => i.sizes)
  expect(sizes).toContain('192x192')
  expect(sizes).toContain('512x512')
  expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  for (const icon of m.icons) expect((await request.get(`/${icon.src}`)).ok()).toBe(true)
})

test('service worker registers and a full match plays offline', async ({ page, context }) => {
  await page.goto('/?seed=50#play')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // reload so the page is controlled and every asset comes from the precache
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expectScreen(page, 'home')
  await page.goto('/')
  await expectScreen(page, 'landing')
  await expect.poll(() => page.locator('img.poster').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0)
  // startMatch navigates again; offline, the service worker serves the shell
  await startMatch(page, { seed: 50 })
  await playToFinal(page)
  await expectScreen(page, 'final')
})
