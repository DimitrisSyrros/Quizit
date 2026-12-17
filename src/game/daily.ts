import { Rng } from './rng'
import type { QuestionBank, RoundQuestion } from './types'

/**
 * Daily quiz: the same 5 questions for everyone on a given calendar day, with no server.
 *
 * Every category's questions get one fixed shuffled order, and the categories one fixed
 * shuffled cycle. Day d takes slots 5d … 5d+4 of an endless walk round that cycle: slot s is
 * category cycle[s mod C], its (⌊s / C⌋ mod size)-th question. Five consecutive slots are five
 * different categories (5 < C), every category drains at the same rate, and a category's
 * questions only come back after all of them have been shown (233 questions: about 512 days).
 *
 * The order depends only on the bank's ids, so everyone with the same bank gets the same quiz.
 * Adding questions reshuffles that category's order from then on.
 */
export const DAILY_COUNT = 5
/** Day 0 (#1 in the share text). */
export const DAILY_EPOCH = { year: 2026, month: 0, day: 1 }
const SALT = 0x5eed_da11

/** String hash (FNV-1a) so each category gets its own fixed shuffle. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h | 0
}

const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

/** Days since the epoch for the player's local calendar date (never negative). */
export function dayNumber(date: Date): number {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  const epoch = Date.UTC(DAILY_EPOCH.year, DAILY_EPOCH.month, DAILY_EPOCH.day)
  return Math.max(0, Math.round((local - epoch) / 86_400_000))
}

/** The local calendar date of a day number (noon, clear of daylight-saving edges). */
export const dayDate = (day: number) => new Date(DAILY_EPOCH.year, DAILY_EPOCH.month, DAILY_EPOCH.day + day, 12)

const cache = new WeakMap<QuestionBank, { cycle: string[]; orders: Map<string, string[]> }>()
function plan(bank: QuestionBank) {
  let p = cache.get(bank)
  if (!p) {
    const ids = new Map<string, string[]>()
    for (const q of bank.questions) {
      const list = ids.get(q.category)
      if (list) list.push(q.id)
      else ids.set(q.category, [q.id])
    }
    const cats = bank.categories.map((c) => c.id).filter((id) => ids.has(id))
    const cycle = new Rng(SALT).shuffle(cats.sort(byId))
    const orders = new Map(cycle.map((c) => [c, new Rng(SALT ^ hash(c)).shuffle(ids.get(c)!.sort(byId))]))
    p = { cycle, orders }
    cache.set(bank, p)
  }
  return p
}

/** The day's questions, each with its answer order (order[displayPos] = original index). */
export function dailyQuiz(bank: QuestionBank, day: number): RoundQuestion[] {
  const { cycle, orders } = plan(bank)
  const rng = new Rng(SALT ^ Math.imul(day + 1, 0x9e3779b1))
  const out: RoundQuestion[] = []
  for (let k = 0; k < Math.min(DAILY_COUNT, cycle.length); k++) {
    const s = DAILY_COUNT * day + k
    const ids = orders.get(cycle[s % cycle.length])!
    out.push({ id: ids[Math.floor(s / cycle.length) % ids.length], order: rng.shuffle([0, 1, 2, 3]) })
  }
  return out
}

/** Saved progress and totals for the daily quiz. */
export interface DailyRecord {
  /** Day of `marks` (today's progress or last finished day); null before the first play. */
  day: number | null
  /** Right / wrong per question answered on `day`, in order. */
  marks: boolean[]
  /** Finished days by number of right answers: dist[n] = days with n of 5 right. */
  dist: number[]
  /** Consecutive finished days ending with `lastDone`. */
  streak: number
  maxStreak: number
  lastDone: number | null
}

export const emptyDaily = (): DailyRecord => ({
  day: null,
  marks: [],
  dist: Array(DAILY_COUNT + 1).fill(0),
  streak: 0,
  maxStreak: 0,
  lastDone: null,
})

/** Today's marks (empty when the saved ones belong to another day). */
export const todayMarks = (r: DailyRecord, day: number): boolean[] => (r.day === day ? r.marks : [])

/** Record one answer for `day`; finishing the 5th updates the totals and the streak. */
export function recordDaily(r: DailyRecord, day: number, correct: boolean): DailyRecord {
  const marks = [...todayMarks(r, day), correct]
  if (marks.length > DAILY_COUNT) return r
  const next: DailyRecord = { ...r, day, marks }
  if (marks.length === DAILY_COUNT) {
    const right = marks.filter(Boolean).length
    next.dist = r.dist.map((n, i) => (i === right ? n + 1 : n))
    next.streak = r.lastDone === day - 1 ? r.streak + 1 : 1
    next.maxStreak = Math.max(r.maxStreak, next.streak)
    next.lastDone = day
  }
  return next
}

/** A streak only counts while it is unbroken: yesterday or today must be done. */
export const liveStreak = (r: DailyRecord, today: number) =>
  r.lastDone !== null && today - r.lastDone <= 1 ? r.streak : 0

/** Sanitise whatever was in storage. */
export function parseDaily(raw: unknown): DailyRecord {
  const e = emptyDaily()
  if (!raw || typeof raw !== 'object') return e
  const o = raw as Record<string, unknown>
  const int = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null)
  const marks = Array.isArray(o.marks) ? o.marks.filter((m): m is boolean => typeof m === 'boolean').slice(0, DAILY_COUNT) : []
  const dist = Array.isArray(o.dist) && o.dist.length === DAILY_COUNT + 1 ? o.dist.map((n) => int(n) ?? 0) : e.dist
  return {
    day: int(o.day),
    marks: int(o.day) === null ? [] : marks,
    dist,
    streak: int(o.streak) ?? 0,
    maxStreak: int(o.maxStreak) ?? 0,
    lastDone: int(o.lastDone),
  }
}
