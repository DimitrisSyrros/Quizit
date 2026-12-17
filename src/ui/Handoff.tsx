import { t } from '../strings'
import { Heading } from './common'

export function Handoff({ name, onReady }: { name: string; onReady: () => void }) {
  return (
    <main className="screen handoff">
      <div className="card handoff-card">
        <Heading>{t.handoffTitle(name)}</Heading>
        <p>{t.handoffNote}</p>
        <div className="handoff-anim" aria-hidden="true" />
        <button type="button" className="btn primary big wide" onClick={onReady}>
          {t.handoffReady(name)}
        </button>
      </div>
    </main>
  )
}
