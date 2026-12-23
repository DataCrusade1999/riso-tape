import { CodeBlock, CopyButton } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <CodeBlock caption="Terminal" code="npm install @datacrusade1999/riso-tape" />
      <CopyButton text="kitchen-pi.local" label="Copy hostname" />
    </>
  );
}
