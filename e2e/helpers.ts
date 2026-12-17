import { expect, type Page } from '@playwright/test'
import data from '../src/data/questions.json' with { type: 'json' }
import { BOTS } from '../src/game/bot'
import type { Level, TimerSetting } from '../src/game/types'
import { t } from '../src/strings'

export { t, BOTS }

export const bank = data as {
  categories: { id: string; name: string }[]
  questions: { id: string; category: string; prompt: string; answers: string[]; difficulty: number }[]
}
export const byId = new Map(bank.questions.map((q) => [q.id, q]))
export const TOTAL = bank.questions.length

export type Screen =
  | 'landing'
  | 'home'
  | 'pick'
  | 'handoff'
  | 'question'
  | 'reveal'
  | 'round'
  | 'final'
  | 'guidelines'
  | 'daily-intro'
  | 'daily-question'
  | 'daily-reveal'
  | 'daily-result'

export interface StartOpts {
  mode?: 'bot' | 'pass'
  level?: Level
  timer?: TimerSetting
  names?: [string, string?]
  seed?: number
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** "N από N καινούριες" for any category's size: categories may differ in size. */
export const ALL_NEW = new RegExp(
  `^(${[...new Set(bank.categories.map((c) => bank.questions.filter((q) => q.category === c.id).length))]
    .map((n) => esc(t.newCount(n, n)))
    .join('|')})$`,
)
export const timerLabel = (tm: TimerSetting) => (tm === 18 ? t.timer18 : tm === 36 ? t.timer36 : t.timerNone)
export const levelLabel = (l: Level) => t.levelLabel(t.levels[l], BOTS[l].name)
/** "Παίξε <category>" on the bot's pick screen. */
export const PLAY_RE = new RegExp(`^${esc(t.playCategory(''))}`)
export const READY_RE = new RegExp(`^${esc(t.handoffReady('§')).replace('§', '.+')}$`)

export const screen = (page: Page) => page.locator('.app').getAttribute('data-screen')

export async function expectScreen(page: Page, s: Screen) {
  await expect(page.locator('.app')).toHaveAttribute('data-screen', s)
}

export async function gotoHome(page: Page, seed = 1) {
  await page.goto(`/?seed=${seed}#play`)
  await expectScreen(page, 'home')
}

export async function configure(page: Page, o: StartOpts = {}) {
  await page.getByRole('radio', { name: o.mode === 'pass' ? t.modePass : t.modeBot, exact: true }).check()
  if (o.mode !== 'pass') await page.getByRole('radio', { name: levelLabel(o.level ?? 'medium'), exact: true }).check()
  await page.getByRole('radio', { name: timerLabel(o.timer ?? 18), exact: true }).check()
  if (o.names) {
    await page.getByLabel(o.mode === 'pass' ? t.player1 : t.yourName, { exact: true }).fill(o.names[0])
    if (o.mode === 'pass') await page.getByLabel(t.player2, { exact: true }).fill(o.names[1] ?? '')
  }
}

export async function startMatch(page: Page, o: StartOpts = {}) {
  await gotoHome(page, o.seed)
  await configure(page, o)
  await page.getByRole('button', { name: t.start }).click()
  await expectScreen(page, 'pick')
}

/** Pass and play: whose turn it is on the question screen ('' in bot matches). */
export async function turnOf(page: Page) {
  const turn = page.getByTestId('turn')
  return (await turn.count()) ? ((await turn.textContent()) ?? '').replace(t.handoffTitle(''), '') : ''
}

export const currentQid = (page: Page) => page.locator('h1[data-qid]').getAttribute('data-qid')

/** Click the answer button for the question's correct answer. */
export async function answerCorrect(page: Page) {
  const q = byId.get((await currentQid(page))!)!
  await page.getByRole('button', { name: q.answers[0], exact: true }).click()
}

export interface Played {
  /** qids in the order seen, with the player whose turn it was. */
  questions: { qid: string; who: string }[]
  handoffs: string[]
  picks: { round: number; botPicked: boolean }[]
}

/** Drive a started match to the final screen. `onScreen` runs before each action. */
export async function playToFinal(
  page: Page,
  opts: {
    answer?: (page: Page, n: number) => Promise<void>
    onScreen?: (s: Screen, page: Page) => Promise<void>
  } = {},
): Promise<Played> {
  const played: Played = { questions: [], handoffs: [], picks: [] }
  let n = 0
  let round = 0
  for (let guard = 0; guard < 200; guard++) {
    const s = (await screen(page)) as Screen
    await opts.onScreen?.(s, page)
    if (s === 'final') return played
    switch (s) {
      case 'pick': {
        round++
        const play = page.getByRole('button', { name: PLAY_RE })
        const botPicked = (await play.count()) > 0
        played.picks.push({ round, botPicked })
        if (botPicked) await play.click()
        else await page.locator('button.cover-body').first().click()
        break
      }
      case 'handoff': {
        const h = (await page.locator('h1').textContent())!
        played.handoffs.push(h.replace(t.handoffTitle(''), ''))
        await page.getByRole('button', { name: READY_RE }).click()
        break
      }
      case 'question': {
        const qid = (await currentQid(page))!
        played.questions.push({ qid, who: await turnOf(page) })
        if (opts.answer) await opts.answer(page, n)
        else await page.locator('button.answer').nth(n % 4).click()
        n++
        break
      }
      case 'reveal':
        await page.locator('main button.btn.primary').click()
        break
      case 'round':
        await page.getByRole('button', { name: new RegExp(`^(${t.nextRound}|${t.seeFinal})$`) }).click()
        break
      default:
        throw new Error(`Unexpected screen ${s}`)
    }
    await page.waitForFunction((prev) => document.querySelector('.app')?.getAttribute('data-screen') !== prev, s)
  }
  throw new Error('Match did not finish')
}

export async function finalScores(page: Page): Promise<[number, number]> {
  return [Number(await page.getByTestId('final-0').textContent()), Number(await page.getByTestId('final-1').textContent())]
}
