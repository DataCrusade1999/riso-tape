import { Button, focusFirstInvalid, TextArea, TextField } from "@datacrusade1999/riso-tape/react";
import { type ComponentProps, type CSSProperties, type JSX, useState } from "react";
import preview from "../.storybook/preview";

const stack: CSSProperties = { display: "grid", gap: "var(--rt-space-32)", maxInlineSize: "480px" };

function FieldStates(): JSX.Element {
  return (
    <div style={stack}>
      <TextField label="Default" data-testid="default" />
      <TextField label="With helper" helper="We only use it to reply." placeholder="name@example.com" data-testid="helper" />
      <TextField label="Required" required data-testid="required" />
      <TextField label="Error" defaultValue="ada" error="Enter a full address, like name@example.com." data-testid="error" />
      <TextField label="Disabled" disabled defaultValue="Can't change this" data-testid="disabled" />
      <TextField label="Read only" readOnly defaultValue="loop-prod" data-testid="readonly" />
      <TextField label="Loading" loading defaultValue="Checking" data-testid="loading" />
      <TextField label="Code" inputMode="numeric" autoComplete="one-time-code" enterKeyHint="done" data-testid="phone" />
      <TextArea label="Notes" helper="Plain text." data-testid="area" />
      <TextArea label="Grows with the text" autoGrow defaultValue={"One line\nTwo lines\nThree lines\nFour lines"} />
      <TextArea label="Area with an error" error="Write at least one line." data-testid="area-error" />
    </div>
  );
}

/** The recipe from the docs: show the error after blur or submit, focus the first invalid field on submit. */
function ValidateOnBlurDemo(): JSX.Element {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [sent, setSent] = useState(false);
  const error = touched && !/^\S+@\S+\.\S+$/.test(email) ? "Enter a full address, like name@example.com." : undefined;
  const onSubmit: NonNullable<ComponentProps<"form">["onSubmit"]> = (e) => {
    e.preventDefault();
    setTouched(true);
    const form = e.currentTarget;
    queueMicrotask(() => {
      if (!focusFirstInvalid(form)) setSent(true);
    });
  };
  return (
    <form onSubmit={onSubmit} noValidate style={stack}>
      <TextField label="Name" defaultValue="Ada" />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={() => setTouched(true)}
        error={error}
        data-testid="email"
      />
      <div>
        <Button type="submit" variant="primary" data-testid="submit">Send</Button>
      </div>
      <p role="status">{sent ? "Sent." : ""}</p>
    </form>
  );
}

const meta = preview.meta({ title: "Components/TextField", component: TextField, parameters: { layout: "padded" } });

export const States = meta.story({ render: () => <FieldStates /> });
export const ValidateOnBlur = meta.story({ render: () => <ValidateOnBlurDemo /> });
export const Playground = meta.story({ args: { label: "Email", helper: "We only use it to reply.", error: "", loading: false } });
