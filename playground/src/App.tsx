import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { shouldLoad3D, useMedia } from './capability'
import { useSim } from './sim'
import ThreeBoundary from './ThreeBoundary'
import HeroFallback from './fallbacks/HeroFallback'
import ReelsFallback from './fallbacks/ReelsFallback'

// The whole 3D module (three, R3F, drei) lives behind this import.
const Scene3D = lazy(() => import('./three/Scene'))

const TOOLS = [
  { name: 'BGM Looper', desc: 'Upload a background-music track and get back a seamless, loudness-normalized loop.', state: 'Open' },
  { name: 'News Desk', desc: "Headlines and India's economic indicators, with questions you can ask about them.", state: 'Sign in' },
  { name: 'Money Planner', desc: 'Monthly expenses, planned ahead.', state: 'Sign in' },
  { name: 'DNS', desc: 'Private, encrypted DNS for my own devices.', state: 'Sign in' },
  { name: 'VPN', desc: 'Server status and new peer configs.', state: 'Sign in' },
]

const ENVS = ['dev', 'stage', 'main']

export default function App() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const [heroSlot, setHeroSlot] = useState<HTMLDivElement | null>(null)
  const [reelsSlot, setReelsSlot] = useState<HTMLDivElement | null>(null)
  const [allowed, setAllowed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState({ hero: false, reels: false })
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const narrow = useMedia('(max-width: 767px)')
  const coarse = useMedia('(pointer: coarse)')
  const sim = useSim()

  // Decide after first paint, so the 3D chunk never competes with it.
  useEffect(() => {
    let t = 0
    const raf = requestAnimationFrame(() => {
      t = window.setTimeout(() => setAllowed(shouldLoad3D()), 0)
    })
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t)
    }
  }, [])

  const enabled = allowed && !failed && !narrow && !coarse && root !== null && heroSlot !== null && reelsSlot !== null
  const onReady = useCallback((slot: 'hero' | 'reels') => setReady((r) => ({ ...r, [slot]: true })), [])
  const onFail = useCallback(() => setFailed(true), [])

  return (
    <div className="page" ref={setRoot}>
      <header className="top">
        <a href="#" className="logo">Ashutosh Pandey</a>
        <nav aria-label="Main">
          <a href="#">Projects</a>
          <a href="#">Blog</a>
          <a href="#">Resume</a>
          <a href="#">Tools</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-art" aria-hidden="true">
            <div className="slot slot-hero" ref={setHeroSlot} data-ready={enabled && ready.hero}>
              <HeroFallback />
            </div>
          </div>
          <div className="hero-text">
            <h1>
              <span aria-hidden="true" className="ink-pink">Ashutosh<br />Pandey</span>
              <span className="ink-blue">Ashutosh<br />Pandey</span>
            </h1>
            <p className="role">QA engineer, growing into DevOps.</p>
            <p className="intro">
              I build small, finished tools end to end, and the infrastructure they run on: AWS accounts managed with
              Terraform, and a dev, stage, main pipeline that tests every change before it ships.
            </p>
            <ol className="ship" aria-label="Ship path">
              {ENVS.map((e, i) => (
                <li key={e}>
                  {e}
                  {i < ENVS.length - 1 && (
                    <svg aria-hidden="true" width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="#1d2340" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 6h19M15 1l5 5-5 5" />
                    </svg>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="tools" aria-labelledby="tools-h">
          <h2 id="tools-h">Tools</h2>
          <ol>
            {TOOLS.map((t) => (
              <li key={t.name}>
                <a href="#" className="press track">
                  <span className="track-head">
                    <span className="track-name">{t.name}</span>
                    <span className="leader" aria-hidden="true" />
                    <span className={t.state === 'Open' ? 'chip chip-open' : 'chip chip-sign'}>{t.state}</span>
                  </span>
                  <span className="track-desc">{t.desc}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section className="dns" aria-labelledby="dns-h">
          <h2 id="dns-h">DNS, live</h2>
          <div className="dns-card">
            <div className="slot slot-reels" ref={setReelsSlot} aria-hidden="true" data-ready={enabled && ready.reels}>
              <ReelsFallback />
            </div>
            <div className="dns-side">
              <p className="status" role="status">
                <span className={sim.paused ? 'dot' : 'dot dot-live'} aria-hidden="true" />
                {sim.paused ? 'Paused' : 'Live'}
              </p>
              <dl className="counters">
                <div>
                  <dt>Queries/s</dt>
                  <dd>{sim.snap.qps}</dd>
                </div>
                <div>
                  <dt>Queries today</dt>
                  <dd>{sim.snap.today.toLocaleString('en-IN')}</dd>
                </div>
                <div>
                  <dt>Blocked</dt>
                  <dd>{sim.snap.blocked.toFixed(1)}%</dd>
                </div>
              </dl>
              <button type="button" className="press btn" onClick={sim.toggle}>
                {sim.paused ? 'Resume' : 'Pause'}
              </button>
            </div>
            <p className="caption">Simulated data. The real page reads the VM&rsquo;s report every [N] seconds.</p>
          </div>
        </section>
      </main>

      <footer>
        <span className="foot-name">Ashutosh Pandey</span>
        <nav aria-label="Footer">
          <a href="#">Resume</a>
          <a href="#">GitHub</a>
          <a href="#">Email</a>
        </nav>
      </footer>

      {enabled && root && heroSlot && reelsSlot && (
        <ThreeBoundary onFail={onFail}>
          <Suspense fallback={null}>
            <Scene3D
              eventSource={root}
              heroSlot={heroSlot}
              reelsSlot={reelsSlot}
              sim={sim.shared}
              reduced={reduced}
              onReady={onReady}
              onFail={onFail}
            />
          </Suspense>
        </ThreeBoundary>
      )}
    </div>
  )
}
