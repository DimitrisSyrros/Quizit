# Quizit: build guidelines (v1)

Head-to-head trivia game. React PWA, **no backend**. Version 1 plays on one device: against a simulated opponent (3 difficulties) or pass and play with a friend. Must meet **WCAG 2.2 AA**, load fast, and be tested with **Playwright**.

## Language
- **All text is Greek** (`<html lang="el">`, manifest `lang: 'el'`): UI, questions, category names, bot names (Πιπ, Εστία, Αθηνά), default names (Παίκτης 1/2).
- Every UI string lives in `src/strings.ts` (`t`). Never hard-code copy in components; e2e tests import `t` too.
- Greek grammar: avoid constructions that need the gendered article/case of a player name (use "Σειρά έχει: Νίκος", "Νίκος κερδίζει!"). Greek question mark is `;`. Numbers use Greek separators (1.440, 42,195).
- When translating questions, reword if the Greek gives the answer away (e.g. πεντάγραμμο, βελανίδια).

## Style: B, "Βραδιά τηλεπαιχνιδιού" (game show night), on a blue stage
- **Always dark** (`color-scheme: dark`, ignores OS setting). Palette reference: the "Quizit palette study: blue #0D62C5" design canvas (split-complementary around the stage blue). Layout reference: `design/mockup-audit-3-6-poster.html`.
- Palette: stage blue `#0D62C5` (page), deep `#083F82` and night `#06244A` (panels, answer pills, ring track, "vs" disc), sky `#8CC8FF` (player 1, control borders), paper `#FFF6E3` with ink `#0B2140` (anything selected), green `#3DD68C` / red `#FF5C6C` with ink (right / wrong answers), marigold `#FFC93C` (pill primary buttons, points, rays, category chip, "vs", ring under 5 s), coral `#FF6A4D` (player 2, second category cover). No lime, no glass, no glow.
- Marigold and coral fills always carry ink. Coral is never text on blue. Small marigold text on the stage uses `--gold-text` `#FFE08A` (4.6:1); `#FFC93C` text only on deep/night or at 24 px+.
- Flat print look: dark `.card` panels and `.paper` surfaces over fixed poster ribbons with grain (`body::before`); `.card` goes solid under `prefers-reduced-transparency`.
- One motif: the three sun rays over the poster's Q (`<Rays />`), only on the home wordmark, the selected opponent and the points on reveal.
- Bold typography: system font stack, weight 900, italic headings like the wordmark and tagline; marigold dot on the wordmark.
- Components: segmented toggles (selected = paper) and opponent cards (deep blue; selected = paper + rays) are native radios (input covers the label, opacity 0); categories sit in one collapsed `<details>` row on home; countdown ring (104 px, conic-gradient, paper, marigold under 5 s) beside a category chip, "Ερώτηση 1 από 4" and (pass and play) "Σειρά έχει: …" as separate lines, never "A · B" strings; on touch screens the answers sit at the bottom (thumb zone); answers as dark pills; on reveal the correct one is green and a wrong pick stays red; reveal shows big "+17 πόντοι" (counts up, CSS only) with the score bar right under it; score bar "Άννα 34 vs Εστία 15" split sky | coral with a ✦ over the "vs".
- Motion: tapping an answer shakes it and fills it green `#3DD68C` (✓) or red `#FF5C6C` (✗) with ink text; the clock freezes and the reveal follows after `FEEDBACK_MS` (400 ms: a 250 ms shake and fill, then a short hold; time is measured at the tap; timeouts skip it). Then one moment per reveal (correct answer pops, rays fan out, points count up, 300 ms). The pass-and-play handoff card loops a 16-frame sprite of two friends passing the phone (2.4 s, last frame held; a still mid-handoff frame under reduced motion). Nothing else animates on its own.
- A control's accessible name must match its visible text (WCAG 2.5.3); no hidden punctuation in labels.
- Landing (`/` with no hash): full-screen poster in a 3:4 frame (portrait: at most 120vw wide, a light side crop, bottom fades into the scrim; landscape shows it whole at full height). The wordmark h1 sits in the space under the poster's Q; Greek tagline, "Παίξε τώρα" link to `#play` and "Πώς παίζεται" sit on a dark scrim at the bottom. `node scripts/landing.mjs` paints the English tagline out of `design/landing-source.png`, saves `design/landing-clean.png`, and writes `src/assets/landing-{540,720,1086}.webp`.
- Tokens in `src/styles.css`. Accessibility rules below still apply.

