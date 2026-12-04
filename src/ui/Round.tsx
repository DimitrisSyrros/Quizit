import { currentRound, questionById, ROUNDS, totals, type MatchState, type QuestionBank } from '../game'
import { t } from '../strings'
import { Heading } from './common'

interface Props {
  bank: QuestionBank
  state: MatchState
  onNext: () => void
}

export function RoundTable({ bank, state, onNext }: Props) {
  const round = currentRound(state)
  const category = bank.categories.find((c) => c.id === round.category)?.name ?? ''
  const roundPts = [0, 1].map((p) => round.answers[p].reduce((n, a) => n + a.points, 0))
  const [t0, t1] = totals(state)
  const last = state.roundIndex === ROUNDS - 1

  return (
    <main className="screen round">
      <Heading>{t.roundResults(state.roundIndex + 1)}</Heading>
      <div className="card table-wrap" role="region" aria-labelledby="round-caption" tabIndex={0}>
        <table>
          <caption id="round-caption">{t.roundCaption(state.roundIndex + 1, category)}</caption>
          <thead>
            <tr>
              <th scope="col">{t.colQuestion}</th>
              <th scope="col">{state.names[0]}</th>
              <th scope="col">{state.names[1]}</th>
            </tr>
          </thead>
          <tbody>
            {round.questions.map((rq, i) => (
              <tr key={rq.id}>
                <th scope="row">{questionById(bank, rq.id).prompt}</th>
                {[0, 1].map((p) => {
                  const a = round.answers[p][i]
                  return (
                    <td key={p} className={a.correct ? 'ok' : 'no'}>
                      <span aria-hidden="true">{a.correct ? '✓' : '✗'}</span>{' '}
                      <span className="sr-only">{a.correct ? t.srCorrect : t.srWrong}</span> {a.points}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t.roundTotal}</th>
              <td>{roundPts[0]}</td>
              <td>{roundPts[1]}</td>
            </tr>
            <tr>
              <th scope="row">{t.matchTotal}</th>
              <td data-testid="total-0">{t0}</td>
              <td data-testid="total-1">{t1}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <button type="button" className="btn primary big wide" onClick={onNext}>
        {last ? t.seeFinal : t.nextRound}
      </button>
    </main>
  )
}
