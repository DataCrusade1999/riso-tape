import { lazy, Suspense, useState } from 'react'
import {
  DataTable,
  Footer,
  Grid,
  GridItem, Legend,
  Measure,
  Page,
  Panel,
  Section,
  SiteHeader,
  SkipLink,
  SmallMultiples,
  Swatch,
  Title,
  UnitGrid,
} from '../../../packages/core/dist/react/index.js'
import { useScene3D } from '../scene3d'
import ThreeBoundary from '../ThreeBoundary'
import { siteLinks } from '../site'
import { HOUSE, MAJORITY, REGIONS, SEATS, type Group } from './data'

const GazetteScene = lazy(() => import('../three/GazetteScene'))

const Name = ({ group }: { group: Group }) => (
  <span className="group-name">
    <Swatch slot={group.slot} screen={group.screen} />
    {group.label}
  </span>
)

/** Two results, flat on the server's page and on phones, and in 3D on a desktop that can draw it. */
export default function Gazette() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const [houseSlot, setHouseSlot] = useState<HTMLDivElement | null>(null)
  const [towersSlot, setTowersSlot] = useState<HTMLDivElement | null>(null)
  const { enabled, reduced, ready, onReady, onFail } = useScene3D()

  return (
    <div ref={setRoot}>
      <SkipLink targetId="main" />
      <SiteHeader wordmark="riso-tape" wordmarkHref="/gazette/" items={siteLinks('../', 'Gazette in 3D')} phoneLinks="inline" wordmarkFrame="shadow" sticky />
      <Page as="main" id="main">
        <Section gap={false}>
          <Title>The house in 3D</Title>
          <Measure>
            <p>Two results drawn twice: flat for everyone, and in 3D where a desktop can draw it. Every name and number is made up.</p>
          </Measure>
        </Section>

        <Section>
          <Panel>
            <Grid>
              <GridItem span={{ md: 12, lg: 7, xl: 8 }}>
                <div className="slot slot-house" ref={setHouseSlot} data-ready={ready('house')}>
                  <div className="fallback">
                    <UnitGrid title="The house" unit="seats" groups={HOUSE} marker={{ value: MAJORITY, label: 'Majority' }} note="A ring is an ally." />
                  </div>
                </div>
              </GridItem>
              <GridItem span={{ md: 12, lg: 5, xl: 4 }}>
                <DataTable
                  caption={`${SEATS} seats, ${MAJORITY} for a majority`}
                  rows={HOUSE}
                  getRowId={(g) => g.label}
                  stack={false}
                  columns={[
                    { id: 'group', header: 'Group', cell: (g) => <Name group={g} /> },
                    { id: 'seats', header: 'Seats', numeric: true, cell: (g) => g.value },
                  ]}
                />
              </GridItem>
            </Grid>
          </Panel>
        </Section>

        <Section>
          <Panel>
            <Grid>
              <GridItem span={{ md: 12, lg: 7, xl: 8 }}>
                <div className="slot slot-towers" ref={setTowersSlot} data-ready={ready('towers')}>
                  <div className="fallback">
                    <SmallMultiples title="The five largest regions" unit="seats" groupLabel="Region" rows={REGIONS.map((r) => ({ ...r, detail: `${r.seats} seats` }))} />
                  </div>
                </div>
              </GridItem>
              <GridItem span={{ md: 12, lg: 5, xl: 4 }}>
                <DataTable
                  caption="The five largest regions, in the order they are drawn"
                  rows={REGIONS}
                  getRowId={(r) => r.label}
                  stack={false}
                  columns={[
                    { id: 'region', header: 'Region', cell: (r) => r.label },
                    { id: 'seats', header: 'Seats', numeric: true, cell: (r) => r.seats },
                    {
                      id: 'groups',
                      header: 'By group',
                      cell: (r) => <Legend aria-label={`${r.label} by group`} items={r.segments.map((g) => ({ ...g, label: `${g.label} ${g.value}` }))} />,
                    },
                  ]}
                />
              </GridItem>
            </Grid>
          </Panel>
        </Section>
      </Page>
      <Footer wordmark="riso-tape" links={siteLinks('../')} note="Every name and number on this page is made up." />

      {enabled && root && houseSlot && towersSlot && (
        <ThreeBoundary onFail={onFail}>
          <Suspense fallback={null}>
            <GazetteScene
              eventSource={root}
              houseSlot={houseSlot}
              towersSlot={towersSlot}
              shown={ready('house') || ready('towers')}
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