## Stack
- Vite + React 19 + TypeScript (`react-ts` template). One route, with screens driven by game state. Views: landing (no hash), `#play`, `#guidelines`, `#daily`.
- `useReducer`. No UI kit, no state library. Plain CSS with custom properties.
- `vite-plugin-pwa` (generateSW, autoUpdate): precache the shell and questions. The app must work offline.
- Questions are not bundled into JS: the app imports `questions.json?url` (hashed asset, precached; ~162 KB gzip for 2,604 questions) and fetches it via `src/data/loadBank.ts`. `main.tsx` paints the landing poster without the bank and starts the fetch on window `load` (or as soon as the player leaves the landing), so the poster and questions don't compete for bandwidth; other views fetch at once. `src/data/bank.ts` (bundled import) is for unit tests only.
- System font stack (no web fonts), heavy weights for the bold look.
- `localStorage` only for settings, names, stats and question history, always in try/catch. The game must run without it.
- Tests: Vitest (game core), Playwright + `@axe-core/playwright` (e2e).

## Commands
- `npm run dev`: dev server. `npm run build`: typecheck + production build (with service worker).
- `npm test`: Vitest (game core + question schema). `npx playwright test`: e2e on all 4 projects (builds and serves on :4173).
- `npm run lint`: oxlint. `node scripts/icons.mjs`: re-render PWA PNG icons from `public/icon.svg`. `node scripts/landing.mjs`: re-encode the landing poster. `node scripts/handoff.mjs`: rebuild the handoff sprite strip.
- E2E hooks: `?seed=N` makes matches deterministic; `.app[data-screen]` names the current screen; question `h1[data-qid]` holds the question id.

## Build order
1. `src/game/`: pure TS reducer, scoring, mulberry32 seeded PRNG, bot, no-repeat question draw. Vitest tests green first.
2. `src/data/questions.json`: 11 categories × 233–242 questions (incl. Pop music, Classical music, TV: American + Greek shows, and Cinema), schema-checked in a unit test. Retired ids (`mus-*`, `tvs-006`, and every former difficulty-1 id: the easy ones kept were re-added under new ids such as `gen-260`) are never reused.
3. Screens: home, pick, handoff, question, reveal, round, final. Focus moves to each screen's h1.
4. Bot "has answered" line, handoff card, hidden mid-round scores.
5. Brand styling (see Style) + dark theme.
6. PWA manifest, icons, offline shell.
7. Playwright suite (below) on Pixel 7, iPhone 14 (WebKit), desktop Chromium, plus a dark-scheme project.
8. Budget pass: Lighthouse + bundle size.

## Match rules
- Category pool: home settings list every category as a checkbox; unchecked ones are stored as `settings.off` (new categories start on) and never offered. At least 8 (`MIN_CATEGORIES` = rounds × 2) must stay on; unchecking below that is refused with a message. `START {categories}`; fewer than 8 valid ids falls back to all.
- 4 rounds × 4 questions. Each round offers 2 categories from the pool not yet played in the match. The picker alternates (P1 in rounds 1 and 3, P2 in rounds 2 and 4).
- Both players get the same 4 questions. Answer order is shuffled once per match from the seed.
- Clock: 18 s default. Players can choose 36 s or no limit before the match (WCAG 2.2.1).
- Score: correct = `10 + round(10 × (1 − ms/limit))` (max 20). Wrong or timeout = 0. Untimed: correct = 15 flat.
- Highest total after 16 questions wins. Equal totals are a draw.
- Question: `{ id, category, prompt, answers[4], difficulty: 1|2|3 }`, correct answer stored first, shuffled at runtime. Prompts ≤ ~90 chars. Fact-check every one. IDs are stable and never reused.
- Easy questions (1) are allowed but must still feel like trivia: nothing a child knows ("How many minutes in an hour?", "How many players on a football team?"). About 400 easy, 1,960 medium (2), 240 hard (3).

