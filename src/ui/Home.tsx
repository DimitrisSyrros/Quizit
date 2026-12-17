import { useState } from 'react'
import { BOTS, DAILY_COUNT, MIN_CATEGORIES, NAME_MAX, type History, type Level, type QuestionBank, type TimerSetting } from '../game'
import type { Settings, Stats } from '../storage'
import { t } from '../strings'
import { Heading, Rays } from './common'

interface Props {
  bank: QuestionBank
  settings: Settings
  names: [string, string]
  stats: Stats
  history: History
  /** Right answers in today's finished daily quiz, or null if not finished. */
  dailyRight: number | null
  onSettings: (s: Settings) => void
  onNames: (n: [string, string]) => void
  /** Persist names (on blur); typing only updates state. */
  onNamesCommit: () => void
  onStart: () => void
  onResetHistory: () => void
}

const LEVELS: Level[] = ['easy', 'medium', 'hard']
const TIMERS: TimerSetting[] = [18, 36, 0]

export function Home({
  bank,
  settings,
  names,
  stats,
  history,
  dailyRight,
  onSettings,
  onNames,
  onNamesCommit,
  onStart,
  onResetHistory,
}: Props) {
  const [confirming, setConfirming] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const [poolMsg, setPoolMsg] = useState('')
  const enabled = bank.categories.filter((c) => !settings.off.includes(c.id)).length
  // Closed by default; opens on its own when some categories are off, so the choice is visible
  const [poolOpen, setPoolOpen] = useState(enabled < bank.categories.length)
  const toggleCategory = (id: string, on: boolean) => {
    if (!on && enabled <= MIN_CATEGORIES) {
      setPoolMsg(t.poolMin(MIN_CATEGORIES))
      return
    }
    setPoolMsg('')
    onSettings({ ...settings, off: on ? settings.off.filter((x) => x !== id) : [...settings.off, id] })
  }
  const total = bank.questions.length
  const played = Object.values(history).reduce((n, l) => n + l.length, 0)

  return (
    <main className="screen home">
      <header className="hero">
        <Heading>
          <Rays />
          <span className="wordmark" translate="no">
            Quizit<span className="dot" aria-hidden="true">.</span>
          </span>
        </Heading>
        <p className="lede">{t.tagline}</p>
      </header>

      <section className="card daily-card" aria-labelledby="daily-h">
        <h2 id="daily-h">{t.dailyTitle}</h2>
        <p data-testid="daily-home">{dailyRight === null ? t.dailyHomeTodo : t.dailyHomeDone(dailyRight, DAILY_COUNT)}</p>
        <a className="btn wide" href="#daily">
          {dailyRight === null ? t.dailyPlay : t.dailySeeResult}
        </a>
      </section>

      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          onStart()
        }}
      >
        <fieldset>
          {/* the two options say it all; the legend still names the group for screen readers */}
          <legend className="sr-only">{t.playAgainst}</legend>
          <div className="choices seg">
            {(['bot', 'pass'] as const).map((m) => (
              <label className="choice" key={m}>
                <input
                  type="radio"
                  name="mode"
                  value={m}
                  checked={settings.mode === m}
                  onChange={() => onSettings({ ...settings, mode: m })}
                />
                <span>{m === 'bot' ? t.modeBot : t.modePass}</span>
              </label>
            ))}
          </div>
          {settings.mode === 'pass' && <p className="hint">{t.modePassHint}</p>}
        </fieldset>

        {settings.mode === 'bot' && (
          <fieldset>
            <legend>{t.opponent}</legend>
            <div className="choices bots">
              {LEVELS.map((l, i) => (
                <label className={`choice bot-card l-${l}`} key={l}>
                  <input
                    type="radio"
                    name="level"
                    value={l}
                    checked={settings.level === l}
                    onChange={() => onSettings({ ...settings, level: l })}
                  />
                  <Rays />
                  <span className="av" aria-hidden="true">
                    {BOTS[l].name.charAt(0)}
                  </span>
                  <b>{BOTS[l].name}</b> <small>{t.levels[l]}</small>
                  <span className="stars" aria-hidden="true">
                    {'✦'.repeat(i + 1)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend>{t.timePerQuestion}</legend>
          <div className="choices seg three">
            {TIMERS.map((tm) => (
              <label className="choice" key={tm}>
                <input
                  type="radio"
                  name="timer"
                  value={tm}
                  checked={settings.timer === tm}
                  onChange={() => onSettings({ ...settings, timer: tm })}
                />
                <b>{tm === 18 ? t.timer18 : tm === 36 ? t.timer36 : t.timerNone}</b>
              </label>
            ))}
          </div>
        </fieldset>

        <details className="pool-box" open={poolOpen} onToggle={(e) => setPoolOpen(e.currentTarget.open)}>
          <summary>
            <span>{t.pool}</span>
            <span className="tally">{t.poolCount(enabled, bank.categories.length)}</span>
          </summary>
          <fieldset aria-describedby="pool-hint">
            <legend className="sr-only">{t.pool}</legend>
            <p id="pool-hint" className="hint">
              {t.poolHint(enabled, bank.categories.length, MIN_CATEGORIES)}
            </p>
            <div className="choices pool">
              {bank.categories.map((c) => (
                <label className="choice check" key={c.id}>
                  <input
                    type="checkbox"
                    name="category"
                    value={c.id}
                    checked={!settings.off.includes(c.id)}
                    onChange={(e) => toggleCategory(c.id, e.target.checked)}
                  />
                  <span className="tick" aria-hidden="true" />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
            {enabled < bank.categories.length && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setPoolMsg('')
                  onSettings({ ...settings, off: [] })
                }}
              >
                {t.poolAll}
              </button>
            )}
            <p role="status" className="note warn">
              {poolMsg}
            </p>
          </fieldset>
        </details>

        <fieldset>
          <legend className="sr-only">{t.names}</legend>
          <label className="field">
            <span>{settings.mode === 'bot' ? t.yourName : t.player1}</span>
            <input
              type="text"
              name="name1"
              autoComplete="off"
              spellCheck={false}
              maxLength={NAME_MAX}
              placeholder={t.player1}
              value={names[0]}
              onChange={(e) => onNames([e.target.value, names[1]])}
              onBlur={onNamesCommit}
            />
          </label>
          {settings.mode === 'pass' && (
            <label className="field">
              <span>{t.player2}</span>
              <input
                type="text"
                name="name2"
                autoComplete="off"
                spellCheck={false}
                maxLength={NAME_MAX}
                placeholder={t.player2}
                value={names[1]}
                onChange={(e) => onNames([names[0], e.target.value])}
                onBlur={onNamesCommit}
              />
            </label>
          )}
        </fieldset>

        <button type="submit" className="btn primary big wide">
          {t.start}
        </button>
      </form>

      <section className="paper record" aria-labelledby="stats-h">
        <h2 id="stats-h">{t.record}</h2>
        <p data-testid="stats">{t.stats(stats)}</p>
        <p data-testid="played">{t.played(played, total)}</p>
        {!confirming ? (
          <button
            type="button"
            className="textbtn"
            onClick={() => {
              setConfirming(true)
              setResetDone(false)
            }}
          >
            {t.reset}
          </button>
        ) : (
          <div className="confirm" role="group" aria-labelledby="confirm-text">
            <p id="confirm-text">{t.resetConfirm(total)}</p>
            <div className="row">
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  onResetHistory()
                  setConfirming(false)
                  setResetDone(true)
                }}
              >
                {t.resetYes}
              </button>
              <button type="button" className="btn" onClick={() => setConfirming(false)}>
                {t.cancel}
              </button>
            </div>
          </div>
        )}
        <p role="status" className="note">
          {resetDone ? t.resetDone : ''}
        </p>
      </section>

      <p>
        <a href="#guidelines">{t.howToPlay}</a>
      </p>
    </main>
  )
}
