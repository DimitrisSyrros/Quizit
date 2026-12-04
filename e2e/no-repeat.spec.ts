import { expect, test } from '@playwright/test'
import { byId, expectScreen, gotoHome, playToFinal, startMatch, t, TOTAL } from './helpers'

test('no question repeats across matches and a reload', async ({ page }) => {
  test.setTimeout(180_000)
  const shown = new Map<string, string[]>()
  for (let m = 0; m < 6; m++) {
    await startMatch(page, { seed: 100 + m, level: 'hard' })
    const played = await playToFinal(page)
    for (const { qid } of played.questions) {
      const cat = byId.get(qid)!.category
      shown.set(cat, [...(shown.get(cat) ?? []), qid])
    }
    if (m === 2) await page.reload()
  }
  let total = 0
  for (const [cat, list] of shown) {
    total += list.length
    // 100 per category: 6 matches never exhaust one, so nothing may repeat (wrap-around is unit-tested)
    expect(new Set(list).size, `${cat}: ${list.join(',')}`).toBe(list.length)
  }
  expect(total).toBe(96)
})

test('pick covers and home show how many questions are new; reset makes all new', async ({ page }) => {
  await gotoHome(page)
  await expect(page.getByTestId('played')).toHaveText(t.played(0, TOTAL))
  await startMatch(page, { seed: 3 })
  await expect(page.locator('.badge').first()).toHaveText(t.newCount(100, 100))
  await playToFinal(page)
  await page.getByRole('button', { name: t.home }).click()
  await expect(page.getByTestId('played')).toHaveText(t.played(16, TOTAL))

  await page.reload()
  await expect(page.getByTestId('played')).toHaveText(t.played(16, TOTAL))
  await page.getByRole('button', { name: t.reset }).click()
  await page.getByRole('button', { name: t.cancel }).click()
  await expect(page.getByTestId('played')).toHaveText(t.played(16, TOTAL))
  await page.getByRole('button', { name: t.reset }).click()
  await page.getByRole('button', { name: t.resetYes }).click()
  await expect(page.getByTestId('played')).toHaveText(t.played(0, TOTAL))
  await page.reload()
  await expect(page.getByTestId('played')).toHaveText(t.played(0, TOTAL))
  await page.getByRole('button', { name: t.start }).click()
  await expectScreen(page, 'pick')
  await expect(page.locator('.badge')).toHaveText([t.newCount(100, 100), t.newCount(100, 100)])
})

test('a partly played category shows fewer new', async ({ page }) => {
  await gotoHome(page)
  await page.evaluate(() => localStorage.setItem('quizit:history', JSON.stringify({ general: ['gen-001', 'gen-002', 'gen-003', 'unknown-id'], geography: ['geo-001'] })))
  await page.reload()
  await expect(page.getByTestId('played')).toHaveText(t.played(4, TOTAL))
})