## No repeats until all are seen (shuffle bag)
- Each category keeps a bag of the question IDs this device hasn't shown yet. `PICK` draws 4 at random (seeded PRNG) from the bag and marks them seen. Pass-and-play partners get the same 4.
- If fewer than 4 are left: take all of them, refill the bag with the rest of the category minus those just drawn, and draw the remainder at random. Never a repeat within a round, and never a repeat before the whole category has been shown.
- Randomness is unchanged: which questions and in what order are random. Only the pool shrinks.
- History `{ [categoryId]: seenIds[] }` is stored per device in localStorage (try/catch, session-only fallback), shared by both players and by bot matches. Save it at each `PICK`.
- Pure core: `START` takes `history`, and the state carries the updated history. The reducer never touches storage.
- New IDs start unseen. Unknown IDs are dropped when the history loads.
- UI: pick options show "195 of 200 new". Home shows "23 of 2604 questions played" and a "Reset question history" button with an in-page confirm (no `confirm()`).

## Daily quiz (`#daily`)
- 5 questions from 5 different categories, the same for everyone on a local calendar day, with no server: `src/game/daily.ts` walks a fixed seeded cycle of categories and a fixed seeded order of each category's ids (sorted by id first), 5 slots a day from day 0 = 1 January 2026. No repeats until a category has been fully shown (about 512 days for a 233-question category). Ignores category settings and match history.
- Uses the player's timer setting, the same tap feedback, keys 1–4 and the shared reveal answers. Progress saves after each answer (`quizit:daily`), so a reload resumes; once finished, `#daily` shows the result until tomorrow.
- Result: "3 από 5 σωστές" with 5 ✓/✗ squares, a verdict, stats (days played, average, streak, best streak, a 0–5 spread of right answers per day).
- Share: copy (and `navigator.share` where available) a message with only the score: "Quizit · Ερωτήσεις της ημέρας #351", 🟩🟥 squares, "3/5" and a `#daily` link. Never the questions or answers.
- Home has a card linking to it ("Παίξε τις σημερινές" / today's score).

## Simulated opponent
| Level | Name | Base accuracy | Thinking time (18 s clock) |
|---|---|---|---|
| Easy | Pip | 45% | 7–15 s |
| Medium | Hestia | 65% | 4.5–11 s |
| Hard | Athena | 85% | 2.5–7 s |
- Difficulty shift: +10 points (d1), 0 (d2), −12 (d3). Clamp to 5–98%.
- Wrong answer: uniform among the 3 distractors.
- Thinking time scales with the clock (×2 on 36 s), capped at limit − 0.4 s.
- All draws come from the seeded PRNG held in state, so the same seed and the same answers replay the same match.
- While the player thinks, show "<name> is thinking…", then "<name> has answered" at the bot's real time. The UI computes this by running the same seeded draw the reducer will make. The bot's choice is revealed only after the player answers.
- Rounds 2 and 4: the bot picks one of the 2 offered categories at random. The pick screen shows its choice and a "Play …" button.

## Pass and play
- Flow: picker chooses → handoff card → picker answers 4 → handoff card → other player answers the same 4 → round table.
- Handoff card: full screen, "Pass the phone to Nikos", button "I'm Nikos, start". Nothing from the previous turn is visible.
- Scores are hidden until both players have played the round. Each player sees the correct answer only on their own reveal.
- Round table: both players side by side per question (✓/✗ + points), then totals.
- Names are entered on home, max 16 chars. Blank names fall back to "Player 1" and "Player 2".

## Game core
Screens: `home → pick → handoff* → question ⇄ reveal → round → (pick … ) → final` (*pass and play only).
Actions: `START {mode, level, timer, names, seed, history, categories}`, `PICK {category}`, `READY`, `ANSWER {choice|null, ms}`, `NEXT`, `NEXT_ROUND`, `HOME`. An action that doesn't fit the current screen returns the state unchanged. State is plain JSON with no React imports in `src/game/`.
The timer lives in the question component: `performance.now()`, ticks every 100 ms, dispatches `ANSWER null` at the limit. A test-only `?seed=` URL parameter makes runs deterministic.

## Accessibility (WCAG 2.2 AA)
- 1.1.1: decorative icons `aria-hidden`; meaning is always in text.
- 1.3.1: fieldsets + legends for settings, captioned round table, one h1 per screen.
- 1.4.1: ✓/✗ + "Correct answer" / "Your answer", never colour alone.
- 1.4.3 / 1.4.11: text ≥ 4.5:1 in both themes. Controls and focus ring with ≥ 3:1 contrast.
- 1.4.10: single column from 320 px, no sideways scroll. Tables scroll in their own wrapper.
- 2.1.1: native controls only. Keys 1–4 answer.
- 2.2.1: 18 s / 36 s / no limit.
- 2.3.3: transitions off under `prefers-reduced-motion`.
- 2.4.3: focus moves to each new screen's heading (`tabIndex=-1`).
- 2.4.7: 3 px focus outline with offset, never removed.
- 2.5.8: targets ≥ 44×44 px. Answers 60 px tall.
- 3.1.1/3.1.2: `lang="en"`. A Greek pack uses `lang="el"`.
- 4.1.3: polite live region: "Correct. The answer is Crete. 16 points", "5 seconds left".
- Before release: full match with VoiceOver (iOS), TalkBack (Android) and keyboard only.

## Performance budget
- JS ≤ 100 KB gzip.
- LCP ≤ 1.5 s on Lighthouse mobile. CLS < 0.05. Lighthouse perf ≥ 95, a11y = 100.
- Images: only the landing poster and the handoff sprite (`src/assets/handoff.webp`, 172 KB, built by `node scripts/handoff.mjs` from `design/handoff-source.png`). Poster: WebP, srcset 540/720/1086, sizes 75vh landscape / 120vw portrait, preloaded with `fetchpriority=high`, precached). Icons stay inline SVG. No network during a match. Only the timer re-renders every 100 ms.
- If JS gets tight: Preact + `preact/compat`.

