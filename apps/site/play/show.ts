const LONGEST = 2000;

/** A logged value as text, the way a console prints it, on one line where it can. */
export function show(value: unknown): string {
  let text: string;
  if (typeof value === "string") text = value;
  else if (typeof value === "function") text = `function ${value.name || "(no name)"}`;
  else if (value instanceof Error) text = `${value.name}: ${value.message}`;
  else if (typeof Element !== "undefined" && value instanceof Element) text = value.outerHTML;
  else if (typeof value === "object" && value !== null) text = json(value);
  else text = String(value);
  return text.length > LONGEST ? `${text.slice(0, LONGEST)}…` : text;
}

function json(value: object): string {
  const above: unknown[] = [];
  try {
    const text = JSON.stringify(value, function (this: unknown, _key, inner: unknown) {
      // `this` holds the value, so everything after it on the way down is done with.
      while (above.length > 0 && above.at(-1) !== this) above.pop();
      if (typeof inner === "function") return show(inner);
      if (typeof inner === "bigint" || typeof inner === "symbol" || inner === undefined) return String(inner);
      if (inner instanceof Map || inner instanceof Set) return [...inner];
      if (inner instanceof Error) return show(inner);
      if (typeof inner !== "object" || inner === null) return inner;
      if (above.includes(inner)) return "(itself)";
      above.push(inner);
      return inner;
    });
    return text ?? String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
}
