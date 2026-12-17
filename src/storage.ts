import { parseDaily, type DailyRecord } from './game/daily'
import type { History, Level, Mode, TimerSetting } from './game/types'

/** localStorage with try/catch and an in-memory (session-only) fallback. */
const memory = new Map<string, string>()

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(key)
  } catch {
    raw = memory.get(key) ?? null
  }
  if (raw === null) raw = memory.get(key) ?? null
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  const raw = JSON.stringify(value)
  memory.set(key, raw)
  try {
    localStorage.setItem(key, raw)
  } catch {
    /* storage unavailable: session-only */
  }
}

export interface Settings {
  mode: Mode
  level: Level
  timer: TimerSetting
  /** Category ids the player removed from the pool (new categories start enabled). */
  off: string[]
}

export interface Stats {
  won: number
  lost: number
  drawn: number
  passPlayed: number
}

const DEFAULT_SETTINGS: Settings = { mode: 'bot', level: 'medium', timer: 18, off: [] }
const DEFAULT_STATS: Stats = { won: 0, lost: 0, drawn: 0, passPlayed: 0 }

export function loadSettings(): Settings {
  const s = read<Partial<Settings>>('quizit:settings', {})
  return {
    mode: s.mode === 'pass' || s.mode === 'bot' ? s.mode : DEFAULT_SETTINGS.mode,
    level: s.level === 'easy' || s.level === 'medium' || s.level === 'hard' ? s.level : DEFAULT_SETTINGS.level,
    timer: s.timer === 18 || s.timer === 36 || s.timer === 0 ? s.timer : DEFAULT_SETTINGS.timer,
    off: Array.isArray(s.off) ? [...new Set(s.off.filter((id): id is string => typeof id === 'string'))] : [],
  }
}
export const saveSettings = (s: Settings) => write('quizit:settings', s)

export function loadNames(): [string, string] {
  const n = read<unknown>('quizit:names', [])
  const arr = Array.isArray(n) ? n : []
  return [typeof arr[0] === 'string' ? arr[0] : '', typeof arr[1] === 'string' ? arr[1] : '']
}
export const saveNames = (n: [string, string]) => write('quizit:names', n)

export function loadStats(): Stats {
  const s = read<Partial<Stats>>('quizit:stats', {})
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)
  return { won: num(s.won), lost: num(s.lost), drawn: num(s.drawn), passPlayed: num(s.passPlayed) }
}
export const saveStats = (s: Stats) => write('quizit:stats', s)
export { DEFAULT_STATS }

export const loadHistory = (): unknown => read<unknown>('quizit:history', {})
export const saveHistory = (h: History) => write('quizit:history', h)

export const loadDaily = (): DailyRecord => parseDaily(read<unknown>('quizit:daily', null))
export const saveDaily = (r: DailyRecord) => write('quizit:daily', r)
