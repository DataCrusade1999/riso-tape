import { TextArea, TextField } from "@datacrusade1999/riso-tape/react";

export default function Example() {
  return (
    <>
      <TextField label="Hostname" helper="Letters, numbers and dashes" defaultValue="kitchen-pi" />
      <TextField label="Port" defaultValue="99999" error="Use a port from 1 to 65535" />
      <TextArea label="Notes" rows={3} />
    </>
  );
}
