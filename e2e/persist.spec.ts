import { expect, test } from '@playwright/test'
import { expectScreen, gotoHome, levelLabel, playToFinal, t, TOTAL } from './helpers'

test('names, settings and stats survive a reload', async ({ page }) => {
  await gotoHome(page)
  await page.getByRole('radio', { name: t.modePass }).check()
  await page.getByRole('radio', { name: t.timer36 }).check()
  await page.getByLabel(t.player1, { exact: true }).fill('Maria')
  await page.getByLabel(t.player2, { exact: true }).fill('Nikos')
  await page.reload()
  await expect(page.getByRole('radio', { name: t.modePass })).toBeChecked()
  await expect(page.getByRole('radio', { name: t.timer36 })).toBeChecked()
  await expect(page.getByLabel(t.player1, { exact: true })).toHaveValue('Maria')
  await expect(page.getByLabel(t.player2, { exact: true })).toHaveValue('Nikos')

  await page.getByRole('radio', { name: t.modeBot }).check()
  await page.getByRole('radio', { name: levelLabel('easy') }).check()
  await page.getByRole('button', { name: t.start }).click()
  await playToFinal(page)
  await page.getByRole('button', { name: t.home }).click()
  const stats = await page.getByTestId('stats').textContent()
  const one = { won: 0, lost: 0, drawn: 0, passPlayed: 0 }
  expect([t.stats({ ...one, won: 1 }), t.stats({ ...one, lost: 1 }), t.stats({ ...one, drawn: 1 })]).toContain(stats)
  await page.reload()
  await expect(page.getByTestId('stats')).toHaveText(stats!)
  await expect(page.getByRole('radio', { name: levelLabel('easy') })).toBeChecked()
})

test('the game runs when storage throws', async ({ page }) => {
  await page.addInitScript(() => {
    const boom = () => {
      throw new Error('SecurityError')
    }
    Storage.prototype.getItem = boom
    Storage.prototype.setItem = boom
    Storage.prototype.removeItem = boom
  })
  await gotoHome(page)
  await page.getByLabel(t.yourName, { exact: true }).fill('Άννα')
  await page.getByRole('button', { name: t.start }).click()
  await playToFinal(page)
  await expectScreen(page, 'final')
  await page.getByRole('button', { name: t.home }).click()
  // session-only fallback still remembers within the page
  await expect(page.getByTestId('played')).toHaveText(t.played(16, TOTAL))
  await expect(page.getByLabel(t.yourName, { exact: true })).toHaveValue('Άννα')
})
