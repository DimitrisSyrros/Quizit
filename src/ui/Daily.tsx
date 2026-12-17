import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DAILY_COUNT,
  dailyQuiz,
  dayDate,
  liveStreak,
  recordDaily,
  todayMarks,
  type DailyRecord,
  type QuestionBank,
  type TimerSetting,
} from '../game'
import { t } from '../strings'
import { Heading } from './common'
import { AskQuestion } from './Question'
import { RevealedAnswers } from './Reveal'

export type DailyScreen = 'daily-intro' | 'daily-question' | 'daily-reveal' | 'daily-result'

interface Props {
  bank: QuestionBank
  today: number
  timer: TimerSetting
  record: DailyRecord
  onRecord: (r: DailyRecord) => void
  announce: (msg: string) => void
}

/** The five squares: ✓ / ✗ with text for screen readers (never colour alone). */
function Marks({ marks }: { marks: boolean[] }) {
  return (
    <ol className="daily-marks" aria-label={t.dailyMarks}>
      {Array.from({ length: DAILY_COUNT }, (_, i) => {
        const m = marks[i]
        return (
          <li key={i} className={m === undefined ? 'todo' : m ? 'ok' : 'no'}>
            <span aria-hidden="true">{m === undefined ? '' : m ? '✓' : '✗'}</span>
            {m !== undefined && <span className="sr-only">{t.dailyMark(i + 1, m)}</span>}
          </li>
        )
      })}
    </ol>
  )
}

/** Wraps each daily screen in `.app[data-screen]`; the quiz keeps its own progress across screens. */
export function Daily(props: Props) {
  const [screen, setScreen] = useState<DailyScreen>('daily-intro')
  return (
    <div className="app" data-screen={screen}>
      <DailyFlow {...props} onScreen={setScreen} />
    </div>
  )
}

function DailyFlow({ bank, today, timer, record, onRecord, announce, onScreen }: Props & { onScreen: (s: DailyScreen) => void }) {
  const quiz = useMemo(() => dailyQuiz(bank, today), [bank, today])
  const marks = todayMarks(record, today)
  const done = marks.length >= DAILY_COUNT
  const [phase, setPhase] = useState<'intro' | 'question' | 'reveal' | 'result'>(done ? 'result' : 'intro')
  /** Original index of the last pick (null on timeout), for the reveal. */
  const [lastPick, setLastPick] = useState<number | null>(null)

  const index = phase === 'reveal' ? marks.length - 1 : marks.length
  useEffect(() => onScreen(`daily-${phase}`), [onScreen, phase])

  const rq = quiz[Math.min(index, quiz.length - 1)]
  const q = bank.questions.find((x) => x.id === rq.id)!

  const onAnswer = useCallback(
    (choice: number | null) => {
      const orig = choice === null ? null : rq.order[choice]
      setLastPick(orig)
      onRecord(recordDaily(record, today, orig === 0))
      setPhase('reveal')
    },
    [onRecord, record, today, rq],
  )

  if (phase === 'intro')
    return (
      <main className="screen daily daily-intro">
        <p className="eyebrow">{t.dailyDate(dayDate(today))}</p>
        <Heading>{t.dailyTitle}</Heading>
        <p className="lede">{t.dailyIntro}</p>
        {marks.length > 0 && (
          <>
            <Marks marks={marks} />
            <p>{t.dailyProgress(marks.length, DAILY_COUNT)}</p>
          </>
        )}
        <button type="button" className="btn primary big wide" onClick={() => setPhase('question')}>
          {marks.length > 0 ? t.dailyContinue : t.dailyStart}
        </button>
        <a className="btn big wide" href="#play">
          {t.home}
        </a>
      </main>
    )

  if (phase === 'question') {
    const category = bank.categories.find((c) => c.id === q.category)?.name ?? q.category
    return (
      <AskQuestion
        key={q.id}
        question={q}
        order={rq.order}
        timer={timer}
        meta={{ category, counter: t.questionOf(index + 1, DAILY_COUNT), turn: null }}
        onAnswer={onAnswer}
        announce={announce}
      />
    )
  }

  if (phase === 'reveal') {
    const ok = marks[index]
    const title = ok ? t.correct : lastPick === null ? t.timeUp : t.wrong
    return (
      <DailyReveal
        key={q.id}
        title={title}
        ok={ok}
        index={index}
        marks={marks}
        prompt={q.prompt}
        announce={announce}
        message={t.dailyAnnounce(title, q.answers[0])}
        answers={<RevealedAnswers question={q} order={rq.order} mine={lastPick} />}
        onNext={() => setPhase(done ? 'result' : 'question')}
        last={done}
      />
    )
  }

  return <DailyResult record={record} today={today} marks={marks} />
}

