import { lazy, Suspense, useState } from 'react'
import {
  Button,
  CallToAction,
  CellBar,
  Counter,
  CounterGroup,
  DataTable,
  Footer,
  Grid,
  GridItem,
  Heartbeat,
  Link,
  Measure,
  Page,
  Panel,
  Section,
  SiteHeader,
  SkipLink,
  Title,
} from '../../../packages/core/dist/react/index.js'
import PilesFallback from '../fallbacks/PilesFallback'
import WordFallback from '../fallbacks/WordFallback'
import { useScene3D } from '../scene3d'
import { siteLinks } from '../site'
import ThreeBoundary from '../ThreeBoundary'
import { MOST, PER_DISC, useRooms } from './rooms'

const BandsScene = lazy(() => import('../three/BandsScene'))

/** The loud theme in 3D: a word cut from the five bands, and live numbers as piles of discs. */
export default function Bands() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const [wordSlot, setWordSlot] = useState<HTMLDivElement | null>(null)
  const [pilesSlot, setPilesSlot] = useState<HTMLDivElement | null>(null)
  const { enabled, reduced, ready, onReady, onFail } = useScene3D()
  const { rooms, at, reports, paused, setPaused } = useRooms(reduced)

  return (
    <div ref={setRoot} data-rt-ground="aurora">
      <SkipLink targetId="main" />
      <SiteHeader wordmark="riso-tape" wordmarkHref="/bands/" items={siteLinks('../', 'Bands in 3D')} phoneLinks="inline" wordmarkFrame="shadow" sticky ground="aurora" />

      <Page as="main" id="main">
        <Section gap={false}>
          <Grid className="hero">
            <GridItem span={{ md: 12, lg: 6, xl: 5 }}>
              <Title size="name">Turn it up</Title>
              <Measure>
                <p className="lead">Bands in 3D: a word cut from five bands of card, and live numbers you can stack.</p>
                <p>
                  On a desktop the word leans towards your pointer, and a disc drops each time a room fills up. Phones, and
                  people who ask for less motion, get the same page with flat drawings.
                </p>
              </Measure>
              <div className="actions">
                <CallToAction asChild sticker="Free">
                  <a href="/docs/">Get started</a>
                </CallToAction>
                <Link href="/docs/3d/">How it is made</Link>
              </div>
            </GridItem>
            <GridItem span={{ md: 12, lg: 6, xl: 7 }}>
              <div className="slot slot-word" ref={setWordSlot} data-ready={ready('word')} aria-hidden="true">
                <WordFallback />
              </div>
            </GridItem>
          </Grid>
        </Section>

        <Section aria-labelledby="rooms-h">
          <Title as="h2" size="heading" id="rooms-h">
            Discs that follow data
          </Title>
          <Panel>
            <Grid className="rooms">
              <GridItem span={{ md: 12, lg: 7, xl: 8 }}>
                <div aria-hidden="true">
                  <div className="slot slot-piles" ref={setPilesSlot} data-ready={ready('piles')}>
                    <PilesFallback rooms={rooms} />
                  </div>
                  <div className="names">
                    {rooms.map((room) => (
                      <span key={room.name}>{room.name}</span>
                    ))}
                  </div>
                </div>
              </GridItem>
              <GridItem span={{ md: 12, lg: 5, xl: 4 }}>
                <div className="listeners">
                  <Heartbeat status={paused ? 'paused' : 'live'} lastReportAt={at} reportKey={reports} />
                  <CounterGroup>
                    <Counter variant="readout" label="Listening now" value={rooms.reduce((sum, room) => sum + room.listeners, 0)} widthCh={5} />
                  </CounterGroup>
                  <DataTable
                    caption={`Listeners by room, ${PER_DISC} to a disc`}
                    rows={rooms}
                    getRowId={(room) => room.name}
                    stack={false}
                    columns={[
                      { id: 'room', header: 'Room', cell: (room) => room.name },
                      {
                        id: 'listeners',
                        header: 'Listeners',
                        numeric: true,
                        cell: (room) => (
                          <CellBar value={room.listeners} max={MOST * PER_DISC}>
                            {room.listeners}
                          </CellBar>
                        ),
                      },
                    ]}
                  />
                  <div>
                    <Button onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</Button>
                  </div>
                </div>
              </GridItem>
            </Grid>
          </Panel>
        </Section>
      </Page>

      <Footer wordmark="riso-tape" links={siteLinks('../')} note="Every number on this page is made up." />

      {enabled && root && wordSlot && pilesSlot && (
        <ThreeBoundary onFail={onFail}>
          <Suspense fallback={null}>
            <BandsScene
              eventSource={root}
              wordSlot={wordSlot}
              pilesSlot={pilesSlot}
              rooms={rooms}
              shown={ready('word') || ready('piles')}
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
