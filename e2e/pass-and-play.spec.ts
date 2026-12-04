import { expect, test } from '@playwright/test'
import { answerCorrect, expectScreen, finalScores, playToFinal, startMatch, t, turnOf } from './helpers'

test('full 32-question pass-and-play match', async ({ page }) => {
  await startMatch(page, { mode: 'pass', names: ['Μαρία', 'Νίκος'], seed: 21 })
  const played = await playToFinal(page, {
    // Μαρία always answers correctly; Νίκος picks by position
    answer: async (p, n) => {
      const who = await turnOf(p)
      if (who === 'Μαρία') await answerCorrect(p)
      else await p.locator('button.answer').nth(n % 4).click()
    },
    onScreen: async (s) => {
      if (s === 'question' || s === 'reveal' || s === 'handoff') {
        // no scores mid-round
        await expect(page.locator('.scoreline')).toHaveCount(0)
        await expect(page.locator('table')).toHaveCount(0)
      }
      if (s === 'handoff') {
        // nothing from the previous turn is visible
        await expect(page.locator('.answer, .page, .tag')).toHaveCount(0)
      }
    },
  })

  expect(played.questions).toHaveLength(32)
  // handoffs alternate: picker first each round
  expect(played.handoffs).toEqual(['Μαρία', 'Νίκος', 'Νίκος', 'Μαρία', 'Μαρία', 'Νίκος', 'Νίκος', 'Μαρία'])
  const whoOrder = played.questions.map((q) => q.who)
  for (let r = 0; r < 4; r++) {
    const picker = r % 2 === 0 ? 'Μαρία' : 'Νίκος'
    const other = picker === 'Μαρία' ? 'Νίκος' : 'Μαρία'
    expect(whoOrder.slice(r * 8, r * 8 + 8)).toEqual([...Array(4).fill(picker), ...Array(4).fill(other)])
    // partners get the same 4 questions in the same order
    const qids = played.questions.slice(r * 8, r * 8 + 8).map((q) => q.qid)
    expect(qids.slice(4)).toEqual(qids.slice(0, 4))
  }

  await expectScreen(page, 'final')
  const [maria, nikos] = await finalScores(page)
  expect(maria).toBeGreaterThan(0)
  const title = maria > nikos ? t.wins('Μαρία') : maria < nikos ? t.wins('Νίκος') : t.draw
  await expect(page.locator('h1')).toHaveText(title)
})

test('round table shows both players per question', async ({ page }) => {
  await startMatch(page, { mode: 'pass', names: ['', ''], seed: 5 })
  await playToFinal(page, {
    onScreen: async (s) => {
      if (s !== 'round') return
      await expect(page.locator('caption')).toHaveText(new RegExp(`^${t.roundCaption(0, '').replace('0', '\\d')}`))
      await expect(page.locator('thead th')).toHaveText([t.colQuestion, t.player1, t.player2])
      await expect(page.locator('tbody tr')).toHaveCount(4)
      await expect(page.locator('tbody td').first()).toHaveText(/[✓✗].*\d+/)
    },
  })
})