function DailyReveal({
  title,
  ok,
  index,
  marks,
  prompt,
  message,
  answers,
  onNext,
  last,
  announce,
}: {
  title: string
  ok: boolean
  index: number
  marks: boolean[]
  prompt: string
  message: string
  answers: React.ReactNode
  onNext: () => void
  last: boolean
  announce: (msg: string) => void
}) {
  useEffect(() => announce(message), [announce, message])
  return (
    <main className={`screen reveal daily-reveal ${ok ? 'was-correct' : 'was-wrong'}`}>
      <p className="eyebrow">{t.questionOf(index + 1, DAILY_COUNT)}</p>
      <Heading>
        <span aria-hidden="true">{ok ? '✓ ' : '✗ '}</span>
        {title}
      </Heading>
      <Marks marks={marks} />
      <p className="q-line">{prompt}</p>
      {answers}
      <button type="button" className="btn primary big wide" onClick={onNext}>
        {last ? t.dailySeeResult : t.nextQuestion}
      </button>
    </main>
  )
}

/** Copy with the async Clipboard API, falling back to a hidden textarea (older WebKit). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.append(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    ta.remove()
    return ok
  }
}

function DailyResult({ record, today, marks }: { record: DailyRecord; today: number; marks: boolean[] }) {
  const right = marks.filter(Boolean).length
  const played = record.dist.reduce((a, b) => a + b, 0)
  const avg = played ? record.dist.reduce((sum, n, i) => sum + n * i, 0) / played : 0
  const most = Math.max(1, ...record.dist)
  const text = t.dailyShareText(today + 1, marks, `${location.origin}${location.pathname}#daily`)
  const [status, setStatus] = useState('')
  const canShare = typeof navigator.share === 'function'

  return (
    <main className="screen daily daily-result">
      <p className="eyebrow">
        {t.dailyTitle} #{today + 1}
      </p>
      <Heading>{t.dailyScore(right, DAILY_COUNT)}</Heading>
      <Marks marks={marks} />
      <p className="lede" data-testid="daily-verdict">
        {t.dailyVerdicts[right]}
      </p>

      <section className="card daily-stats" aria-labelledby="daily-stats-h">
        <h2 id="daily-stats-h">{t.record}</h2>
        <dl className="daily-numbers">
          <div>
            <dt>{t.dailyPlayedDays}</dt>
            <dd data-testid="daily-played">{played}</dd>
          </div>
          <div>
            <dt>{t.dailyAverage}</dt>
            <dd>{t.dailyAverageValue(avg, DAILY_COUNT)}</dd>
          </div>
          <div>
            <dt>{t.dailyStreak}</dt>
            <dd data-testid="daily-streak">{liveStreak(record, today)}</dd>
          </div>
          <div>
            <dt>{t.dailyBestStreak}</dt>
            <dd>{record.maxStreak}</dd>
          </div>
        </dl>
        <h3>{t.dailyDist}</h3>
        <ol className="daily-dist">
          {record.dist.map((days, n) => (
            <li key={n} className={n === right ? 'today' : undefined}>
              <span className="dist-label">{t.dailyDistRow(n)}</span>
              <span className="dist-bar" aria-hidden="true">
                <i style={{ width: `${Math.max(4, (days / most) * 100)}%` }} />
              </span>
              <span className="dist-days">{t.dailyDays(days)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="paper daily-share" aria-labelledby="daily-share-h">
        <h2 id="daily-share-h">{t.dailyShareTitle}</h2>
        <p className="hint">{t.dailyShareNote}</p>
        <pre data-testid="share-text">{text}</pre>
        <div className="stack">
          <button
            type="button"
            className="btn primary big wide"
            onClick={async () => setStatus((await copyText(text)) ? t.dailyCopied : t.dailyCopyFailed)}
          >
            {t.dailyCopy}
          </button>
          {canShare && (
            <button
              type="button"
              className="btn big wide"
              onClick={() => navigator.share({ text }).catch(() => {})}
            >
              {t.dailyShare}
            </button>
          )}
        </div>
        <p role="status" className="note" data-testid="copy-status">
          {status}
        </p>
      </section>

      <p>{t.dailyTomorrow}</p>
      <a className="btn big wide" href="#play">
        {t.home}
      </a>
    </main>
  )
}
