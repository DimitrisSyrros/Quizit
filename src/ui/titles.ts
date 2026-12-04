import { outcome, type MatchState } from '../game'
import { t } from '../strings'

export function finalTitle(state: MatchState): string {
  const o = outcome(state)
  if (o.kind === 'draw') return t.draw
  if (state.mode === 'bot') return o.winner === 0 ? t.youWin : t.wins(state.names[1])
  return t.wins(state.names[o.winner])
}
