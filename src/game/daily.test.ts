import { describe, expect, it } from 'vitest'
import { bank } from '../data/bank'
import {
  DAILY_COUNT,
  dailyQuiz,
  dayNumber,
  emptyDaily,
  liveStreak,
  parseDaily,
  recordDaily,
  todayMarks,
  type DailyRecord,
} from './daily'

const cat = new Map(bank.questions.map((q) => [q.id, q.category]))

describe('daily quiz', () => {
  it('counts local calendar days from 1 January 2026', () => {
    expect(dayNumber(new Date(2026, 0, 1, 0, 0))).toBe(0)
    expect(dayNumber(new Date(2026, 0, 1, 23, 59))).toBe(0)
    expect(dayNumber(new Date(2026, 0, 2, 0, 1))).toBe(1)
    // across a daylight-saving change (last Sunday of March in Greece)
    expect(dayNumber(new Date(2026, 3, 1, 12))).toBe(90)
    expect(dayNumber(new Date(2025, 5, 1))).toBe(0)
  })

  it('is the same for everyone and differs from day to day', () => {
    expect(dailyQuiz(bank, 350)).toEqual(dailyQuiz({ ...bank }, 350))
    expect(dailyQuiz(bank, 350).map((q) => q.id)).not.toEqual(dailyQuiz(bank, 351).map((q) => q.id))
  })

  it('has 5 questions from 5 different categories, with shuffled answers', () => {
    for (let d = 0; d < 200; d++) {
      const qs = dailyQuiz(bank, d)
      expect(qs).toHaveLength(DAILY_COUNT)
      expect(new Set(qs.map((q) => cat.get(q.id))).size).toBe(DAILY_COUNT)
      for (const q of qs) expect([...q.order].sort()).toEqual([0, 1, 2, 3])
    }
  })

  it('shows every question of a category once before any of them repeats', () => {
    const cat = new Map(bank.questions.map((q) => [q.id, q.category]))
    const sizes = new Map<string, number>()
    for (const q of bank.questions) sizes.set(q.category, (sizes.get(q.category) ?? 0) + 1)
    // categories come up equally often, so the biggest one takes the longest to go round
    const days = Math.ceil((Math.max(...sizes.values()) * sizes.size) / DAILY_COUNT)
    const shown = new Map<string, string[]>()
    for (let d = 0; d < days; d++)
      for (const q of dailyQuiz(bank, d)) shown.set(cat.get(q.id)!, [...(shown.get(cat.get(q.id)!) ?? []), q.id])
    for (const [c, list] of shown) {
      const size = sizes.get(c)!
      expect(list.length).toBeGreaterThanOrEqual(size)
      expect(new Set(list.slice(0, size)).size).toBe(size)
    }
  })
})

describe('daily record', () => {
  const finish = (r: DailyRecord, day: number, marks: boolean[]) => marks.reduce((acc, m) => recordDaily(acc, day, m), r)

  it('tracks today, the score spread and the streak', () => {
    let r = finish(emptyDaily(), 10, [true, true, false])
    expect(todayMarks(r, 10)).toEqual([true, true, false])
    expect(todayMarks(r, 11)).toEqual([])
    expect(r.dist).toEqual([0, 0, 0, 0, 0, 0])
    r = finish(r, 10, [true, false])
    expect(r.dist[3]).toBe(1)
    expect(r.streak).toBe(1)
    expect(recordDaily(r, 10, true)).toBe(r) // a finished day takes no more answers
    r = finish(r, 11, [true, true, true, true, true])
    expect([r.streak, r.maxStreak, r.dist[5]]).toEqual([2, 2, 1])
    expect(liveStreak(r, 12)).toBe(2)
    expect(liveStreak(r, 13)).toBe(0)
    r = finish(r, 14, [false, false, false, false, false])
    expect([r.streak, r.maxStreak, r.dist[0]]).toEqual([1, 2, 1])
  })

  it('survives garbage in storage', () => {
    expect(parseDaily('nope')).toEqual(emptyDaily())
    expect(parseDaily({ day: 3, marks: [true, 'x', false], dist: [1, 2], streak: -1 })).toEqual({
      ...emptyDaily(),
      day: 3,
      marks: [true, false],
    })
  })
})
