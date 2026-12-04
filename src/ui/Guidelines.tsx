import { BOTS } from '../game'
import { t } from '../strings'
import { Heading } from './common'

export function Guidelines() {
  return (
    <main className="screen guidelines">
      <Heading>{t.howToPlay}</Heading>
      <ul className="card rules">
        {t.rules([BOTS.easy.name, BOTS.medium.name, BOTS.hard.name]).map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p>
        <a href="#play">{t.backToGame}</a>
      </p>
    </main>
  )
}
