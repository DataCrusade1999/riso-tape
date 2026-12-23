import { Grid, GridItem, Panel } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <Grid>
      <GridItem span={{ md: 12, lg: 8 }}>
        <Panel>The main part: eight of twelve columns</Panel>
      </GridItem>
      <GridItem span={{ md: 12, lg: 4 }}>
        <Panel>The rest: four</Panel>
      </GridItem>
    </Grid>
  );
}
