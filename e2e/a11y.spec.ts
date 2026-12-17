import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { expectScreen, gotoHome, PLAY_RE, playToFinal, startMatch, t, type Screen } from './helpers'

async function check(page: Page, label: string) {
  // Let one-off animations (the reveal's pop and count-up) finish: axe would measure half-blended colours
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  )
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(results.violations, `${label}: ${JSON.stringify(results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]))}`).toEqual([])
  await expect(page.locator('h1'), `${label}: one h1`).toHaveCount(1)
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a, input[type=text], label.choice')]
      .filter((el) => el.offsetParent !== null)
      .map((el) => ({ el: el.outerHTML.slice(0, 80), r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ el }) => el),
  )
  expect(small, `${label}: targets ≥ 44 px`).toEqual([])
}

test('landing', async ({ page }) => {
  await page.goto('/')
  await expectScreen(page, 'landing')
  await expect(page.locator('img.poster')).toHaveJSProperty('complete', true)
  await check(page, 'landing')
  await page.getByRole('link', { name: t.landingCta }).click()
  await expectScreen(page, 'home')
})

test('home, confirm and guidelines', async ({ page }) => {
  await gotoHome(page)
  await expect(page.locator('html')).toHaveAttribute('lang', 'el')
  await check(page, 'home')
  await page.locator('.pool-box summary').click()
  await check(page, 'home categories')
  await page.getByRole('radio', { name: t.modePass }).check()
  await check(page, 'home pass')
  await page.getByRole('button', { name: t.reset }).click()
  await check(page, 'home confirm')
  await page.getByRole('link', { name: t.howToPlay }).click()
  await expectScreen(page, 'guidelines')
  await check(page, 'guidelines')
})

test('every bot-match screen', async ({ page }) => {
  await startMatch(page, { seed: 41 })
  const seen = new Set<string>()
  await playToFinal(page, {
    onScreen: async (s) => {
      const key = s === 'pick' && (await page.getByRole('button', { name: PLAY_RE }).count()) ? 'pick-bot' : s
      if (seen.has(key)) return
      seen.add(key)
      await check(page, key)
    },
  })
  await check(page, 'final')
  expect([...seen].sort()).toEqual(['final', 'pick', 'pick-bot', 'question', 'reveal', 'round'].sort())
})

test('pass-and-play handoff', async ({ page }) => {
  await startMatch(page, { mode: 'pass', seed: 2 })
  await page.locator('button.cover-body').first().click()
  await expectScreen(page, 'handoff' as Screen)
  await check(page, 'handoff')
})

test('every daily-quiz screen', async ({ page }) => {
  await page.goto('/#daily')
  await expectScreen(page, 'daily-intro')
  await check(page, 'daily intro')
  await page.getByRole('button', { name: t.dailyStart }).click()
  for (let i = 0; i < 5; i++) {
    await expectScreen(page, 'daily-question')
    if (i === 0) await check(page, 'daily question')
    await page.locator('button.answer').nth(i % 4).click()
    await expectScreen(page, 'daily-reveal')
    if (i === 0) await check(page, 'daily reveal')
    await page.locator('main button.btn.primary').click()
  }
  await expectScreen(page, 'daily-result')
  await check(page, 'daily result')
})
