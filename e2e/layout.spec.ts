import { expect, test, type Page } from '@playwright/test'
import { expectScreen, gotoHome, playToFinal, startMatch, t } from './helpers'

test.use({ viewport: { width: 320, height: 640 } })

async function noSideScroll(page: Page, label: string) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(w, label).toBeLessThanOrEqual(320)
}

test('no horizontal scroll at 320 px on any screen', async ({ page }) => {
  await page.goto('/')
  await expectScreen(page, 'landing')
  await noSideScroll(page, 'landing')
  await gotoHome(page)
  await page.getByRole('radio', { name: t.modePass }).check()
  await noSideScroll(page, 'home')
  await page.goto('/#guidelines')
  await expectScreen(page, 'guidelines')
  await noSideScroll(page, 'guidelines')

  await page.goto('/#daily')
  await page.getByRole('button', { name: t.dailyStart }).click()
  for (let i = 0; i < 5; i++) {
    await expectScreen(page, 'daily-question')
    await noSideScroll(page, 'daily question')
    await page.locator('button.answer').first().click()
    await expectScreen(page, 'daily-reveal')
    await page.locator('main button.btn.primary').click()
  }
  await expectScreen(page, 'daily-result')
  await noSideScroll(page, 'daily result')

  await startMatch(page, { mode: 'pass', names: ['Κωνσταντινούπολη', 'Παπαδοπουλάκης'], seed: 8 })
  await playToFinal(page, { onScreen: async (s) => noSideScroll(page, s) })
  await noSideScroll(page, 'final')
})

test('reduced motion turns transitions off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await startMatch(page, { seed: 9 })
  expect(await page.locator('button.cover-body').first().evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^0s(, 0s)*$/)
  await page.locator('button.cover-body').first().click()
  expect(await page.locator('button.answer').first().evaluate((el) => getComputedStyle(el).transitionDuration)).toMatch(/^0s(, 0s)*$/)
})

test('motion is on by default', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await startMatch(page, { seed: 9 })
  expect(await page.locator('button.cover-body').first().evaluate((el) => getComputedStyle(el).transitionDuration)).not.toBe('0s')
})
