// A Server Component page (no directive) importing server-safe components from the barrel.
import { Grid, GridItem, Page, Section, WrapList, WrapListItem } from "@datacrusade1999/riso-tape/react";

export default function Home() {
  return (
    <Page as="main" data-testid="page">
      <Section gap={false} aria-labelledby="h">
        <h1 id="h">Smoke</h1>
        {/* mt-4 is a Tailwind utility on a component: it must beat the component's margin: 0. */}
        <Grid className="mt-4" data-testid="grid">
          <GridItem span={{ md: 12, lg: 6 }}>one</GridItem>
          <GridItem span={{ md: 12, lg: 6 }}>two</GridItem>
        </Grid>
        <WrapList trackMin="tool" aria-label="Tools" data-testid="list">
          <WrapListItem>a</WrapListItem>
          <WrapListItem>b</WrapListItem>
          <WrapListItem>c</WrapListItem>
        </WrapList>
      </Section>
    </Page>
  );
}
