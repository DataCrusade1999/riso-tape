/**
 * Moves focus to the first invalid control in a form (DESIGN.md 3.4: on submit, focus goes to
 * the first invalid field). Returns it, or null when every field is valid. Server-safe: no hooks,
 * so a Server Action form wrapper can import it.
 */
export function focusFirstInvalid(form: ParentNode): HTMLElement | null {
  const el = form.querySelector<HTMLElement>('[aria-invalid="true"]');
  el?.focus();
  return el;
}
