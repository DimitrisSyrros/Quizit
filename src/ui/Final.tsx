import { totals, type MatchState, type QuestionBank } from '../game'
import { t } from '../strings'
import { Heading } from './common'
import { finalTitle } from './titles'

interface Props {
  bank: QuestionBank
  state: MatchState
  onAgain: () => void
  onHome: () => void
}

export function Final({ bank, state, onAgain, onHome }: Props) {
  const total = totals(state)
  return (
    <main className="screen final">
      <Heading>{finalTitle(state)}</Heading>
      <dl className="final-scores">
        {[0, 1].map((p) => (
          <div key={p} className={`score-card ${total[p] > total[1 - p] ? 'paper lead' : 'card'}`}>
            <dt>{state.names[p]}</dt>
            <dd data-testid={`final-${p}`}>{total[p]}</dd>
          </div>
        ))}
      </dl>
      <div className="card table-wrap" role="region" aria-labelledby="final-caption" tabIndex={0}>
        <table>
          <caption id="final-caption">{t.pointsByRound}</caption>
          <thead>
            <tr>
              <th scope="col">{t.colRound}</th>
              <th scope="col">{state.names[0]}</th>
              <th scope="col">{state.names[1]}</th>
            </tr>
          </thead>
          <tbody>
            {state.rounds.map((r, i) => (
              <tr key={i}>
                <th scope="row">
                  {i + 1}. {bank.categories.find((c) => c.id === r.category)?.name}
                </th>
                <td>{r.answers[0].reduce((n, a) => n + a.points, 0)}</td>
                <td>{r.answers[1].reduce((n, a) => n + a.points, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="stack">
        <button type="button" className="btn primary big wide" onClick={onAgain}>
          {t.playAgain}
        </button>
        <button type="button" className="btn big wide" onClick={onHome}>
          {t.home}
        </button>
      </div>
    </main>
  )
}
