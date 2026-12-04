export type Mode = 'bot' | 'pass'
export type Level = 'easy' | 'medium' | 'hard'
/** Seconds per question; 0 means no limit. */
export type TimerSetting = 18 | 36 | 0
export type Difficulty = 1 | 2 | 3
export type PlayerIndex = 0 | 1

export interface Question {
  id: string
  category: string
  prompt: string
  /** Correct answer is always answers[0]; shuffled at runtime. */
  answers: [string, string, string, string]
  difficulty: Difficulty
}

export interface Category {
  id: string
  name: string
}

export interface QuestionBank {
  categories: Category[]
  questions: Question[]
}

/** { [categoryId]: seenIds[] } for the current cycle of each category's bag. */
export type History = Record<string, string[]>

export interface PlayerAnswer {
  /** Original answer index (0 = correct) or null on timeout. */
  pick: number | null
  ms: number
  correct: boolean
  points: number
}

export interface RoundQuestion {
  id: string
  /** Display order: order[displayPos] = original answer index. */
  order: number[]
}

export interface Round {
  options: [string, string]
  picker: PlayerIndex
  /** Bot's chosen category when the bot is the picker. */
  botChoice: string | null
  category: string | null
  questions: RoundQuestion[]
  answers: [PlayerAnswer[], PlayerAnswer[]]
}

export type Screen = 'home' | 'pick' | 'handoff' | 'question' | 'reveal' | 'round' | 'final'

export interface HomeState {
  screen: 'home'
  history: History
}

export interface MatchState {
  screen: Exclude<Screen, 'home'>
  mode: Mode
  level: Level
  timer: TimerSetting
  names: [string, string]
  seed: number
  rng: number
  history: History
  /** Categories in this match's pool (at least ROUNDS × 2). */
  categories: string[]
  rounds: Round[]
  roundIndex: number
  qIndex: number
  /** Player currently answering. */
  turn: PlayerIndex
}

export type State = HomeState | MatchState

export interface StartPayload {
  mode: Mode
  level: Level
  timer: TimerSetting
  names: [string, string]
  seed: number
  history: History
  /** Enabled categories; fewer than ROUNDS × 2 valid ids means all of them. */
  categories?: string[]
}

export type Action =
  | ({ type: 'START' } & StartPayload)
  | { type: 'PICK'; category: string }
  | { type: 'READY' }
  | { type: 'ANSWER'; choice: number | null; ms: number }
  | { type: 'NEXT' }
  | { type: 'NEXT_ROUND' }
  | { type: 'HOME' }
