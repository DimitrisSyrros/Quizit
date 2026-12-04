// Bundled copy of the bank for unit tests only. The app loads it at runtime via loadBank().
import type { QuestionBank } from '../game/types'
import data from './questions.json'

export const bank = data as QuestionBank
