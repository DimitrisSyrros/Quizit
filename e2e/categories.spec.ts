import { expect, test } from '@playwright/test'
import { bank, byId, expectScreen, gotoHome, playToFinal, t } from './helpers'

const name = (id: string) => bank.categories.find((c) => c.id === id)!.name
const box = (page: import('@playwright/test').Page, id: string) =>
  page.getByRole('checkbox', { name: name(id), exact: true })

test('removed categories never come up, the pool keeps at least 8, and the choice survives a reload', async ({ page }) => {
  const total = bank.categories.length
  const off = ['sport', 'tv', 'pop']
  await gotoHome(page, 11)
  // the pool is one collapsed row until opened (it opens by itself once some categories are off)
  await page.locator('.pool-box summary').click()
  for (const id of bank.categories.map((c) => c.id)) await expect(box(page, id)).toBeChecked()
  await expect(page.locator('#pool-hint')).toHaveText(t.poolHint(total, total, 8))

  for (const id of off) await box(page, id).uncheck()
  await expect(page.locator('#pool-hint')).toHaveText(t.poolHint(8, total, 8))

  // a 9th removal is refused, with a message
  await box(page, 'history').click()
  await expect(box(page, 'history')).toBeChecked()
  await expect(page.getByRole('status').filter({ hasText: t.poolMin(8) })).toBeVisible()

  await page.reload()
  for (const id of off) await expect(box(page, id)).not.toBeChecked()

  await page.getByRole('button', { name: t.start }).click()
  await expectScreen(page, 'pick')
  const offNames = off.map(name)
  const played = await playToFinal(page, {
    onScreen: async (s) => {
      if (s !== 'pick') return
      for (const title of await page.locator('.cover-title').allTextContents()) expect(offNames).not.toContain(title)
    },
  })
  for (const { qid } of played.questions) expect(off).not.toContain(byId.get(qid)!.category)

  await page.getByRole('button', { name: t.home }).click()
  await page.getByRole('button', { name: t.poolAll }).click()
  for (const id of off) await expect(box(page, id)).toBeChecked()
  await expect(page.getByRole('button', { name: t.poolAll })).toHaveCount(0)
})
