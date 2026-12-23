import { CodeBlock, Disclosure } from "@datacrusade1999/riso-tape/react";

/** "See the code" under a screen: opens the screen's own source, with a copy button. */
export function ScreenCode({ name, source }: { name: string; source: string }) {
  return (
    <Disclosure summary="See the code">
      <CodeBlock caption={name} code={source} />
    </Disclosure>
  );
}
