import { describe, expect, it } from 'vitest'
import { bank } from '../data/bank'
import {
  BOTS,
  Rng,
  botAccuracy,
  categoryPool,
  createReducer,
  currentQuestion,
  currentRound,
  drawBot,
  drawFromBag,
  initialState,
  outcome,
  pendingBotAnswer,
  sanitizeHistory,
  scoreAnswer,
  totals,
  type Action,
  type Level,
  type MatchState,
  type State,
  type StartPayload,
} from './index'

const reducer = createReducer(bank)
const LEVELS: Level[] = ['easy', 'medium', 'hard']

function startPayload(over: Partial<StartPayload> = {}): Action {
  return { type: 'START', mode: 'bot', level: 'medium', timer: 18, names: ['Ana', ''], seed: 42, history: {}, ...over }
}

/** Play a whole match; `answer` decides the display choice and ms. */
function playMatch(start: Action, answer: (s: MatchState, i: number) => { choice: number | null; ms: number }) {
  let s: State = reducer(initialState(), start)
  const log: Action[] = [start]
  let i = 0
  const go = (a: Action) => {
    log.push(a)
    s = reducer(s, a)
  }
  for (let guard = 0; guard < 500 && s.screen !== 'final'; guard++) {
    const m = s as MatchState
    switch (m.screen) {
      case 'pick': {
        const r = currentRound(m)
        go({ type: 'PICK', category: r.botChoice ?? r.options[0] })
        break
      }
      case 'handoff':
        go({ type: 'READY' })
        break
      case 'question':
        go({ type: 'ANSWER', ...answer(m, i++) })
        break
      case 'reveal':
        go({ type: 'NEXT' })
        break
      case 'round':
        go({ type: 'NEXT_ROUND' })
        break
    }
  }
  return { state: s as MatchState, log, answered: i }
}

const correctChoice = (s: MatchState) => currentRound(s).questions[s.qIndex].order.indexOf(0)

describe('scoring', () => {
  it('follows 10 + round(10 × (1 − ms/limit))', () => {
    expect(scoreAnswer(true, 0, 18)).toBe(20)
    expect(scoreAnswer(true, 9000, 18)).toBe(15)
    expect(scoreAnswer(true, 18000, 18)).toBe(10)
    expect(scoreAnswer(true, 2000, 18)).toBe(10 + Math.round(10 * (1 - 2 / 18)))
    expect(scoreAnswer(true, 18000, 36)).toBe(15)
    expect(scoreAnswer(false, 100, 18)).toBe(0)
    expect(scoreAnswer(true, 99999, 0)).toBe(15)
    expect(scoreAnswer(false, 1, 0)).toBe(0)
  })
})

describe('bot', () => {
  it.each(LEVELS)('%s accuracy is within 2 points over 20,000 draws', (level) => {
    let rng = 12345
    let hits = 0
    const N = 20000
    for (let i = 0; i < N; i++) {
      const d = drawBot(rng, level, 2, 18)
      rng = d.rng
      if (d.pick === 0) hits++
    }
    expect(Math.abs((hits / N) * 100 - BOTS[level].accuracy)).toBeLessThan(2)
  })

  it('applies difficulty shift and clamps', () => {
    expect(botAccuracy('easy', 1)).toBe(55)
    expect(botAccuracy('hard', 3)).toBe(73)
    expect(botAccuracy('hard', 1)).toBe(95)
  })

  it('thinking time scales with the clock and is capped', () => {
    let rng = 7
    for (let i = 0; i < 2000; i++) {
      const d18 = drawBot(rng, 'easy', 2, 18)
      const d36 = drawBot(rng, 'easy', 2, 36)
      expect(d18.ms).toBeGreaterThanOrEqual(7000)
      expect(d18.ms).toBeLessThanOrEqual(15000)
      expect(d36.ms).toBeLessThanOrEqual(36000 - 400)
      expect(d36.ms).toBeGreaterThanOrEqual(14000)
      expect([1, 2, 3, 0]).toContain(d18.pick)
      rng = d18.rng
    }
  })

  it('wrong answers are uniform over the 3 distractors', () => {
    let rng = 99
    const c = [0, 0, 0, 0]
    for (let i = 0; i < 30000; i++) {
      const d = drawBot(rng, 'easy', 3, 18)
      rng = d.rng
      c[d.pick]++
    }
    const wrong = c[1] + c[2] + c[3]
    for (const k of [1, 2, 3]) expect(Math.abs(c[k] / wrong - 1 / 3)).toBeLessThan(0.02)
  })
})

