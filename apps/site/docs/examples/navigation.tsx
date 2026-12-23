import { Footer, SegmentedNav } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <SegmentedNav
        label="Language"
        items={[
          { label: "English", href: "#en", current: true },
          { label: "हिन्दी", href: "#hi" },
        ]}
      />
      <Footer wordmark="Tape shop" links={[{ label: "Contact", href: "#contact" }]} note="Made with riso-tape." />
    </>
  );
}
