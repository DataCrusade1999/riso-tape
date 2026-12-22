import { lazy, Suspense, useState } from 'react'
import { Cassette, Footer, Grid, GridItem, Measure, Page, Section, SiteHeader, SkipLink, Title, ToolCard } from '../../packages/core/dist/react/index.js'
import { useMedia } from './capability'
import { useScene3D } from './scene3d'
import { useSim } from './sim'
import ThreeBoundary from './ThreeBoundary'
import DnsPanel from './DnsPanel'

// The whole 3D module (three, R3F, drei) lives behind this import.
const Scene3D = lazy(() => import('./three/Scene'))

const TOOLS = [
  { title: 'BGM Looper', description: 'Upload a background-music track and get back a seamless, loudness-normalized loop.', status: 'live' },
  { title: 'News Desk', description: "Headlines and India's economic indicators, with questions you can ask about them.", status: 'locked' },
  { title: 'Money Planner', description: 'Monthly expenses, planned ahead.', status: 'locked' },
  { title: 'DNS', description: 'Private, encrypted DNS for my own devices.', status: 'locked' },
  { title: 'VPN', description: 'Server status and new peer configs.', status: 'locked' },
] as const

const NAV = ['Projects', 'Blog', 'Resume', 'Tools'].map((label) => ({ label, href: '#' }))
const LINKS = [
  { label: 'Resume', href: '#' },
  { label: 'Gazette in 3D', href: './gazette.html' },
]

export default function App() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const [heroSlot, setHeroSlot] = useState<HTMLDivElement | null>(null)
  const [reelsSlot, setReelsSlot] = useState<HTMLDivElement | null>(null)
  const { enabled, reduced, ready, onReady, onFail } = useScene3D()
  const sim = useSim(useMedia('(max-width: 600px)'), reduced)

  return (
    <div ref={setRoot}>
      <SkipLink targetId="main" />
      <SiteHeader wordmark="Ashutosh Pandey" wordmarkHref="#" items={NAV} phoneLinks="stacked" />

      <Page as="main" id="main">
        <Section gap={false}>
          <Grid className="hero">
            <GridItem span={{ md: 12, lg: 6, xl: 5 }}>
              <div className="slot slot-hero" ref={setHeroSlot} data-ready={ready('hero')} aria-hidden="true">
                <Cassette name="Ashutosh Pandey" className="fallback" />
              </div>
            </GridItem>
            <GridItem span={{ md: 12, lg: 6, xl: 7 }}>
              <Title size="name">Ashutosh Pandey</Title>
              <Measure>
                <p className="role">QA engineer, growing into DevOps.</p>
                <p>
                  I build small, finished tools end to end, and the infrastructure they run on: AWS accounts managed with
                  Terraform, and a dev, stage, main pipeline that tests every change before it ships.
                </p>
              </Measure>
            </GridItem>
          </Grid>
        </Section>

        <Section aria-labelledby="tools-h">
          <Title as="h2" size="heading" id="tools-h">Tools</Title>
          <Grid as="ul">
            {TOOLS.map((tool) => (
              <GridItem as="li" key={tool.title} span={{ md: 6, xl: 4 }}>
                <ToolCard href="#" {...tool} />
              </GridItem>
            ))}
          </Grid>
        </Section>

        <Section aria-labelledby="dns-h">
          <Title as="h2" size="heading" id="dns-h">DNS, live</Title>
          <DnsPanel state={sim.state} cfg={sim.cfg} onPausedChange={sim.setPaused} reelsSlotRef={setReelsSlot} reelsReady={ready('reels')} />
        </Section>
      </Page>

      <Footer wordmark="Ashutosh Pandey" links={LINKS} />

      {enabled && root && heroSlot && reelsSlot && (
        <ThreeBoundary onFail={onFail}>
          <Suspense fallback={null}>
            <Scene3D
              eventSource={root}
              heroSlot={heroSlot}
              reelsSlot={reelsSlot}
              shown={ready('hero') || ready('reels')}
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
