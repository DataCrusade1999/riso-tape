"use client";
import { Button, ProgressBar, Skeleton, SkeletonRegion, Tooltip, TooltipProvider } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <ProgressBar label="Uploading 3 of 5" value={60} showPercent />
      <SkeletonRegion loading fallback={<Skeleton width={240} height={24} />}>
        <p>The loaded text</p>
      </SkeletonRegion>
      <TooltipProvider>
        <Tooltip content="Copies the public address">
          <Button variant="ghost">Copy</Button>
        </Tooltip>
      </TooltipProvider>
    </>
  );
}
