import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { loadBank } from './data/loadBank'
import { t } from './strings'
import { Heading } from './ui/common'
import { LandingView } from './ui/Landing'
import './styles.css'

const root = createRoot(document.getElementById('root')!)

const onLanding = () => location.hash === '' || location.hash === '#'
const loading = (
  <main className="app screen" data-screen="loading">
    <p className="loading" role="status">
      {t.loading}
    </p>
  </main>
)

function boot() {
  let ready = false
  let started = false
  const start = () => {
    if (started) return
    started = true
    // Only show a loading line if the questions take a while (precached loads are instant: no flash).
    const slow = setTimeout(() => {
      if (!onLanding()) root.render(loading)
    }, 300)
    loadBank()
      .finally(() => {
        ready = true
        clearTimeout(slow)
        window.removeEventListener('hashchange', onHash)
      })
      .then(
        (bank) =>
          root.render(
            <StrictMode>
              <App bank={bank} />
            </StrictMode>,
          ),
        () =>
          root.render(
            <main className="app screen" data-screen="error">
              <Heading>{t.loadError}</Heading>
              <p>{t.loadErrorNote}</p>
              <button type="button" className="btn primary" onClick={boot}>
                {t.tryAgain}
              </button>
            </main>,
          ),
      )
  }
  // Leaving the landing before the bank arrives: show the loading line and fetch now.
  const onHash = () => {
    if (ready || onLanding()) return
    root.render(loading)
    start()
  }
  window.addEventListener('hashchange', onHash)

  if (onLanding() && document.readyState !== 'complete') {
    // The landing poster needs no questions: paint it at once, and fetch the bank
    // once the page has loaded so it doesn't compete with the poster for bandwidth.
    root.render(<LandingView />)
    window.addEventListener('load', start, { once: true })
  } else {
    start()
  }
}
boot()
