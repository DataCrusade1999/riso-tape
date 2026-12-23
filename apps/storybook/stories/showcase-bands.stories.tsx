// Bands showcase scenes S4 to S6 (canvas boards, Picked; #202): example pages on fake data, built
// only from the public components. Not published: they show how the parts compose in Bands.
import {
  BottomBar,
  Button,
  CallToAction,
  Chip,
  Counter,
  CounterGroup,
  EmptyState,
  ErrorState,
  FilterChipGroup,
  FilterChipGroupItem,
  Grid,
  GridItem,
  Page,
  Panel,
  Section,
  SiteHeader,
  StatusBadge,
  ToastProvider,
  useToast,
} from "@datacrusade1999/riso-tape/react";
import { type CSSProperties, type JSX, useCallback, useEffect } from "react";
import preview from "../.storybook/preview";

const meta = preview.meta({
  title: "Examples/Bands showcase",
  globals: { theme: "bands", ground: "aurora" },
});

const display = (size: string): CSSProperties => ({
  margin: 0,
  fontFamily: "var(--rt-font-family-text)",
  fontWeight: 800,
  fontStretch: "75%",
  fontSize: size,
  lineHeight: 0.92,
});
const lead: CSSProperties = { margin: 0, fontSize: 21, lineHeight: 1.45, maxWidth: "36em" };
const stack = (gap: string): CSSProperties => ({ display: "flex", flexDirection: "column", gap: `var(--rt-space-${gap})` });
const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--rt-space-32)" };
const panelPad: CSSProperties = { padding: "var(--rt-space-32)" };
const h3: CSSProperties = { margin: 0, fontSize: 28, fontWeight: 800 };
const body: CSSProperties = { margin: 0, fontSize: 18, lineHeight: 1.5 };

const NAV = [
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "Stories", href: "#stories" },
];

/** S4: a landing page. One call to action per screen, paper panels on the Aurora ground. */
function Launch(): JSX.Element {
  return (
    <>
      <SiteHeader wordmark="Mixtape" wordmarkHref="#top" items={NAV} />
      {/* Below 900px the header hides its links; the bottom bar carries them. */}
      <Page as="main" bottomBar>
        <Section>
          <Grid>
            <GridItem span={{ md: 12, lg: 7 }} style={stack("24")}>
              <h1 style={display("clamp(56px, 8vw, 124px)")}>Turn any playlist into a party.</h1>
              <p style={lead}>Everyone adds a track, the mix plays itself, and the room votes on what comes next.</p>
              <div style={row}>
                <CallToAction asChild sticker="Free">
                  <a href="#start">Start a mix</a>
                </CallToAction>
                <Button variant="secondary" asChild>
                  <a href="#how">See how it works</a>
                </Button>
              </div>
              <p style={{ ...body, fontWeight: 600 }}>No card needed. Two minutes to your first mix.</p>
            </GridItem>
            <GridItem span={{ md: 12, lg: 5 }} aria-hidden="true" style={{ position: "relative", minBlockSize: 360 }}>
              {[
                { title: "Sunday slow", meta: "14 tracks, 52 min", at: { insetInlineStart: "0%", insetBlockStart: 40 }, turn: -9 },
                { title: "Road trip", meta: "22 tracks, 1 h 30", at: { insetInlineStart: "22%", insetBlockStart: 0 }, turn: 6 },
                { title: "Friday night", meta: "31 tracks, 2 h", at: { insetInlineStart: "12%", insetBlockStart: 150 }, turn: -3 },
              ].map((c) => (
                <Panel key={c.title} style={{ ...panelPad, ...stack("8"), position: "absolute", ...c.at, inlineSize: "min(380px, 80%)", rotate: `${c.turn}deg` }}>
                  <b style={{ fontSize: 26 }}>{c.title}</b>
                  <span style={{ fontSize: 16 }}>{c.meta}</span>
                </Panel>
              ))}
            </GridItem>
          </Grid>
        </Section>

        <Section id="features" aria-label="Features">
          <Grid>
            {[
              ["Everyone adds", "Share one link. Friends add tracks from their phones, no account needed."],
              ["The room votes", "Tap up or down. The next track is whatever the room wants most."],
              ["It never stops", "When the queue runs dry, the mix keeps going in the same mood."],
            ].map(([title, text]) => (
              <GridItem key={title} span={{ md: 12, lg: 4 }}>
                <Panel style={{ ...panelPad, ...stack("12"), blockSize: "100%" }}>
                  <h2 style={h3}>{title}</h2>
                  <p style={body}>{text}</p>
                </Panel>
              </GridItem>
            ))}
          </Grid>
        </Section>

        <Section id="pricing" aria-labelledby="pricing-title" style={stack("40")}>
          <h2 id="pricing-title" style={{ ...display("clamp(44px, 5vw, 72px)"), textAlign: "center" }}>
            Pick your crew size
          </h2>
          <Grid>
            {[
              { name: "Solo", price: "$0", note: "For one listener", action: "Start free" },
              { name: "Crew", price: "$6", note: "Up to 12 friends, shared mixes", action: "Start a crew", main: true },
              { name: "Venue", price: "$24", note: "For bars, clubs and studios", action: "Talk to us" },
            ].map((p) => (
              <GridItem key={p.name} span={{ md: 12, lg: 4 }}>
                <Panel aria-label={`${p.name} plan`} style={{ ...panelPad, ...stack("16"), blockSize: "100%" }}>
                  <h3 style={h3}>{p.name}</h3>
                  <span style={display("72px")}>
                    {p.price}
                    <span style={{ fontSize: 20, fontStretch: "100%" }}> / month</span>
                  </span>
                  <p style={body}>{p.note}</p>
                  {p.main ? (
                    <CallToAction asChild sticker="Most loved">
                      <a href="#crew">{p.action}</a>
                    </CallToAction>
                  ) : (
                    <Button variant="secondary" asChild>
                      <a href={`#${p.name.toLowerCase()}`}>{p.action}</a>
                    </Button>
                  )}
                </Panel>
              </GridItem>
            ))}
          </Grid>
        </Section>

        <Section id="stories" aria-label="Stories">
          <Panel style={{ ...panelPad, maxInlineSize: 980, marginInline: "auto" }}>
            <figure style={{ margin: 0, ...stack("12") }}>
              <blockquote style={{ margin: 0, fontWeight: 800, fontSize: 30, lineHeight: 1.2 }}>
                "Our book club now ends with a dance party. Nobody saw that coming."
              </blockquote>
              <figcaption style={{ fontSize: 17 }}>Sam, runs a book club that got loud</figcaption>
            </figure>
          </Panel>
        </Section>
      </Page>
      <BottomBar items={[NAV[0], NAV[1], NAV[2]]} />
    </>
  );
}

