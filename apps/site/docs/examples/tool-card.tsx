import { ToolCard, Tracklist, TracklistRow } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <ToolCard title="Looper" description="Plays one song until you stop it." status="live" href="#looper" />
      <Tracklist>
        <TracklistRow index={1} name="Looper" description="Repeats a song" status="live" href="#looper" />
        <TracklistRow index={2} name="Resolver" description="Blocks ads at home" status="paused" href="#resolver" />
      </Tracklist>
    </>
  );
}
