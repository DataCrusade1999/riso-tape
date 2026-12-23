import { Button } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <Button variant="primary">Save</Button>
      <Button>Cancel</Button>
      <Button variant="ghost">Copy link</Button>
      <Button aria-disabled="true" disabledReason="Connect a drive first">Export</Button>
    </>
  );
}
