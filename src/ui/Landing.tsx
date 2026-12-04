import poster1086 from '../assets/landing-1086.webp'
import poster540 from '../assets/landing-540.webp'
import poster720 from '../assets/landing-720.webp'
import { t } from '../strings'
import { Heading } from './common'

/**
 * Keep srcset/sizes in step with the preload link in vite.config.ts.
 * The poster frame is 75vh wide in landscape, and up to 120vw in portrait.
 */
const SRCSET = `${poster540} 540w, ${poster720} 720w, ${poster1086} 1086w`
const SIZES = '(min-aspect-ratio: 3/4) 75vh, 120vw'

/** The landing screen with its `.app` wrapper (rendered before and after the questions load). */
export function LandingView() {
  return (
    <div className="app" data-screen="landing">
      <Landing />
    </div>
  )
}

export function Landing() {
  return (
    <main className="landing">
      <div className="poster-frame">
        <img
          className="poster"
          src={poster720}
          srcSet={SRCSET}
          sizes={SIZES}
          width={1086}
          height={1448}
          alt={t.landingAlt}
          fetchPriority="high"
        />
        {/* sits in the space under the poster's Q */}
        <Heading>
          <span className="wordmark" translate="no">
            Quizit<span className="dot" aria-hidden="true">.</span>
          </span>
        </Heading>
      </div>
      <div className="landing-actions">
        <p className="tagline">{t.tagline}</p>
        <a className="btn primary big wide" href="#play">
          {t.landingCta}
        </a>
        <a href="#guidelines">{t.howToPlay}</a>
      </div>
    </main>
  )
}
