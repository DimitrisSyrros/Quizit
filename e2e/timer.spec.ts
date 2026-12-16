import { expect, test, type Page } from '@playwright/test'
import type { TimerSetting } from '../src/game/types'
import { FEEDBACK_MS } from '../src/ui/timing'
import { answerCorrect, BOTS, expectScreen, startMatch, t } from './helpers'

async function toFirstQuestion(page: Page, timer: TimerSetting) {
  await page.clock.install()
  await startMatch(page, { timer, seed: 31 })
  await page.locator('button.cover-body').first().click()
  await expectScreen(page, 'question')
}

test('18 s: 5 s warning is announced, then timeout', async ({ page }) => {
  await toFirstQuestion(page, 18)
  await expect(page.getByTestId('timer')).toHaveText(t.secondsLeft(18))
  await page.clock.runFor(12_000)
  await expect(page.getByTestId('live')).not.toContainText(t.fiveLeft)
  await page.clock.runFor(1_200)
  await expect(page.getByTestId('live')).toHaveText(t.fiveLeft)
  await expectScreen(page, 'question')
  await page.clock.runFor(5_000)
  await expectScreen(page, 'reveal')
  await expect(page.locator('h1')).toHaveText(`✗ ${t.timeUp}`)
  await expect(page.getByTestId('my-points')).toHaveText(t.youScored(0))
  await expect(page.getByTestId('live')).toContainText(t.announce(t.timeUp, '', 0).split(':')[0])
})

test('bot line switches to "has answered"', async ({ page }) => {
  const bot = BOTS.medium.name
  await toFirstQuestion(page, 18)
  await expect(page.getByTestId('bot-line')).toHaveText(t.botThinking(bot))
  await page.clock.runFor(11_100)
  await expect(page.getByTestId('bot-line')).toHaveText(t.botAnswered(bot))
})

test('36 s clock works', async ({ page }) => {
  await toFirstQuestion(page, 36)
  await page.clock.runFor(20_000)
  await expectScreen(page, 'question')
  await expect(page.getByTestId('timer')).toHaveText(t.secondsLeft(16))
  await page.clock.runFor(16_200)
  await expectScreen(page, 'reveal')
})

test('untimed waits 2 minutes and scores +15', async ({ page }) => {
  await toFirstQuestion(page, 0)
  await page.clock.runFor(120_000)
  await expectScreen(page, 'question')
  await answerCorrect(page)
  await page.clock.runFor(FEEDBACK_MS) // the tapped answer's shake and fill run on the installed clock
  await expectScreen(page, 'reveal')
  await expect(page.getByTestId('my-points')).toContainText(t.youScored(15))
  const [head, tail] = t.announce(t.correct, '§', 15).split('§')
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  await expect(page.getByTestId('live')).toHaveText(new RegExp(`^${esc(head)}.+${esc(tail)}$`))
})
