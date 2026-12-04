import { Rng } from './rng'
import type { Difficulty, Level, TimerSetting } from './types'

export interface BotProfile {
  name: string
  accuracy: number
  /** Thinking time range in ms on the 18 s clock. */
  thinkMs: [number, number]
}

export const BOTS: Record<Level, BotProfile> = {
  easy: { name: 'Πιπ', accuracy: 45, thinkMs: [7000, 15000] },
  medium: { name: 'Εστία', accuracy: 65, thinkMs: [4500, 11000] },
  hard: { name: 'Αθηνά', accuracy: 85, thinkMs: [2500, 7000] },
}

const SHIFT: Record<Difficulty, number> = { 1: 10, 2: 0, 3: -12 }

export function botAccuracy(level: Level, difficulty: Difficulty): number {
  return Math.min(98, Math.max(5, BOTS[level].accuracy + SHIFT[difficulty]))
}

export interface BotDraw {
  /** Original answer index (0 = correct). */
  pick: number
  ms: number
  rng: number
}

/**
 * The bot's answer for one question. Always consumes exactly three draws, so
 * the UI can run the same draw the reducer will make to know when the bot
 * "has answered".
 */
export function drawBot(rngState: number, level: Level, difficulty: Difficulty, timer: TimerSetting): BotDraw {
  const r = new Rng(rngState)
  const hit = r.next() * 100 < botAccuracy(level, difficulty)
  const wrong = 1 + r.int(3)
  const [lo, hi] = BOTS[level].thinkMs
  const scale = timer === 36 ? 2 : 1
  let ms = Math.round(r.range(lo, hi) * scale)
  if (timer !== 0) ms = Math.min(ms, timer * 1000 - 400)
  return { pick: hit ? 0 : wrong, ms, rng: r.state }
}
