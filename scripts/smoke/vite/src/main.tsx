// No Tailwind and no CSS-in-JS: the consumer imports the two CSS files and the components.
import "@datacrusade1999/riso-tape/css/tokens.css";
import "@datacrusade1999/riso-tape/react/styles.css";
import { Grid, GridItem, Page, Section, WrapList, WrapListItem } from "@datacrusade1999/riso-tape/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <Page as="main" data-testid="page">
      <Section gap={false} aria-labelledby="h">
        <h1 id="h">Smoke</h1>
        <Grid data-testid="grid">
          <GridItem span={{ md: 12, lg: 6 }}>one</GridItem>
          <GridItem span={{ md: 12, lg: 6 }}>two</GridItem>
        </Grid>
        <WrapList trackMin="tool" aria-label="Tools" data-testid="list">
          <WrapListItem>a</WrapListItem>
          <WrapListItem>b</WrapListItem>
        </WrapList>
        {/* Outside every component: must look exactly as on bare.html. */}
        <button type="button" data-testid="plain">
          Plain button
        </button>
      </Section>
    </Page>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