describe('no-repeat draw', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `q${i}`)

  it('never repeats within a cycle and covers the refill seam', () => {
    const rng = new Rng(1)
    let seen: string[] = []
    let seams = 0
    for (let round = 0; round < 200; round++) {
      const before = new Set(seen)
      const { drawn, seen: next } = drawFromBag(ids, seen, 4, rng)
      expect(new Set(drawn).size).toBe(4)
      const leftover = ids.filter((id) => !before.has(id))
      if (leftover.length < 4) {
        seams++
        // all leftovers are used, and the cycle closed with every question shown once
        for (const id of leftover) expect(drawn).toContain(id)
        expect(new Set([...before, ...leftover]).size).toBe(10)
        // new cycle contains only the extras
        expect(next.length).toBe(4 - leftover.length)
        for (const id of next) expect(before.has(id)).toBe(true)
      } else {
        for (const id of drawn) expect(before.has(id)).toBe(false)
      }
      expect(new Set(next).size).toBe(next.length)
      seen = next
    }
    expect(seams).toBeGreaterThan(20)
  })

  it('each cycle shows every question exactly once before repeats', () => {
    const rng = new Rng(2)
    let seen: string[] = []
    // track per-cycle shown items via the history
    let cycle = new Set<string>()
    for (let round = 0; round < 100; round++) {
      const res = drawFromBag(ids, seen, 4, rng)
      const leftover = ids.filter((id) => !seen.includes(id))
      if (leftover.length < 4) {
        for (const id of leftover) {
          expect(cycle.has(id)).toBe(false)
          cycle.add(id)
        }
        expect(cycle.size).toBe(10)
        cycle = new Set(res.seen)
      } else {
        for (const id of res.drawn) {
          expect(cycle.has(id)).toBe(false)
          cycle.add(id)
        }
      }
      seen = res.seen
    }
  })

  it('first draw is fair over 10,000 seeds (±10%)', () => {
    const counts = new Map<string, number>()
    for (let seed = 0; seed < 10000; seed++) {
      const { drawn } = drawFromBag(ids, [], 4, new Rng(seed))
      counts.set(drawn[0], (counts.get(drawn[0]) ?? 0) + 1)
    }
    for (const id of ids) expect(Math.abs((counts.get(id) ?? 0) - 1000)).toBeLessThanOrEqual(100)
  })

  it('sanitizes unknown ids and categories', () => {
    const h = sanitizeHistory({ general: ['gen-002', 'nope', 'gen-002', 5], bogus: ['x'] }, bank)
    expect(h).toEqual({ general: ['gen-002'] })
    expect(sanitizeHistory('garbage', bank)).toEqual({})
  })
})