## Playwright suite
- `bot-match.spec.ts`: full match vs Easy, Medium and Hard. 16 questions, the bot picks rounds 2 and 4, and the final title matches the scores.
- `pass-and-play.spec.ts`: full 32-question match. Handoffs alternate, the picker answers first, no scores mid-round, correct winner.
- `keyboard.spec.ts`: keyboard-only match. 1–4 answer, focus lands on each heading, focus ring visible.
- `timer.spec.ts` (`page.clock`): 5 s warning announced, timeout at 18 s, 36 s works, untimed waits 2 min and scores +15.
- `a11y.spec.ts`: axe has no violations on every screen in light and dark. One h1 per screen, targets ≥ 44 px.
- `layout.spec.ts`: no horizontal scroll at 320 px on any screen. Reduced motion means 0 s transitions.
- `pwa.spec.ts`: manifest valid, service worker registers, a full match plays offline after the first load.
- `no-repeat.spec.ts`: across several matches and a reload, no question repeats (233–242 per category). Pass-and-play partners get the same 4. Reset makes every question new again.
- `categories.spec.ts`: removed categories never come up, the pool can't drop below 8, the choice survives a reload, "select all" restores it.
- `daily.spec.ts` (`page.clock`): the day's 5 ids match `dailyQuiz`, 5 categories, the share text holds no question or answer text and copies, a reload resumes and then locks, the next day brings new questions and the streak.
- `persist.spec.ts`: names, settings and stats survive a reload. The game runs when storage throws.
- `game.test.ts` (Vitest): bot accuracy within 2 points over 20,000 draws per level, scoring formula, deterministic replay, out-of-turn actions ignored, question schema (at least 100 per category), no repeat within a category's first full cycle over 200 matches (the round that crosses the seam may mix in the next cycle). No-repeat draw: a 10-question fixture covers the refill seam, each cycle covers every question once before any repeats, and over 10,000 seeds each question is drawn first within ±10% of an even share.

## Done means
- `npm test` and `npx playwright test` pass on all projects with no retries.
- Lighthouse mobile perf ≥ 95, a11y = 100, installable PWA.
- A full match works offline, by keyboard only and with a screen reader.
- Every question is fact-checked with exactly one right answer. New questions avoid facts likely to change, or anchor them to a year.
- No question repeats on a device until its whole category has been shown.

After v1: English language pack, question editor, online play via Firebase or Supabase using the same actions.
