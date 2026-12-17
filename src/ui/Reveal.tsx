import { useEffect, type CSSProperties } from 'react'
import { currentQuestion, currentRound, QUESTIONS_PER_ROUND, totals, type MatchState, type Question, type QuestionBank } from '../game'
import { t } from '../strings'
import { Heading, Rays, Scoreline } from './common'

interface Props {
  bank: QuestionBank
  state: MatchState
  onNext: () => void
  announce: (msg: string) => void
}

export function Reveal({ bank, state, onNext, announce }: Props) {
  const q = currentQuestion(bank, state)
  const round = currentRound(state)
  const rq = round.questions[state.qIndex]
  const mine = round.answers[state.turn][state.qIndex]
  const bot = state.mode === 'bot' ? round.answers[1][state.qIndex] : null
  const title = mine.correct ? t.correct : mine.pick === null ? t.timeUp : t.wrong

  const message = t.announce(title, q.answers[0], mine.points)
  useEffect(() => announce(message), [announce, message])

  const last = state.qIndex === QUESTIONS_PER_ROUND - 1
  const firstOfPair = state.mode === 'pass' && state.turn === round.picker
  const nextLabel = !last ? t.nextQuestion : firstOfPair ? t.donePass(state.names[1 - state.turn]) : t.seeRound

  return (
    <main className={`screen reveal ${mine.correct ? 'was-correct' : 'was-wrong'}`}>
      <p className="eyebrow">{t.questionOf(state.qIndex + 1, QUESTIONS_PER_ROUND)}</p>
      <Heading>
        <span aria-hidden="true">{mine.correct ? '✓ ' : '✗ '}</span>
        {title}
      </Heading>
      <p className="burst" data-testid="my-points">
        {mine.points > 0 && <Rays />}
        {/* CSS draws the counting number; the real text stays for screen readers and tests */}
        <span className={`pts count${mine.points > 0 ? ' plus' : ''}`} style={{ '--to': mine.points } as CSSProperties}>
          <span className="sr-only">{t.scoreBig(mine.points)}</span>
        </span>{' '}
        <span className="unit">{t.scoreUnit(mine.points)}</span>
        {mine.pick !== null && <small> {t.answeredIn(mine.ms)}</small>}
      </p>
      {bot && (
        <Scoreline
          names={state.names}
          scores={totals(state)}
          deltas={[
            <span key="me" className={`delta${mine.points > 0 ? ' up' : ''}`}>
              {t.scoreBig(mine.points)}
            </span>,
            <span key="bot" className="delta-wrap" data-testid="bot-result">
              <span className={`delta${bot.points > 0 ? ' up' : ''}`}>
                <span aria-hidden="true">{bot.correct ? '✓' : '✗'}</span>{' '}
                <span className="sr-only">{bot.correct ? t.srCorrect : t.srWrong}</span> {t.scoreBig(bot.points)}
              </span>{' '}
              <small className="delta-time">{t.answeredIn(bot.ms)}</small>
            </span>,
          ]}
        />
      )}
      <p className="q-line">{q.prompt}</p>
      <RevealedAnswers
        question={q}
        order={rq.order}
        mine={mine.pick}
        tagFor={(orig) => (bot?.pick === orig ? t.botAnswer(state.names[1]) : null)}
      />
      <button type="button" className="btn primary big wide" onClick={onNext}>
        {nextLabel}
      </button>
    </main>
  )
}

/** The four answers after answering: the correct one green, a wrong pick red, each with text tags (WCAG 1.4.1). */
export function RevealedAnswers({
  question: q,
  order,
  mine,
  tagFor,
}: {
  question: Question
  order: number[]
  /** Original index of the player's pick, or null on timeout. */
  mine: number | null
  /** An extra tag for an answer (the bot's pick). */
  tagFor?: (orig: number) => string | null
}) {
  return (
    <ol className="answers revealed">
      {order.map((orig) => {
        const isCorrect = orig === 0
        const isMine = mine === orig
        const extra = tagFor?.(orig)
        return (
          <li key={orig} className={`card answer${isCorrect ? ' is-correct' : ''}${isMine && !isCorrect ? ' is-wrong' : ''}`}>
            <span className="mark" aria-hidden="true">
              {isCorrect ? '✓' : isMine ? '✗' : ''}
            </span>
            <span className="answer-text">{q.answers[orig]}</span>
            <span className="tags">
              {isCorrect && <span className="tag">{t.correctAnswer}</span>}
              {isMine && <span className="tag">{t.yourAnswer}</span>}
              {extra && <span className="tag">{extra}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
