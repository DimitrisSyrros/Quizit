import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  createReducer,
  dayNumber,
  DAILY_COUNT,
  todayMarks,
  type DailyRecord,
  initialState,
  outcome,
  sanitizeHistory,
  type Action,
  type MatchState,
  type QuestionBank,
  type State,
} from './game'
import {
  loadDaily,
  loadHistory,
  loadNames,
  loadSettings,
  loadStats,
  saveDaily,
  saveHistory,
  saveNames,
  saveSettings,
  saveStats,
  type Settings,
} from './storage'
import { Daily } from './ui/Daily'
import { Final } from './ui/Final'
import { Guidelines } from './ui/Guidelines'
import { Handoff } from './ui/Handoff'
import { Home } from './ui/Home'
import { LandingView } from './ui/Landing'
import { Pick } from './ui/Pick'
import { Question } from './ui/Question'
import { Reveal } from './ui/Reveal'
import { RoundTable } from './ui/Round'

/** App-level wrapper: resetting history is a home-screen concern, not a game action. */
type AppAction = Action | { type: 'RESET_HISTORY' }
function makeReducer(bank: QuestionBank) {
  const gameReducer = createReducer(bank)
  return (state: State, action: AppAction): State => {
    if (action.type === 'RESET_HISTORY') return state.screen === 'home' ? initialState({}) : state
    return gameReducer(state, action)
  }
}

/** Test-only `?seed=` makes runs deterministic. */
const urlSeed = (() => {
  const raw = new URLSearchParams(location.search).get('seed')
  const n = raw === null ? NaN : Number(raw)
  return Number.isInteger(n) ? n : null
})()

function randomSeed(): number {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0] | 0
  } catch {
    return (Math.random() * 2 ** 32) | 0
  }
}

type View = 'landing' | 'play' | 'guidelines' | 'daily'
const getView = (): View =>
  location.hash === '#guidelines'
    ? 'guidelines'
    : location.hash === '#play'
      ? 'play'
      : location.hash === '#daily'
        ? 'daily'
        : 'landing'

/**
 * No hash (a fresh open) shows the landing poster; `#play` is the game, `#daily` the daily quiz.
 * The calendar day is read when a view opens, so a daily quiz never changes under the player at midnight.
 */
function useView(): { view: View; today: number } {
  const [v, setV] = useState(() => ({ view: getView(), today: dayNumber(new Date()) }))
  useEffect(() => {
    const on = () => setV({ view: getView(), today: dayNumber(new Date()) })
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return v
}

export default function App({ bank }: { bank: QuestionBank }) {
  const { view, today } = useView()
  const reducer = useMemo(() => makeReducer(bank), [bank])
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState(sanitizeHistory(loadHistory(), bank)))
  const history = state.history
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [names, setNames] = useState<[string, string]>(loadNames)
  const [stats, setStats] = useState(loadStats)
  const [daily, setDaily] = useState<DailyRecord>(loadDaily)
  const onDailyRecord = useCallback((r: DailyRecord) => {
    setDaily(r)
    saveDaily(r)
  }, [])
  const matchCount = useRef(0)
  const recorded = useRef(-1)

  // Live region (WCAG 4.1.3). Alternate a trailing space so repeats re-announce.
  const [live, setLive] = useState('')
  const announce = useCallback((msg: string) => setLive((prev) => (prev === msg ? `${msg} ` : msg)), [])

  // Persist history whenever it changes (at each PICK, and on reset).
  const savedHistory = useRef(history)
  useEffect(() => {
    if (savedHistory.current === history) return
    savedHistory.current = history
    saveHistory(history)
  }, [history])

  // Record stats once per match.
  useEffect(() => {
    if (state.screen !== 'final' || recorded.current === matchCount.current) return
    recorded.current = matchCount.current
    const s = state as MatchState
    const o = outcome(s)
    setStats((prev) => {
      const next = { ...prev }
      if (s.mode === 'pass') next.passPlayed++
      else if (o.kind === 'draw') next.drawn++
      else if (o.winner === 0) next.won++
      else next.lost++
      saveStats(next)
      return next
    })
  }, [state])

  // Names are saved on blur, on start, and when the page is hidden (so a reload mid-typing keeps them).
  const namesRef = useRef(names)
  useEffect(() => {
    namesRef.current = names
  }, [names])
  useEffect(() => {
    const flush = () => saveNames(namesRef.current)
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])

  const start = useCallback(() => {
    saveNames(names)
    matchCount.current++
    const seed = urlSeed !== null ? urlSeed + matchCount.current - 1 : randomSeed()
    setLive('')
    const { mode, level, timer, off } = settings
    const categories = bank.categories.map((c) => c.id).filter((id) => !off.includes(id))
    dispatch({ type: 'START', mode, level, timer, names, seed, history, categories })
  }, [bank, settings, names, history])

  const onAnswer = useCallback((choice: number | null, ms: number) => dispatch({ type: 'ANSWER', choice, ms }), [])

  if (view === 'landing') return <LandingView />
  if (view === 'guidelines')
    return (
      <div className="app" data-screen="guidelines">
        <Guidelines />
      </div>
    )

  const liveRegion = (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="live">
      {live}
    </div>
  )
  if (view === 'daily')
    return (
      <>
        <Daily
          key={today}
          bank={bank}
          today={today}
          timer={settings.timer}
          record={daily}
          onRecord={onDailyRecord}
          announce={announce}
        />
        {liveRegion}
      </>
    )

  let screen
  let key: string = state.screen
  if (state.screen === 'home') {
    screen = (
      <Home
        bank={bank}
        settings={settings}
        names={names}
        stats={stats}
        history={history}
        dailyRight={(() => {
          const m = todayMarks(daily, today)
          return m.length === DAILY_COUNT ? m.filter(Boolean).length : null
        })()}
        onSettings={(s) => {
          setSettings(s)
          saveSettings(s)
        }}
        onNames={setNames}
        onNamesCommit={() => saveNames(names)}
        onStart={start}
        onResetHistory={() => dispatch({ type: 'RESET_HISTORY' })}
      />
    )
  } else {
    const s = state
    key = `${s.screen}-${s.roundIndex}-${s.turn}-${s.qIndex}`
    switch (s.screen) {
      case 'pick':
        screen = <Pick bank={bank} state={s} onPick={(category) => dispatch({ type: 'PICK', category })} />
        break
      case 'handoff':
        screen = <Handoff name={s.names[s.turn]} onReady={() => dispatch({ type: 'READY' })} />
        break
      case 'question':
        screen = <Question bank={bank} state={s} onAnswer={onAnswer} announce={announce} />
        break
      case 'reveal':
        screen = <Reveal bank={bank} state={s} onNext={() => dispatch({ type: 'NEXT' })} announce={announce} />
        break
      case 'round':
        screen = <RoundTable bank={bank} state={s} onNext={() => dispatch({ type: 'NEXT_ROUND' })} />
        break
      case 'final':
        screen = <Final bank={bank} state={s} onAgain={start} onHome={() => dispatch({ type: 'HOME' })} />
        break
    }
  }

  return (
    <>
      <div key={key} className="app" data-screen={state.screen}>
        {screen}
      </div>
      {liveRegion}
    </>
  )
}
