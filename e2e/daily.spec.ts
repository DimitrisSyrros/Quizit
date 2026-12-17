import { expect, test, type Page } from '@playwright/test'
import { dailyQuiz, dayNumber } from '../src/game/daily'
import type { QuestionBank } from '../src/game/types'
import { bank, byId, expectScreen, t } from './helpers'

/** 17 December 2026, mid-morning local time. */
const DAY = new Date(2026, 11, 17, 10, 0)
const dayN = dayNumber(DAY)
const nextDay = new Date(2026, 11, 18, 10, 0)
const quizIds = (d: Date) => dailyQuiz(bank as QuestionBank, dayNumber(d)).map((q) => q.id)

async function openDaily(page: Page, at: Date) {
  await page.clock.setFixedTime(at)
  // a fresh load each time (same-URL hash navigation would not reload the page)
  await page.goto(`/?at=${at.getTime()}#daily`)
}

/** Answer the current daily question: right or wrong. Returns its id. */
async function answer(page: Page, right: boolean) {
  await expectScreen(page, 'daily-question')
  const qid = (await page.locator('h1[data-qid]').getAttribute('data-qid'))!
  const q = byId.get(qid)!
  await page.getByRole('button', { name: right ? q.answers[0] : q.answers[1], exact: true }).click()
  await expectScreen(page, 'daily-reveal')
  return qid
}

async function playDaily(page: Page, marks: boolean[]) {
  await page.getByRole('button', { name: new RegExp(`^(${t.dailyStart}|${t.dailyContinue})$`) }).click()
  const ids: string[] = []
  for (let i = 0; i < marks.length; i++) {
    ids.push(await answer(page, marks[i]))
    await page.getByRole('button', { name: new RegExp(`^(${t.nextQuestion}|${t.dailySeeResult})$`) }).click()
  }
  return ids
}

test('everyone gets the same 5 questions from 5 categories, and the result can be shared', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await openDaily(page, DAY)
  await expectScreen(page, 'daily-intro')
  await expect(page.locator('h1')).toHaveText(t.dailyTitle)

  const marks = [true, false, true, true, false]
  const ids = await playDaily(page, marks)
  expect(ids).toEqual(quizIds(DAY))
  expect(new Set(ids.map((id) => byId.get(id)!.category)).size).toBe(5)

  await expectScreen(page, 'daily-result')
  await expect(page.locator('h1')).toHaveText(t.dailyScore(3, 5))
  await expect(page.getByTestId('daily-verdict')).toHaveText(t.dailyVerdicts[3])
  await expect(page.getByTestId('daily-played')).toHaveText('1')
  await expect(page.getByTestId('daily-streak')).toHaveText('1')

  // The message shows the score only: no question or answer text
  const share = (await page.getByTestId('share-text').textContent())!
  expect(share).toBe(t.dailyShareText(dayN + 1, marks, new URL('/#daily', page.url()).href))
  expect(share).toContain('🟩🟥🟩🟩🟥 3/5')
  for (const id of ids) {
    const q = byId.get(id)!
    expect(share).not.toContain(q.prompt)
    for (const a of q.answers) expect(share).not.toContain(a)
  }
  await page.getByRole('button', { name: t.dailyCopy, exact: true }).click()
  await expect(page.getByTestId('copy-status')).toHaveText(new RegExp(`^(${t.dailyCopied}|${t.dailyCopyFailed})$`))
  if (browserName === 'chromium') {
    await expect(page.getByTestId('copy-status')).toHaveText(t.dailyCopied)
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(share)
  }

  // Done for today: a reload shows the result again, and home says how it went
  await page.reload()
  await expectScreen(page, 'daily-result')
  await expect(page.locator('h1')).toHaveText(t.dailyScore(3, 5))
  await page.getByRole('link', { name: t.home }).click()
  await expectScreen(page, 'home')
  await expect(page.getByTestId('daily-home')).toHaveText(t.dailyHomeDone(3, 5))
  await page.getByRole('link', { name: t.dailySeeResult }).click()
  await expectScreen(page, 'daily-result')
})

test('a half-played quiz resumes, and the next day brings new questions and a streak', async ({ page }) => {
  await openDaily(page, DAY)
  await page.getByRole('button', { name: t.dailyStart }).click()
  const first = await answer(page, true)
  await page.reload()
  await expectScreen(page, 'daily-intro')
  await expect(page.getByText(t.dailyProgress(1, 5))).toBeVisible()
  const rest = await playDaily(page, [true, true, true, true])
  expect([first, ...rest]).toEqual(quizIds(DAY))
  await expect(page.locator('h1')).toHaveText(t.dailyScore(5, 5))

  await openDaily(page, nextDay)
  await expectScreen(page, 'daily-intro')
  const ids = await playDaily(page, [false, false, false, false, false])
  expect(ids).toEqual(quizIds(nextDay))
  expect(ids.filter((id) => quizIds(DAY).includes(id))).toEqual([])
  await expect(page.locator('h1')).toHaveText(t.dailyScore(0, 5))
  await expect(page.getByTestId('daily-played')).toHaveText('2')
  await expect(page.getByTestId('daily-streak')).toHaveText('2')
})

test('home links to the daily quiz', async ({ page }) => {
  await page.clock.setFixedTime(DAY)
  await page.goto('/#play')
  await expectScreen(page, 'home')
  await expect(page.getByTestId('daily-home')).toHaveText(t.dailyHomeTodo)
  await page.getByRole('link', { name: t.dailyPlay }).click()
  await expectScreen(page, 'daily-intro')
})
