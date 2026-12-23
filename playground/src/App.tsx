import { lazy, Suspense, useState } from 'react'
import { Cassette, Footer, Grid, GridItem, Measure, Page, Section, SiteHeader, SkipLink, Title, ToolCard } from '../../packages/core/dist/react/index.js'
import { useMedia } from './capability'
import { useScene3D } from './scene3d'
import { useSim } from './sim'
import ThreeBoundary from './ThreeBoundary'
import DnsPanel from './DnsPanel'
import { LABEL, siteLinks } from './site'

// The whole 3D module (three, R3F, drei) lives behind this import.
const Scene3D = lazy(() => import('./three/Scene'))

const CODE = 'https://github.com/DataCrusade1999/riso-tape/tree/main/playground/src'

const MORE = [
  { title: 'Bands in 3D', description: 'The loud theme: a word cut from five bands of card, and live numbers as piles of discs.', href: './bands/' },
  { title: 'Gazette in 3D', description: 'The same parts in the Gazette theme: the seats of a made-up house, and its regions as towers.', href: './gazette/' },
  { title: 'How it is made', description: 'RisoMaterial prints any shape, and one check decides who gets 3D. The guide has both.', href: '/docs/3d/' },
  { title: 'The code', description: 'This page, its cassette and its reels, as an app of your own would write them.', href: CODE },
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
      <SiteHeader wordmark="riso-tape" wordmarkHref="/" items={siteLinks('./', '3D showcase')} phoneLinks="inline" wordmarkFrame="shadow" sticky />

      <Page as="main" id="main">
        <Section gap={false}>
          <Grid className="hero">
            <GridItem span={{ md: 12, lg: 6, xl: 5 }}>
              <div className="slot slot-hero" ref={setHeroSlot} data-ready={ready('hero')} aria-hidden="true">
                <Cassette name={LABEL.name} className="fallback" />
              </div>
            </GridItem>
            <GridItem span={{ md: 12, lg: 6, xl: 7 }}>
              <Title>Print it in 3D</Title>
              <Measure>
                <p className="role">What riso-tape can do with three.js.</p>
                <p>
                  On a desktop, the cassette is a 3D model that leans towards your pointer, and the reels below turn as fast as
                  the numbers come in. Phones, and people who ask for less motion, get the same page with flat drawings and
                  never load the 3D code.
                </p>
              </Measure>
            </GridItem>
          </Grid>
        </Section>

        <Section aria-labelledby="dns-h">
          <Title as="h2" size="heading" id="dns-h">Reels that follow data</Title>
          <DnsPanel state={sim.state} cfg={sim.cfg} onPausedChange={sim.setPaused} reelsSlotRef={setReelsSlot} reelsReady={ready('reels')} />
        </Section>

        <Section aria-labelledby="more-h">
          <Title as="h2" size="heading" id="more-h">More of it</Title>
          <Grid as="ul">
            {MORE.map((card) => (
              <GridItem as="li" key={card.title} span={{ md: 6, xl: 4 }}>
                <ToolCard {...card} />
              </GridItem>
            ))}
          </Grid>
        </Section>
      </Page>

      <Footer wordmark="riso-tape" links={siteLinks('./')} note="Every number on this page is made up." />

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
