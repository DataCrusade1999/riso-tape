import { Button, ProgressBar, Skeleton, SkeletonRegion, Tooltip, TooltipProvider } from "@datacrusade1999/riso-tape/react";
import { useState } from "react";
import preview from "../.storybook/preview";

const meta = preview.meta({ title: "Components/Feedback", parameters: { layout: "padded" } });

const fallback = (
  <div style={{ display: "grid", gap: 12, maxWidth: 480 }}>
    <Skeleton width="60%" height={28} />
    <Skeleton height={18} />
    <Skeleton height={18} />
    <Skeleton large height={120} />
  </div>
);

/** Skeleton blocks: dots on the 6px grid, drifting; large blocks add the dotted border. */
export const Skeletons = meta.story({ render: () => fallback });

/** SkeletonRegion: toggle loading; after 3s "Still loading.", after 8s the slow-connection line. */
export const Region = meta.story({
  render: function Render() {
    const [loading, setLoading] = useState(true);
    return (
      <div style={{ display: "grid", gap: 16 }}>
        <Button variant="secondary" onClick={() => setLoading((l) => !l)}>
          {loading ? "Finish loading" : "Load again"}
        </Button>
        <SkeletonRegion loading={loading} fallback={fallback}>
          <h2 style={{ margin: 0 }}>Loop history</h2>
          <p>Twelve runs in the last day.</p>
        </SkeletonRegion>
      </div>
    );
  },
});

/** ProgressBar: determinate with the percent, and indeterminate. */
const progressBars = () => (
    <div style={{ display: "grid", gap: 24, maxWidth: 480 }}>
      <ProgressBar label="Uploading 3 files" value={0} showPercent />
      <ProgressBar label="Uploading 3 files" value={42} showPercent />
      <ProgressBar label="Uploading 3 files" value={100} showPercent />
      <ProgressBar label="Checking the service" value={null} />
    </div>
);

export const Progress = meta.story({ render: progressBars });

/** Tooltip: hover or focus the button. On touch screens it renders nothing extra. */
export const Tip = meta.story({
  name: "Tooltip",
  render: () => (
    <TooltipProvider>
      <div style={{ padding: 64 }}>
        <Tooltip content="Last report at 14:02">
          <Button variant="secondary">12s ago</Button>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
});

/** Under Bands. */
export const Bands = meta.story({ globals: { theme: "bands" }, render: progressBars });
