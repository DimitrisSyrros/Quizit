import { currentRound, ROUNDS, totals, type MatchState, type QuestionBank } from '../game'
import { t } from '../strings'
import { Heading, Scoreline } from './common'

interface Props {
  bank: QuestionBank
  state: MatchState
  onPick: (category: string) => void
}

const TONES = ['green', 'orange'] as const

export function Pick({ bank, state, onPick }: Props) {
  const round = currentRound(state)
  const name = (id: string) => bank.categories.find((c) => c.id === id)?.name ?? id
  const newCount = (id: string) => {
    const all = bank.questions.filter((q) => q.category === id).length
    const seen = state.history[id]?.length ?? 0
    return { fresh: all - seen, all }
  }
  const pickerName = state.names[round.picker]
  const botPicks = round.botChoice !== null
  const youPick = state.mode === 'bot' && !botPicks

  return (
    <main className="screen pick">
      <p className="eyebrow">{t.roundOf(state.roundIndex + 1, ROUNDS)}</p>
      <Heading>
        {botPicks
          ? t.botChose(pickerName, name(round.botChoice!))
          : youPick
            ? t.chooseCategory
            : t.playerChoose(pickerName)}
      </Heading>
      {state.roundIndex > 0 && <Scoreline names={state.names} scores={totals(state)} />}

      <ul className="covers" aria-label={t.categories}>
        {round.options.map((id, i) => {
          const { fresh, all } = newCount(id)
          const chosen = botPicks && id === round.botChoice
          const body = (
            <>
              {/* name first for screen readers; the badge is positioned at the top visually */}
              <span className="cover-title">{name(id)}</span>{' '}
              {t.taglines[id] && <span className="cover-meta">{t.taglines[id]}</span>}{' '}
              <span className="badges">
                <span className="badge">{t.newCount(fresh, all)}</span>{' '}
                {chosen && <span className="badge picked">{t.chosenBy(pickerName)}</span>}
              </span>
            </>
          )
          return (
            <li key={id} className={`cover tone-${TONES[i % 2]}${chosen ? ' chosen' : ''}`}>
              {i === 1 && (
                <span className="or" aria-hidden="true">
                  {t.or}
                </span>
              )}
              {botPicks ? (
                <div className="cover-body">{body}</div>
              ) : (
                <button type="button" className="cover-body" onClick={() => onPick(id)}>
                  {body}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {botPicks && (
        <button type="button" className="btn primary big wide" onClick={() => onPick(round.botChoice!)}>
          {t.playCategory(name(round.botChoice!))}
        </button>
      )}
    </main>
  )
}
