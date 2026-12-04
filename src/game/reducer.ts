import { BOTS, drawBot } from './bot'
import { drawFromBag } from './draw'
import { Rng, seedRng } from './rng'
import { scoreAnswer } from './scoring'
import type {
  Action,
  History,
  MatchState,
  PlayerAnswer,
  PlayerIndex,
  Question,
  QuestionBank,
  Round,
  StartPayload,
  State,
} from './types'

export const ROUNDS = 4
export const QUESTIONS_PER_ROUND = 4
export const NAME_MAX = 16
/** Each round offers 2 categories never used before in the match. */
export const MIN_CATEGORIES = ROUNDS * 2

/** The match pool: the enabled ids that exist, in bank order; all of them if too few. */
export function categoryPool(bank: QuestionBank, enabled?: readonly string[]): string[] {
  const all = bank.categories.map((c) => c.id)
  if (!enabled) return all
  const on = new Set(enabled)
  const pool = all.filter((id) => on.has(id))
  return pool.length >= MIN_CATEGORIES ? pool : all
}

export function initialState(history: History = {}): State {
  return { screen: 'home', history }
}

/** Drop unknown ids and duplicates; unknown categories are removed. */
export function sanitizeHistory(raw: unknown, bank: QuestionBank): History {
  const out: History = {}
  if (!raw || typeof raw !== 'object') return out
  for (const cat of bank.categories) {
    const list = (raw as Record<string, unknown>)[cat.id]
    if (!Array.isArray(list)) continue
    const valid = new Set(bank.questions.filter((q) => q.category === cat.id).map((q) => q.id))
    const seen = [...new Set(list.filter((id): id is string => typeof id === 'string' && valid.has(id)))]
    if (seen.length) out[cat.id] = seen
  }
  return out
}

export function cleanName(name: string, fallback: string): string {
  const n = name.trim().slice(0, NAME_MAX)
  return n || fallback
}

function newRound(s: MatchState, rng: Rng): Round {
  const played = new Set(s.rounds.map((r) => r.category))
  const free = s.categories.filter((id) => !played.has(id))
  const options = rng.sample(free, 2) as [string, string]
  const picker = (s.rounds.length % 2) as PlayerIndex
  const botChoice = s.mode === 'bot' && picker === 1 ? options[rng.int(2)] : null
  return { options, picker, botChoice, category: null, questions: [], answers: [[], []] }
}

export function currentRound(s: MatchState): Round {
  return s.rounds[s.roundIndex]
}

export function currentQuestion(bank: QuestionBank, s: MatchState): Question {
  const id = currentRound(s).questions[s.qIndex].id
  return questionById(bank, id)
}

const byIdCache = new WeakMap<QuestionBank, Map<string, Question>>()
export function questionById(bank: QuestionBank, id: string): Question {
  let m = byIdCache.get(bank)
  if (!m) {
    m = new Map(bank.questions.map((q) => [q.id, q]))
    byIdCache.set(bank, m)
  }
  const q = m.get(id)
  if (!q) throw new Error(`Unknown question ${id}`)
  return q
}

export function totals(s: MatchState): [number, number] {
  const t: [number, number] = [0, 0]
  for (const r of s.rounds) for (const p of [0, 1] as const) for (const a of r.answers[p]) t[p] += a.points
  return t
}

/** Bot's answer to the current question, as the reducer will compute it. */
export function pendingBotAnswer(bank: QuestionBank, s: MatchState) {
  return drawBot(s.rng, s.level, currentQuestion(bank, s).difficulty, s.timer)
}

export function botName(s: { level: MatchState['level'] }): string {
  return BOTS[s.level].name
}

function start(bank: QuestionBank, p: StartPayload): MatchState {
  const names: [string, string] =
    p.mode === 'bot'
      ? [cleanName(p.names[0], 'Παίκτης 1'), BOTS[p.level].name]
      : [cleanName(p.names[0], 'Παίκτης 1'), cleanName(p.names[1], 'Παίκτης 2')]
  const rng = new Rng(seedRng(p.seed))
  const s: MatchState = {
    screen: 'pick',
    mode: p.mode,
    level: p.level,
    timer: p.timer,
    names,
    seed: p.seed,
    rng: 0,
    history: sanitizeHistory(p.history, bank),
    categories: categoryPool(bank, p.categories),
    rounds: [],
    roundIndex: 0,
    qIndex: 0,
    turn: 0,
  }
  s.rounds = [newRound(s, rng)]
  s.rng = rng.state
  return s
}