describe('reducer', () => {
  it('plays a full bot match with 16 questions; bot picks rounds 2 and 4', () => {
    for (const level of LEVELS) {
      const { state, answered } = playMatch(startPayload({ level }), (s) => ({ choice: correctChoice(s), ms: 3000 }))
      expect(state.screen).toBe('final')
      expect(answered).toBe(16)
      expect(state.rounds.map((r) => r.botChoice !== null)).toEqual([false, true, false, true])
      expect(new Set(state.rounds.map((r) => r.category)).size).toBe(4)
      for (const r of state.rounds) expect(r.answers[0].length + r.answers[1].length).toBe(8)
      expect(totals(state)[0]).toBe(16 * scoreAnswer(true, 3000, 18))
    }
  })

  it('plays a pass-and-play match: 32 answers, picker first', () => {
    const order: number[] = []
    const { state, answered } = playMatch(startPayload({ mode: 'pass', names: ['  ', 'Nikos'] }), (s) => {
      order.push(s.turn)
      return { choice: s.turn === 0 ? correctChoice(s) : null, ms: 1000 }
    })
    expect(answered).toBe(32)
    expect(state.names).toEqual(['Παίκτης 1', 'Nikos'])
    const expected = [0, 1, 0, 1].flatMap((p) => [...Array(4).fill(p), ...Array(4).fill(1 - p)])
    expect(order).toEqual(expected)
    expect(outcome(state)).toEqual({ kind: 'win', winner: 0 })
  })

  it('replays deterministically from the same seed and answers', () => {
    const run = () => playMatch(startPayload({ seed: 777, level: 'hard' }), (_s, i) => ({ choice: i % 4, ms: 500 * (i % 7) }))
    const a = run()
    const b = run()
    expect(b.state).toEqual(a.state)
    // replaying the log gives the same state
    const replay = a.log.reduce<State>((st, act) => reducer(st, act), initialState())
    expect(replay).toEqual(a.state)
  })

  it('pending bot answer matches what the reducer records', () => {
    let s = reducer(initialState(), startPayload({ seed: 5 })) as MatchState
    s = reducer(s, { type: 'PICK', category: currentRound(s).options[1] }) as MatchState
    const pending = pendingBotAnswer(bank, s)
    s = reducer(s, { type: 'ANSWER', choice: 0, ms: 1000 }) as MatchState
    expect(currentRound(s).answers[1][0].pick).toBe(pending.pick)
    expect(currentRound(s).answers[1][0].ms).toBe(pending.ms)
  })

  it('ignores out-of-turn actions', () => {
    const home = initialState()
    for (const a of [{ type: 'PICK', category: 'general' }, { type: 'READY' }, { type: 'ANSWER', choice: 0, ms: 0 }, { type: 'NEXT' }, { type: 'NEXT_ROUND' }] as Action[])
      expect(reducer(home, a)).toBe(home)
    const s = reducer(home, startPayload()) as MatchState
    expect(reducer(s, startPayload())).toBe(s)
    for (const a of [{ type: 'READY' }, { type: 'ANSWER', choice: 0, ms: 0 }, { type: 'NEXT' }, { type: 'NEXT_ROUND' }] as Action[])
      expect(reducer(s, a)).toBe(s)
    const notOffered = bank.categories.find((c) => !currentRound(s).options.includes(c.id))!.id
    expect(reducer(s, { type: 'PICK', category: notOffered })).toBe(s)
    // bot round: picking the other option is ignored
    const r2 = playMatch(startPayload(), () => ({ choice: 0, ms: 0 }))
    const round2 = r2.state.rounds[1]
    const other = round2.options.find((c) => c !== round2.botChoice)!
    let mid: State = initialState()
    for (const a of r2.log) {
      mid = reducer(mid, a)
      if (mid.screen === 'pick' && (mid as MatchState).roundIndex === 1) break
    }
    expect(reducer(mid, { type: 'PICK', category: other })).toBe(mid)
  })

  it('timeout scores zero and untimed correct scores 15', () => {
    let s = reducer(initialState(), startPayload({ timer: 0 })) as MatchState
    s = reducer(s, { type: 'PICK', category: currentRound(s).options[0] }) as MatchState
    const t = reducer(s, { type: 'ANSWER', choice: null, ms: 18000 }) as MatchState
    expect(currentRound(t).answers[0][0]).toMatchObject({ pick: null, correct: false, points: 0 })
    const c = reducer(s, { type: 'ANSWER', choice: correctChoice(s), ms: 120000 }) as MatchState
    expect(currentRound(c).answers[0][0].points).toBe(15)
  })

  it('updates history at each pick and never repeats across matches until the category is exhausted', () => {
    let history = {}
    const shown = new Map<string, string[]>()
    // 200 matches × 16 = 3,200 questions: more than the bank, so some categories wrap around
    for (let m = 0; m < 200; m++) {
      const { state } = playMatch(startPayload({ seed: 1000 + m, history }), () => ({ choice: 0, ms: 0 }))
      for (const r of state.rounds) {
        const list = shown.get(r.category!) ?? []
        list.push(...r.questions.map((q) => q.id))
        shown.set(r.category!, list)
      }
      history = state.history
    }
    let wrapped = 0
    for (const [cat, list] of shown) {
      const size = bank.questions.filter((q) => q.category === cat).length
      // no repeats before the round where the first cycle ends; that round finishes the cycle
      const seam = Math.ceil(size / 4) * 4
      expect(new Set(list.slice(0, seam - 4)).size).toBe(Math.min(seam - 4, list.length))
      if (list.length >= seam) expect(new Set(list.slice(0, seam)).size).toBe(size)
      if (list.length > size) wrapped++
    }
    expect(wrapped).toBeGreaterThan(0)
  })

  it('HOME keeps history', () => {
    let s = reducer(initialState(), startPayload()) as MatchState
    s = reducer(s, { type: 'PICK', category: currentRound(s).options[0] }) as MatchState
    const h = reducer(s, { type: 'HOME' })
    expect(h).toEqual({ screen: 'home', history: s.history })
    expect(Object.values(h.history).flat().length).toBe(4)
    expect(currentQuestion(bank, s).category).toBe(currentRound(s).category)
  })
})

