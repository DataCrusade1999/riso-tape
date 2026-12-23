import { Steps } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <Steps
      items={[
        { title: "Install it", body: "One package, one stylesheet." },
        { title: "Pick a theme", body: "On the page, or on one section." },
        { title: "Print something", body: "Start with a button and a panel." },
      ]}
    />
  );
}
