import { expect, test, type Page } from '@playwright/test'
import { BOTS, gotoHome, t } from './helpers'

// Safari only tabs to buttons with Option+Tab unless the user changes a setting.
let TAB = 'Tab'

async function tabTo(page: Page, name: RegExp) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press(TAB)
    const text = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      return el ? el.innerText || el.getAttribute('aria-label') || '' : ''
    })
    if (name.test(text.trim())) return
  }
  throw new Error(`Could not tab to ${name}`)
}

async function expectHeadingFocused(page: Page) {
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('H1')
}

const exact = (...labels: string[]) => new RegExp(`^(${labels.join('|')})$`)

test('keyboard-only match', async ({ page, browserName }) => {
  TAB = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  await gotoHome(page, 7)
  await expectHeadingFocused(page)
  await tabTo(page, exact(t.start))

  // focus ring is visible: 3 px solid outline
  const outline = await page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement!)
    return { style: cs.outlineStyle, width: cs.outlineWidth }
  })
  expect(outline).toEqual({ style: 'solid', width: '3px' })

  await page.keyboard.press('Enter')
  let questions = 0
  for (let guard = 0; guard < 120; guard++) {
    const s = await page.locator('.app').getAttribute('data-screen')
    if (s === 'final') break
    await expectHeadingFocused(page)
    if (s === 'pick') {
      // a cover button's text includes its "x από y καινούριες" badge
      await tabTo(page, new RegExp(`${t.newCount(0, 0).replace(/0/g, '\\d+')}|^${t.playCategory('')}`))
      await page.keyboard.press('Enter')
    } else if (s === 'question') {
      questions++
      await page.keyboard.press(String((questions % 4) + 1))
    } else if (s === 'reveal') {
      await tabTo(page, exact(t.nextQuestion, t.seeRound))
      await page.keyboard.press('Enter')
    } else if (s === 'round') {
      await tabTo(page, exact(t.nextRound, t.seeFinal))
      await page.keyboard.press('Enter')
    }
    await page.waitForFunction((prev) => document.querySelector('.app')?.getAttribute('data-screen') !== prev, s)
  }
  expect(questions).toBe(16)
  await expectHeadingFocused(page)
  await expect(page.locator('h1')).toHaveText(exact(t.youWin, t.wins(BOTS.medium.name), t.draw))
})
