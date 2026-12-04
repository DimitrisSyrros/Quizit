import type { TimerSetting } from './types'

export function scoreAnswer(correct: boolean, ms: number, timer: TimerSetting): number {
  if (!correct) return 0
  if (timer === 0) return 15
  const limit = timer * 1000
  const t = Math.min(Math.max(ms, 0), limit)
  return 10 + Math.round(10 * (1 - t / limit))
}