/** S5: onboarding, a wait and a finish. Every state still says what it is in words. */
function FirstRun(): JSX.Element {
  return (
    <Page as="main" style={{ display: "flow-root" }}>
      <Section>
        <Panel aria-labelledby="vibe-title" style={{ ...panelPad, ...stack("24") }}>
          <ol aria-label="Setup progress" style={{ ...row, margin: 0, paddingInlineStart: "1.2em", gap: "var(--rt-space-16) var(--rt-space-40)", fontWeight: 700 }}>
            <li>Done: Name your mix</li>
            <li aria-current="step">Now: Pick your vibe</li>
            <li>Invite friends</li>
            <li>Press play</li>
          </ol>
          <h1 id="vibe-title" style={display("clamp(44px, 5vw, 72px)")}>
            What's the vibe tonight?
          </h1>
          <p style={body}>Pick as many as you like. You can change them later.</p>
          <FilterChipGroup type="multiple" aria-label="Vibes" defaultValue={["dance", "throwbacks", "late-night"]}>
            {["Dance", "Chill", "Throwbacks", "Indie", "Late night", "Jazz", "Sing-along"].map((v) => (
              <FilterChipGroupItem key={v} value={v.toLowerCase().replace(" ", "-")}>
                {v}
              </FilterChipGroupItem>
            ))}
          </FilterChipGroup>
          <div style={{ ...row, justifyContent: "space-between" }}>
            <Button variant="ghost" asChild>
              <a href="#back">Back</a>
            </Button>
            <CallToAction sticker="3 picked">Continue</CallToAction>
          </div>
        </Panel>
      </Section>

      <Section>
        <Grid>
          <GridItem span={{ md: 12, lg: 6 }}>
            <Panel aria-labelledby="build-title" style={{ ...panelPad, ...stack("16"), blockSize: "100%" }}>
              <h2 id="build-title" style={h3}>
                Building your mix
              </h2>
              <CallToAction state="loading" progress={62} loadingLabel="Building your mix" sticker="Hang tight">
                Build
              </CallToAction>
              <p style={body}>Matching 214 tracks to your three vibes.</p>
            </Panel>
          </GridItem>
          <GridItem span={{ md: 12, lg: 6 }}>
            <Panel aria-labelledby="ready-title" style={{ ...panelPad, ...stack("16"), blockSize: "100%", alignItems: "flex-start" }}>
              <StatusBadge status="live" label="Mix ready" sticker />
              <h2 id="ready-title" style={display("56px")}>
                You're in!
              </h2>
              <p style={body}>Friday night is live. 31 tracks, 2 hours, 3 friends invited.</p>
              <CallToAction>Press play</CallToAction>
            </Panel>
          </GridItem>
        </Grid>
      </Section>

      <Section>
        <Panel style={panelPad}>
          <EmptyState
            title="No mixes yet. The tape is blank."
            body="Start one now and send the link to whoever is in the room."
            action={<CallToAction sticker="Free">Start your first mix</CallToAction>}
          />
        </Panel>
      </Section>
    </Page>
  );
}

