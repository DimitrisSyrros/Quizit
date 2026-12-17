/** All user-facing text (Greek). Tests import this too, so copy lives in one place. */
import type { Level } from './game/types'

/** Non-breaking space: keeps a number together with its unit. */
const NB = '\u00a0'
const oneDecimal = new Intl.NumberFormat('el', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const pointsNom = (n: number) => (n === 1 ? `1${NB}πόντος` : `${n}${NB}πόντοι`)
const secs = (ms: number) => oneDecimal.format(ms / 1000)
/** Greek thousands separator: 1.100, not 1100. */
const num = new Intl.NumberFormat('el').format

export const t = {
  lang: 'el',
  appName: 'Quizit',

  // Landing
  tagline: 'Δύο μυαλά. Ένας νικητής.',
  landingAlt:
    'Αφίσα του Quizit: δύο παίκτες αντικριστά, με σύμβολα γνώσεων πάνω από τα κεφάλια τους (πλανήτης, ναός, βιβλίο, γλόμπος, κλακέτα, νότα).',
  landingCta: 'Παίξε τώρα',

  // Home
  playAgainst: 'Τρόπος παιχνιδιού',
  modeBot: 'Με τον υπολογιστή',
  modePass: 'Με φίλο',
  modePassHint: 'Με φίλο: παίζετε εναλλάξ στην ίδια συσκευή.',
  opponent: 'Αντίπαλος',
  levels: { easy: 'Εύκολο', medium: 'Μέτριο', hard: 'Δύσκολο' } satisfies Record<Level, string>,
  /** Accessible name of a bot card: matches its visible text (name, then level). */
  levelLabel: (level: string, bot: string) => `${bot} ${level}`,
  /** The unit lives in the legend so the toggle segments stay short. */
  timePerQuestion: 'Χρόνος ανά ερώτηση (δευτερόλεπτα)',
  timer18: '18',
  timer36: '36',
  timerNone: 'Χωρίς όριο',
  pool: 'Κατηγορίες',
  poolHint: (on: number, total: number, min: number) =>
    `${on} από ${total} επιλεγμένες. Κάθε αγώνας χρειάζεται τουλάχιστον ${min}.`,
  poolMin: (min: number) => `Δεν γίνεται: χρειάζονται τουλάχιστον ${min} κατηγορίες.`,
  /** The closed category row: "11 από 11". */
  poolCount: (on: number, total: number) => `${on} από ${total}`,
  poolAll: 'Επιλογή όλων',
  names: 'Ονόματα',
  yourName: 'Το όνομά σου',
  player1: 'Παίκτης 1',
  player2: 'Παίκτης 2',
  start: 'Έναρξη αγώνα',
  record: 'Τα στατιστικά σου',
  stats: (s: { won: number; lost: number; drawn: number; passPlayed: number }) =>
    `Εναντίον υπολογιστή: ${num(s.won)} νίκες, ${num(s.lost)} ήττες, ${num(s.drawn)} ισοπαλίες. Με φίλο: ${num(s.passPlayed)} αγώνες.`,
  played: (n: number, total: number) => `${num(n)} από ${num(total)} ερωτήσεις έχουν παιχτεί`,
  reset: 'Επαναφορά ιστορικού ερωτήσεων',
  resetConfirm: (total: number) => `Να γίνει επαναφορά; Και οι ${num(total)} ερωτήσεις θα είναι ξανά καινούριες.`,
  resetYes: 'Ναι, επαναφορά',
  cancel: 'Άκυρο',
  resetDone: 'Το ιστορικό ερωτήσεων μηδενίστηκε.',
  howToPlay: 'Πώς παίζεται',

  // Pick
  roundOf: (i: number, n: number) => `Γύρος ${i} από ${n}`,
  chooseCategory: 'Διάλεξε κατηγορία',
  playerChoose: (name: string) => `${name}, διάλεξε κατηγορία`,
  botChose: (bot: string, cat: string) => `${bot} διάλεξε: ${cat}`,
  categories: 'Κατηγορίες',
  or: 'ή',
  taglines: {
    general: 'Λίγο απ’ όλα',
    geography: 'Χώρες, νησιά και ωκεανοί',
    science: 'Από τα άτομα ως τους πλανήτες',
    history: 'Από τον Μαραθώνα στο Βερολίνο',
    pop: 'Από τους Beatles στη Eurovision',
    classical: 'Από τον Βιβάλντι στην Κάλλας',
    sport: 'Γήπεδα, ρεκόρ και μετάλλια',
    mythology: 'Θεοί, ήρωες και τέρατα',
    nature: 'Ζώα, φυτά και θάλασσες',
    tv: 'Από το Friends στο «Νησί»',
    cinema: 'Όσκαρ, Κάννες και Ζορμπάς',
  } as Record<string, string>,
  newCount: (fresh: number, all: number) => `${num(fresh)} από ${num(all)} καινούριες`,
  chosenBy: (name: string) => `επιλογή: ${name}`,
  playCategory: (cat: string) => `Παίξε ${cat}`,

  // Handoff
  handoffTitle: (name: string) => `Σειρά έχει: ${name}`,
  handoffNote: 'Δώσε το κινητό. Οι υπόλοιποι, μην κοιτάτε την οθόνη!',
  handoffReady: (name: string) => `Είμαι ${name}, ξεκινάμε`,

  // Question
  questionOf: (i: number, n: number) => `Ερώτηση ${i} από ${n}`,
  secondsLeft: (s: number) => (s === 1 ? `Απομένει 1${NB}δευτερόλεπτο` : `Απομένουν ${s}${NB}δευτερόλεπτα`),
  fiveLeft: `Απομένουν 5${NB}δευτερόλεπτα`,
  noLimit: 'Χωρίς όριο χρόνου',
  keysHint: 'Συμβουλή: πάτα τα πλήκτρα 1 έως 4 για να απαντήσεις.',
  botThinking: (bot: string) => `${bot} σκέφτεται…`,
  botAnswered: (bot: string) => `${bot} απάντησε`,

  // Reveal
  correct: 'Σωστό',
  wrong: 'Λάθος',
  timeUp: 'Τέλος χρόνου',
  /** Shown as a big number + unit, e.g. "+17 πόντοι". */
  scoreBig: (n: number) => (n > 0 ? `+${n}` : '0'),
  scoreUnit: (n: number) => (n === 1 ? 'πόντος' : 'πόντοι'),
  youScored: (n: number) => `${n > 0 ? `+${n}` : '0'} ${n === 1 ? 'πόντος' : 'πόντοι'}`,
  answeredIn: (ms: number) => `σε ${secs(ms)}${NB}δευτ.`,
  vs: 'vs',
  announce: (title: string, answer: string, points: number) =>
    `${title}. Η σωστή απάντηση είναι: ${answer}. ${pointsNom(points)}`,
  correctAnswer: 'Σωστή απάντηση',
  yourAnswer: 'Η απάντησή σου',
  botAnswer: (bot: string) => `Απάντηση: ${bot}`,
  nextQuestion: 'Επόμενη ερώτηση',
  donePass: (name: string) => `Τέλος, σειρά έχει: ${name}`,
  seeRound: 'Αποτελέσματα γύρου',

  // Round / final
  roundResults: (i: number) => `Αποτελέσματα γύρου ${i}`,
  roundCaption: (i: number, cat: string) => `Γύρος ${i}: ${cat}`,
  colQuestion: 'Ερώτηση',
  colRound: 'Γύρος',
  roundTotal: 'Σύνολο γύρου',
  matchTotal: 'Σύνολο αγώνα',
  srCorrect: 'Σωστό,',
  srWrong: 'Λάθος,',
  nextRound: 'Επόμενος γύρος',
  seeFinal: 'Τελικό αποτέλεσμα',
  youWin: 'Νίκησες!',
  wins: (name: string) => `${name} κερδίζει!`,
  draw: 'Ισοπαλία',
  pointsByRound: 'Πόντοι ανά γύρο',
  playAgain: 'Παίξε ξανά',
  home: 'Αρχική',

  // Daily quiz
  dailyTitle: 'Ερωτήσεις της ημέρας',
  dailyIntro: '5 ερωτήσεις από 5 διαφορετικές κατηγορίες. Ίδιες για όλους σήμερα.',
  dailyDate: (d: Date) => new Intl.DateTimeFormat('el', { weekday: 'long', day: 'numeric', month: 'long' }).format(d),
  dailyStart: 'Ξεκίνα',
  dailyContinue: 'Συνέχισε',
  dailyProgress: (done: number, n: number) => `Έχεις απαντήσει ${done} από ${n}.`,
  dailyAnnounce: (title: string, answer: string) => `${title}. Η σωστή απάντηση είναι: ${answer}.`,
  dailySeeResult: 'Το αποτέλεσμά σου',
  dailyScore: (right: number, n: number) => `${right} από ${n} σωστές`,
  dailyVerdicts: ['Δύσκολη μέρα. Αύριο πάλι!', 'Κάτι είναι κι αυτό.', 'Όχι άσχημα.', 'Καλή δουλειά!', 'Πολύ καλά!', 'Άψογα! Όλες σωστές.'],
  dailyMark: (i: number, ok: boolean) => `Ερώτηση ${i}: ${ok ? 'σωστή' : 'λάθος'}`,
  dailyMarks: 'Οι απαντήσεις σου',
  dailyPlayedDays: 'Μέρες που έπαιξες',
  dailyAverage: 'Μέσος όρος',
  dailyAverageValue: (avg: number, n: number) => `${oneDecimal.format(avg)} από ${n}`,
  dailyStreak: 'Σερί ημερών',
  dailyBestStreak: 'Καλύτερο σερί',
  dailyDist: 'Σωστές απαντήσεις ανά μέρα',
  dailyDistRow: (right: number) => (right === 1 ? '1 σωστή' : `${right} σωστές`),
  dailyDays: (n: number) => (n === 1 ? '1 μέρα' : `${num(n)} μέρες`),
  dailyShareTitle: 'Στείλε το σε έναν φίλο',
  dailyShareNote: 'Το μήνυμα δείχνει μόνο πόσες βρήκες, όχι τις ερωτήσεις ή τις απαντήσεις.',
  dailyShareText: (no: number, marks: boolean[], url: string) =>
    `Quizit · Ερωτήσεις της ημέρας #${no}\n${marks.map((m) => (m ? '🟩' : '🟥')).join('')} ${marks.filter(Boolean).length}/${marks.length}\nΠαίξε κι εσύ: ${url}`,
  dailyCopy: 'Αντιγραφή μηνύματος',
  dailyCopied: 'Αντιγράφηκε! Επικόλλησέ το σε ένα μήνυμα.',
  dailyCopyFailed: 'Δεν έγινε αντιγραφή. Επίλεξε το κείμενο και αντίγραψέ το.',
  dailyShare: 'Κοινοποίηση',
  dailyTomorrow: 'Νέες ερωτήσεις αύριο.',
  dailyPlay: 'Παίξε τις σημερινές',
  dailyHomeTodo: '5 ερωτήσεις, ίδιες για όλους σήμερα.',
  dailyHomeDone: (right: number, n: number) => `Σήμερα: ${right} από ${n} σωστές.`,

  // Guidelines
  rules: (bots: [string, string, string]) => [
    'Κάθε αγώνας έχει 4 γύρους με 4 ερωτήσεις. Οι παίκτες διαλέγουν κατηγορία εναλλάξ.',
    'Και οι δύο παίκτες απαντούν στις ίδιες 4 ερωτήσεις.',
    'Η σωστή απάντηση δίνει 10 πόντους και έως 10 ακόμα για την ταχύτητα. Χωρίς όριο χρόνου, η σωστή απάντηση δίνει 15. Λάθος ή εκπρόθεσμη απάντηση δίνει 0.',
    `Παίξε με τον υπολογιστή (${bots[0]}: εύκολο, ${bots[1]}: μέτριο, ${bots[2]}: δύσκολο) ή δώσε το κινητό σε έναν φίλο.`,
    'Δεν θα ξαναδείς μια ερώτηση πριν δεις όλες τις ερωτήσεις της κατηγορίας της.',
    'Με πληκτρολόγιο, πάτα τα πλήκτρα 1 έως 4 για να απαντήσεις.',
  ],
  backToGame: 'Πίσω στο παιχνίδι',

  // Boot
  loading: 'Φόρτωση ερωτήσεων…',
  loadError: 'Δεν φόρτωσαν οι ερωτήσεις',
  loadErrorNote: 'Έλεγξε τη σύνδεσή σου και δοκίμασε ξανά.',
  tryAgain: 'Δοκίμασε ξανά',
}
