import { Grid, GridItem, Measure, Page, Section, WrapList, WrapListItem } from "@datacrusade1999/riso-tape/react";
import type { CSSProperties, JSX, ReactNode } from "react";
import preview from "../.storybook/preview";

// One story per DESIGN.md 2.10 page composition, built only from the layout primitives on
// placeholder blocks. Playwright opens these bare at each width (playwright/layout.spec.ts).

const block: CSSProperties = {
  boxSizing: "border-box",
  minBlockSize: 96,
  padding: "var(--rt-space-12)",
  border: "2px solid var(--rt-color-border-strong)",
  borderRadius: "var(--rt-radius-md)",
  background: "var(--rt-color-surface-raised)",
  color: "var(--rt-color-text-primary)",
  font: "var(--rt-typography-desktop-body-font-weight) 16px/1.5 var(--rt-font-family-text)",
};

function Block({ label, height, testId }: { label: string; height?: number; testId?: string }): JSX.Element {
  return (
    <div style={{ ...block, minBlockSize: height ?? block.minBlockSize }} data-testid={testId}>
      {label}
    </div>
  );
}

const items = (n: number, label: string, height?: number): ReactNode =>
  Array.from({ length: n }, (_, i) => (
    <WrapListItem key={i}>
      <Block label={`${label} ${i + 1}`} height={height} />
    </WrapListItem>
  ));

const PROSE =
  "Placeholder prose for the reading measure. Each line stays under about seventy-five characters, so a long paragraph reads comfortably at any width the page offers. ";

function HomeLayout(): JSX.Element {
  return (
    <Page as="main">
      <Section gap={false} aria-label="Hero">
        <Grid data-testid="hero">
          <GridItem span={{ md: 12, lg: 6, xl: 5 }}>
            <Block label="Cassette" height={320} />
          </GridItem>
          <GridItem span={{ md: 12, lg: 6, xl: 7 }}>
            <Measure>
              <p>{PROSE.repeat(2)}</p>
            </Measure>
            <Block label="Tool status strip" height={56} />
          </GridItem>
        </Grid>
      </Section>
      <Section aria-label="Tools" data-testid="tools-section">
        <WrapList trackMin="tool" aria-label="Tools" data-testid="tools">
          {items(12, "Tool", 120)}
        </WrapList>
      </Section>
      <Section aria-label="Writing and live panel">
        <Grid>
          <GridItem span={{ md: 12, lg: 6, xl: 7 }}>
            <Block label="Writing" height={280} />
          </GridItem>
          <GridItem span={{ md: 12, lg: 6, xl: 5 }}>
            <Block label="Live panel" height={280} />
          </GridItem>
        </Grid>
      </Section>
    </Page>
  );
}

function ToolDashboardLayout(): JSX.Element {
  return (
    <Page as="main">
      <Section gap={false} aria-label="Counters">
        <WrapList trackMin="counter" aria-label="Counters">
          {items(5, "Counter", 88)}
        </WrapList>
      </Section>
      <Section aria-label="Chart and log">
        <Grid data-testid="chart-log">
          <GridItem span={{ md: 12, lg: 6, xl: "main" }}>
            <Block label="Chart" height={576} />
          </GridItem>
          <GridItem span={{ md: 12, lg: 6, xl: "side" }}>
            <Block label="Live log" height={576} />
          </GridItem>
        </Grid>
      </Section>
      <Section aria-label="Panels">
        <WrapList trackMin="panel" aria-label="Panels">
          {items(5, "Panel", 200)}
        </WrapList>
      </Section>
    </Page>
  );
}

function BlogIndexLayout(): JSX.Element {
  return (
    <Page as="main">
      <Section gap={false} aria-label="Posts">
        <WrapList trackMin="card" aria-label="Posts" data-testid="posts">
          {items(9, "Post", 220)}
        </WrapList>
      </Section>
    </Page>
  );
}

function BlogPostLayout(): JSX.Element {
  return (
    <Page as="main">
      <Grid data-testid="post">
        <GridItem span={{ md: 12, lg: "rail", xl: 3 }} as="aside" aria-label="Contents">
          <Block label="Contents" height={240} />
        </GridItem>
        <GridItem span={{ md: 12, lg: "wide", xl: 6 }} as="article">
          <Measure>
            <p>{PROSE.repeat(6)}</p>
          </Measure>
        </GridItem>
        <GridItem span={{ md: 12, lg: 12, xl: 3 }} as="aside" aria-label="Notes">
          <Block label="Notes and related posts" height={480} />
        </GridItem>
      </Grid>
    </Page>
  );
}

function ResumeLayout(): JSX.Element {
  return (
    <Page as="main">
      <Grid>
        <GridItem span={{ md: 12, lg: 3 }} as="aside" aria-label="Contact and skills">
          <Block label="Contact, skills, education" height={480} />
        </GridItem>
        <GridItem span={{ md: 12, lg: 9 }}>
          <WrapList trackMin={480} aria-label="Experience">
            {items(4, "Experience entry", 200)}
          </WrapList>
        </GridItem>
      </Grid>
    </Page>
  );
}

function FormLayout(): JSX.Element {
  return (
    <Page as="main">
      <Grid data-testid="form">
        <GridItem span={{ md: 12, lg: 5 }}>
          <div style={{ maxInlineSize: "560px" }} data-testid="form-box">
            <Block label="Form (at most 560px)" height={420} />
          </div>
        </GridItem>
        <GridItem span={{ md: 12, lg: 7 }}>
          <Block label="Status column" height={420} />
        </GridItem>
      </Grid>
    </Page>
  );
}

function SpansLayout(): JSX.Element {
  return (
    <Page>
      <Grid>
        {(["full", "wide", "rail", "main", "side", "third", "third", "third", "quarter", "quarter", "quarter", "quarter"] as const).map(
          (s, i) => (
            <GridItem key={i} span={{ md: s }}>
              <Block label={s} height={56} />
            </GridItem>
          ),
        )}
      </Grid>
    </Page>
  );
}

const meta = preview.meta({ title: "Layout/Compositions", parameters: { layout: "fullscreen" } });

export const Home = meta.story({ render: () => <HomeLayout /> });
export const ToolDashboard = meta.story({ name: "Tool dashboard", render: () => <ToolDashboardLayout /> });
export const BlogIndex = meta.story({ name: "Blog index", render: () => <BlogIndexLayout /> });
export const BlogPost = meta.story({ name: "Blog post", render: () => <BlogPostLayout /> });
export const Resume = meta.story({ render: () => <ResumeLayout /> });
export const Forms = meta.story({ name: "Forms and sign-in", render: () => <FormLayout /> });
export const NamedSpans = meta.story({ name: "Named spans", render: () => <SpansLayout /> });
