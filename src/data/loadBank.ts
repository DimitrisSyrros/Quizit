import type { QuestionBank } from '../game/types'
// Emitted as a separate hashed asset (precached by the service worker), not bundled into JS.
import questionsUrl from './questions.json?url'

export { questionsUrl }

export async function loadBank(): Promise<QuestionBank> {
  const res = await fetch(questionsUrl)
  if (!res.ok) throw new Error(`Questions failed to load (${res.status})`)
  return (await res.json()) as QuestionBank
}
