import { expect, test } from '@playwright/test'
import type { Level } from '../src/game/types'
import { BOTS, expectScreen, finalScores, PLAY_RE, playToFinal, startMatch, t } from './helpers'

const levels: Level[] = ['easy', 'medium', 'hard']

for (const level of levels) {
  const name = BOTS[level].name
  test(`full match vs ${level} (${name})`, async ({ page }) => {
    await startMatch(page, { level, names: ['Άννα'], seed: 11 })
    const played = await playToFinal(page, {
      onScreen: async (s) => {
        if (s === 'question') await expect(page.getByTestId('bot-line')).toContainText(name)
      },
    })
    expect(played.questions).toHaveLength(16)
    expect(played.picks.map((p) => p.botPicked)).toEqual([false, true, false, true])
    expect(played.handoffs).toHaveLength(0)

    await expectScreen(page, 'final')
    const [me, bot] = await finalScores(page)
    const title = me > bot ? t.youWin : me < bot ? t.wins(name) : t.draw
    await expect(page.locator('h1')).toHaveText(title)
  })
}

test('bot pick screen shows its choice and a Play button', async ({ page }) => {
  const bot = BOTS.hard.name
  await startMatch(page, { level: 'hard', seed: 3 })
  await playToFinal(page, {
    onScreen: async (s) => {
      if (s !== 'pick') return
      const play = page.getByRole('button', { name: PLAY_RE })
      if ((await play.count()) === 0) return
      const h1 = (await page.locator('h1').textContent())!
      const prefix = t.botChose(bot, '')
      expect(h1.startsWith(prefix)).toBe(true)
      await expect(play).toHaveText(t.playCategory(h1.slice(prefix.length)))
      await expect(page.locator('button.cover-body')).toHaveCount(0)
    },
  })
})