function answerFor(order: number[], choice: number | null, ms: number, timer: MatchState['timer']): PlayerAnswer {
  const limit = timer === 0 ? Infinity : timer * 1000
  const t = Math.max(0, Math.min(ms, limit))
  const pick = choice === null || choice < 0 || choice > 3 ? null : order[choice]
  const correct = pick === 0
  return { pick, ms: t, correct, points: scoreAnswer(correct, t, timer) }
}

export function createReducer(bank: QuestionBank) {
  return function reducer(state: State, action: Action): State {
    if (action.type === 'START') {
      if (state.screen !== 'home' && state.screen !== 'final') return state
      return start(bank, action)
    }
    if (state.screen === 'home') return state
    const s = state
    const round = currentRound(s)

    switch (action.type) {
      case 'HOME':
        return initialState(s.history)

      case 'PICK': {
        if (s.screen !== 'pick') return s
        if (!round.options.includes(action.category)) return s
        if (round.botChoice !== null && action.category !== round.botChoice) return s
        const rng = new Rng(s.rng)
        const ids = bank.questions.filter((q) => q.category === action.category).map((q) => q.id)
        const { drawn, seen } = drawFromBag(ids, s.history[action.category] ?? [], QUESTIONS_PER_ROUND, rng)
        const questions = drawn.map((id) => ({ id, order: rng.shuffle([0, 1, 2, 3]) }))
        const rounds = s.rounds.slice()
        rounds[s.roundIndex] = { ...round, category: action.category, questions }
        return {
          ...s,
          rng: rng.state,
          rounds,
          history: { ...s.history, [action.category]: seen },
          qIndex: 0,
          turn: s.mode === 'pass' ? round.picker : 0,
          screen: s.mode === 'pass' ? 'handoff' : 'question',
        }
      }

      case 'READY':
        if (s.screen !== 'handoff') return s
        return { ...s, screen: 'question' }

      case 'ANSWER': {
        if (s.screen !== 'question') return s
        const rq = round.questions[s.qIndex]
        const q = questionById(bank, rq.id)
        const answers: Round['answers'] = [round.answers[0].slice(), round.answers[1].slice()]
        answers[s.turn][s.qIndex] = answerFor(rq.order, action.choice, action.ms, s.timer)
        let rng = s.rng
        if (s.mode === 'bot') {
          const b = drawBot(s.rng, s.level, q.difficulty, s.timer)
          const correct = b.pick === 0
          answers[1][s.qIndex] = { pick: b.pick, ms: b.ms, correct, points: scoreAnswer(correct, b.ms, s.timer) }
          rng = b.rng
        }
        const rounds = s.rounds.slice()
        rounds[s.roundIndex] = { ...round, answers }
        return { ...s, rng, rounds, screen: 'reveal' }
      }

      case 'NEXT': {
        if (s.screen !== 'reveal') return s
        if (s.qIndex < QUESTIONS_PER_ROUND - 1) return { ...s, qIndex: s.qIndex + 1, screen: 'question' }
        if (s.mode === 'pass' && s.turn === round.picker) {
          return { ...s, qIndex: 0, turn: (1 - s.turn) as PlayerIndex, screen: 'handoff' }
        }
        return { ...s, screen: 'round' }
      }

      case 'NEXT_ROUND': {
        if (s.screen !== 'round') return s
        if (s.roundIndex >= ROUNDS - 1) return { ...s, screen: 'final' }
        const rng = new Rng(s.rng)
        const next = newRound(s, rng)
        return {
          ...s,
          rng: rng.state,
          rounds: [...s.rounds, next],
          roundIndex: s.roundIndex + 1,
          qIndex: 0,
          turn: s.mode === 'pass' ? next.picker : 0,
          screen: 'pick',
        }
      }
    }
    return s
  }
}

export type Outcome = { kind: 'draw' } | { kind: 'win'; winner: PlayerIndex }

export function outcome(s: MatchState): Outcome {
  const [a, b] = totals(s)
  if (a === b) return { kind: 'draw' }
  return { kind: 'win', winner: a > b ? 0 : 1 }
}