describe('category pool', () => {
  const all = bank.categories.map((c) => c.id)
  const eight = all.slice(3, 11)

  it('only offers enabled categories and never replays one', () => {
    for (let seed = 0; seed < 200; seed++) {
      const { state } = playMatch(startPayload({ seed, categories: eight }), () => ({ choice: 0, ms: 0 }))
      const offered = state.rounds.flatMap((r) => r.options)
      expect(offered.every((id) => eight.includes(id))).toBe(true)
      expect(new Set(state.rounds.map((r) => r.category)).size).toBe(4)
    }
  })

  it('falls back to every category when fewer than 8 valid ids are enabled', () => {
    expect(categoryPool(bank, all.slice(0, 7))).toEqual(all)
    expect(categoryPool(bank, [...all.slice(0, 7), 'music'])).toEqual(all)
    expect(categoryPool(bank, undefined)).toEqual(all)
    expect(categoryPool(bank, [...eight].reverse())).toEqual(eight)
  })
})

describe('question bank schema', () => {
  it('never reuses retired ids', () => {
    const retired = [...Array.from({ length: 8 }, (_, i) => `mus-00${i + 1}`), 'tvs-006']
    for (const id of retired) expect(bank.questions.some((q) => q.id === id)).toBe(false)
  })

  it('has 11 categories with at least 100 valid questions each', () => {
    expect(bank.categories.length).toBe(11)
    const ids = new Set<string>()
    for (const c of bank.categories) {
      const qs = bank.questions.filter((q) => q.category === c.id)
      expect(qs.length).toBeGreaterThanOrEqual(100)
    }
    for (const q of bank.questions) {
      expect(ids.has(q.id)).toBe(false)
      ids.add(q.id)
      expect(q.id).toMatch(/^[a-z]{3}-\d{3}$/)
      expect(bank.categories.some((c) => c.id === q.category)).toBe(true)
      expect(q.prompt.length).toBeGreaterThan(5)
      expect(q.prompt.length).toBeLessThanOrEqual(90)
      expect(q.answers.length).toBe(4)
      expect(new Set(q.answers.map((a) => a.toLowerCase())).size).toBe(4)
      for (const a of q.answers) expect(a.trim()).toBe(a)
      expect([1, 2, 3]).toContain(q.difficulty)
    }
  })
})
