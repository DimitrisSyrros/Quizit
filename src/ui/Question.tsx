import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  currentQuestion,
  currentRound,
  pendingBotAnswer,
  QUESTIONS_PER_ROUND,
  type MatchState,
  type Question as QuestionT,
  type QuestionBank,
  type TimerSetting,
} from '../game'
import { t } from '../strings'
import { Heading } from './common'
import { FEEDBACK_MS } from './timing'

interface Props {
  bank: QuestionBank
  state: MatchState
  onAnswer: (choice: number | null, ms: number) => void
  announce: (msg: string) => void
}

export interface Meta {
  category: string
  counter: string
  /** Pass and play: whose turn it is. */
  turn: string | null
}

/** Category chip, question number and (pass and play) whose turn, as separate lines: no "A · B · C" strings. */
function QMeta({ category, counter, turn }: Meta) {
  return (
    <>
      {turn !== null && (
        <p className="turn" data-testid="turn">
          {t.handoffTitle(turn)}
        </p>
      )}
      <p className="qmeta">
        <span className="chip">{category}</span> <span className="eyebrow">{counter}</span>
      </p>
    </>
  )
}

/** Only this component re-renders every 100 ms. */
const Timer = memo(function Timer({
  limitMs,
  start,
  stopped,
  onTimeout,
  announce,
  ...meta
}: Meta & {
  limitMs: number
  start: number
  /** An answer was tapped: freeze the clock during the feedback moment. */
  stopped: boolean
  onTimeout: () => void
  announce: (msg: string) => void
}) {
  const [elapsed, setElapsed] = useState(0)
  const warned = useRef(false)
  const done = useRef(false)

  useEffect(() => {
    if (stopped) return
    const id = setInterval(() => {
      const e = performance.now() - start
      if (!warned.current && limitMs - e <= 5000) {
        warned.current = true
        announce(t.fiveLeft)
      }
      if (!done.current && e >= limitMs) {
        done.current = true
        clearInterval(id)
        onTimeout()
        return
      }
      setElapsed(e)
    }, 100)
    return () => clearInterval(id)
  }, [limitMs, start, stopped, onTimeout, announce])

  const left = Math.max(0, limitMs - elapsed)
  const secs = Math.ceil(left / 1000)
  return (
    <div className={`qtop${left <= 5000 ? ' low' : ''}`}>
      <div className="ring" style={{ '--p': (left / limitMs) * 100 } as React.CSSProperties} aria-hidden="true">
        <span>{secs}</span>
      </div>
      <div className="qtop-text">
        <QMeta {...meta} />
        <p className="timer-text" data-testid="timer">
          {t.secondsLeft(secs)}
        </p>
      </div>
    </div>
  )
})

function BotLine({ name, ms }: { name: string; ms: number }) {
  const [answered, setAnswered] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setAnswered(true), ms)
    return () => clearTimeout(id)
  }, [ms])
  return (
    <p className={`bot-line${answered ? ' done' : ''}`}>
      <span className="dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span data-testid="bot-line">{answered ? t.botAnswered(name) : t.botThinking(name)}</span>
    </p>
  )
}

export function Question({ bank, state, onAnswer, announce }: Props) {
  const q = currentQuestion(bank, state)
  const rq = currentRound(state).questions[state.qIndex]
  const bot = state.mode === 'bot' ? pendingBotAnswer(bank, state) : null
  return (
    <AskQuestion
      question={q}
      order={rq.order}
      timer={state.timer}
      meta={{
        category: bank.categories.find((c) => c.id === q.category)?.name ?? q.category,
        counter: t.questionOf(state.qIndex + 1, QUESTIONS_PER_ROUND),
        turn: state.mode === 'pass' ? state.names[state.turn] : null,
      }}
      extra={bot && <BotLine name={state.names[1]} ms={bot.ms} />}
      onAnswer={onAnswer}
      announce={announce}
    />
  )
}

/** The question screen itself: clock, prompt and the four answers. Matches and the daily quiz share it. */
export function AskQuestion({
  question: q,
  order,
  timer,
  meta,
  extra,
  onAnswer,
  announce,
}: {
  question: QuestionT
  /** order[displayPos] = original answer index (0 is correct). */
  order: number[]
  timer: TimerSetting
  meta: Meta
  extra?: ReactNode
  /** `choice` is the display position, or null on timeout. */
  onAnswer: (choice: number | null, ms: number) => void
  announce: (msg: string) => void
}) {
  const limitMs = timer * 1000
  const [start] = useState(() => performance.now())
  const answeredRef = useRef(false)
  /** The tapped answer, shown green or red while it shakes, before the reveal screen. */
  const [picked, setPicked] = useState<{ pos: number; ok: boolean } | null>(null)

  const answer = useCallback(
    (choice: number | null) => {
      if (answeredRef.current) return
      answeredRef.current = true
      if (choice === null) {
        onAnswer(null, limitMs)
        return
      }
      const ms = Math.round(performance.now() - start)
      setPicked({ pos: choice, ok: order[choice] === 0 })
      setTimeout(() => onAnswer(choice, ms), FEEDBACK_MS)
    },
    [limitMs, onAnswer, start, order],
  )
  const onTimeout = useCallback(() => answer(null), [answer])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= 4) {
        e.preventDefault()
        answer(n - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answer])

  return (
    <main className="screen question">
      {timer !== 0 ? (
        <Timer limitMs={limitMs} start={start} stopped={picked !== null} onTimeout={onTimeout} announce={announce} {...meta} />
      ) : (
        <div className="qtop">
          <div className="ring" aria-hidden="true">
            <span>∞</span>
          </div>
          <div className="qtop-text">
            <QMeta {...meta} />
            <p className="timer-text">{t.noLimit}</p>
          </div>
        </div>
      )}
      <div className="card page">
        <Heading data-qid={q.id}>{q.prompt}</Heading>
      </div>
      {extra}
      <ol className="answers">
        {order.map((orig, pos) => {
          const mine = picked?.pos === pos
          const state = mine ? (picked.ok ? ' picked ok' : ' picked wrong') : ''
          return (
            <li key={orig}>
              <button type="button" className={`card answer${state}`} onClick={() => answer(pos)}>
                <span className="key" aria-hidden="true">
                  {mine ? (picked.ok ? '✓' : '✗') : pos + 1}
                </span>
                <span>{q.answers[orig]}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className="hint keys-hint">{t.keysHint}</p>
    </main>
  )
}
