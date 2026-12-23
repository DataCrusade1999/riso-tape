import { CodeBlock, Link } from "@datacrusade1999/riso-tape/react";
import type { ComponentDoc } from "./components";
import { EXAMPLES } from "./examples";
import { Text } from "./text";

/** The body of a component's page: the example with its code, when to use it, and the way to Storybook. */
export function ComponentPage({ doc }: { doc: ComponentDoc }) {
  const { Example, source } = EXAMPLES[doc.slug];
  return (
    <>
      <section aria-labelledby="example">
        <h2 id="example">Example</h2>
        <div className="docs-example">
          <div className={`docs-example__stage docs-example__stage--${doc.slug}`}>
            <Example />
          </div>
          <CodeBlock caption={`${doc.slug}.tsx`} code={source.trimEnd()} />
        </div>
        <p>
          <Link inline href={`/play/#example=${doc.slug}`}>
            Change it in the editor
          </Link>
        </p>
      </section>
      <div className="docs-uses">
        <section aria-labelledby="use">
          <h2 id="use">Use it for</h2>
          <ul className="docs-rows">
            {doc.use.map((line) => (
              <li key={line}>
                <Text>{line}</Text>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="instead">
          <h2 id="instead">Use something else for</h2>
          <ul className="docs-rows">
            {doc.instead.map((line) => (
              <li key={line}>
                <Text>{line}</Text>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section aria-labelledby="props">
        <h2 id="props">Props and states</h2>
        <p>
          Every prop, state and keyboard rule is in Storybook.{" "}
          <Link inline href={`/storybook/?path=/docs/${doc.story}--docs`}>
            Open {doc.name} in Storybook
          </Link>
        </p>
      </section>
    </>
  );
}