const two = (n: number) => String(n).padStart(2, "0");

/** S6 toasts (board S6-Bands-Moments): a teal Done and a coral error with Retry, raised on load. */
function MomentToasts(): JSX.Element {
  const toast = useToast();
  const raise = useCallback(() => {
    toast.show({ kind: "error", id: "s6-upload", title: "Upload failed", description: "The file was too big (max 200 MB).", retry: () => {} });
    toast.show({ kind: "done", id: "s6-saved", title: "Saved", description: "Your mix is live. Share the link anytime." });
  }, [toast]);
  useEffect(raise, [raise]);
  return (
    <Panel aria-labelledby="toasts-title" style={{ ...panelPad, ...row, justifyContent: "space-between" }}>
      <div style={stack("8")}>
        <h2 id="toasts-title" style={{ margin: 0, fontSize: 28, fontWeight: 800 }}>
          Toasts
        </h2>
        <p style={body}>Done is teal with a tick; a failure is coral with a word, a triangle and Retry. They sit at the top right.</p>
      </div>
      <Button variant="secondary" onClick={raise}>
        Show the toasts again
      </Button>
    </Panel>
  );
}

/** S6: a drop with a countdown, and the serious moments kept serious (coral failure, a word and a shape). */
function Moments(): JSX.Element {
  return (
    <Page as="main" style={{ display: "flow-root" }}>
      <Section>
        <Panel aria-labelledby="drop-title" style={{ ...panelPad, ...row, justifyContent: "space-between" }}>
          <div style={stack("12")}>
            <Chip style={{ alignSelf: "flex-start" }}>Drop, tonight only</Chip>
            <h1 id="drop-title" style={display("clamp(44px, 5vw, 72px)")}>
              Live mix with 12 cities
            </h1>
            <p style={body}>One queue, every timezone. Doors open in:</p>
          </div>
          <CounterGroup aria-label="Starts in 2 hours 14 minutes 9 seconds" style={{ flex: "0 1 420px", flexWrap: "nowrap" }}>
            <Counter label="hours" value={2} format={two} variant="readout" size="lg" />
            <Counter label="min" value={14} format={two} variant="readout" size="lg" />
            <Counter label="sec" value={9} format={two} variant="readout" size="lg" />
          </CounterGroup>
          <CallToAction sticker="412 going">Save my spot</CallToAction>
        </Panel>
      </Section>

      <Section>
        <MomentToasts />
      </Section>

      <Section>
        <Grid>
          <GridItem span={{ md: 12, lg: 6 }}>
            <Panel style={{ ...panelPad, blockSize: "100%" }}>
              <ErrorState
                title="Payment didn't go through"
                body="Your card was declined. Nothing was charged. Check the card details or use another card."
                onRetry={() => {}}
                retryLabel="Update card"
                focusOnMount={false}
              />
            </Panel>
          </GridItem>
          <GridItem span={{ md: 12, lg: 6 }}>
            <Panel style={{ ...panelPad, blockSize: "100%" }}>
              <ErrorState
                variant="not-found"
                title="This track skipped."
                body="The page you wanted isn't on this mix. The rest of the party is still going."
                homeHref="#top"
                homeLabel="Back to the party"
                focusOnMount={false}
              />
            </Panel>
          </GridItem>
        </Grid>
      </Section>
    </Page>
  );
}

/** S4 Launch day: the landing page (board S4-Bands-Launch). */
export const LaunchDay = meta.story({ render: () => <Launch /> });

/** S5 First-run joy: onboarding, the wait and the finish (board S5-Bands-FirstRun). */
export const FirstRunJoy = meta.story({ render: () => <FirstRun /> });

/** S6 Big moments: a drop, the toasts, a declined payment and a 404 (board S6-Bands-Moments). */
export const BigMoments = meta.story({
  render: () => (
    <ToastProvider>
      <Moments />
    </ToastProvider>
  ),
});
