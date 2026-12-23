"use client";
import { useEffect, useId, useState } from "react";
import { Button, CodeBlock, Link, LiveChart, Panel, SegmentedControl, StatusBadge, Table, TableBody, TableCaption, TableCell, TableRow, TextField } from "@datacrusade1999/riso-tape/react";
import { type Look, type SiteTheme, THEMES } from "../lib/themes";
import { useLook } from "../lib/use-look";
import type { Background } from "./backgrounds";

const points = [31, 44, 38, 52, 47, 60, 41, 55, 49, 63, 58, 46, 39, 51, 57, 42, 35, 48, 53, 45].map((value, at) => ({
  at: Date.UTC(2026, 0, 1, 9, 0, at * 10),
  value,
  share: 0.2,
}));
// The server and every reader print the same time.
const clock = (at: Date) => at.toISOString().slice(11, 19);

const HEADLINE = { fontSize: 32, fontWeight: 800, lineHeight: 1.1 };

/** The real components on a background (board W10). */
function Sample({ attributes, words }: Background) {
  return (
    <div className="docs-paper docs-sample" {...attributes}>
      {words === "text" && (
        <p>
          Words on the page, and <Link inline href="#every-background">a link</Link>.
        </p>
      )}
      {words === "headline" && <p style={HEADLINE}>One headline</p>}
      <Panel>
        <div className="docs-sample__line">
          <b>Home resolver</b>
          <StatusBadge status="live" />
          <StatusBadge status="down" />
        </div>
        <LiveChart title="Queries every 10 seconds" unit="queries" shareLabel="blocked" points={points} yMax={80} status="live" intervalSeconds={10} formatTime={clock} />
        <TextField label="Block a domain" placeholder="ads.example.com" />
        <div className="docs-sample__line">
          <Button variant="primary">Save</Button>
          <Button disabled>Undo</Button>
          <Link inline href="#every-background">
            A link
          </Link>
        </div>
      </Panel>
    </div>
  );
}

/** Pick a theme, light or dark, then a background (board W10). It starts from the look the page has. */
export function BackgroundPicker({ backgrounds }: { backgrounds: Background[] }) {
  const pageLook = useLook();
  const [picked, setPicked] = useState<Look & { id?: string }>();
  const { theme, dark, id } = picked ?? { ...pageLook, id: undefined };
  // The page arrives with Overprint's backgrounds. A look with fewer makes it shorter, and what the address
  // points at would slide up under the header.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(window.location.hash.slice(1));
      const top = target?.getBoundingClientRect().top ?? -1;
      if (top >= 0 && top < 200) target?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const group = useId();
  const choices = backgrounds.filter((b) => b.theme === theme && b.dark === dark);
  const shown = choices.find((b) => b.id === id) ?? choices[0]!;
  return (
    <>
      <div className="docs-pick">
        <SegmentedControl label="Theme" value={theme} onValueChange={(next) => setPicked({ theme: next as SiteTheme, dark })} options={THEMES.map((t) => ({ value: t.theme, label: t.label }))} />
        <SegmentedControl
          label="Light or dark"
          labelHidden
          value={dark ? "dark" : "light"}
          onValueChange={(next) => setPicked({ theme, dark: next === "dark" })}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
        <fieldset className="docs-pick__papers">
          <legend>Background</legend>
          {choices.map((b) => (
            <label key={b.id} className="docs-pick__paper">
              <input type="radio" name={group} checked={b === shown} onChange={() => setPicked({ theme, dark, id: b.id })} />
              <span className="docs-paper docs-pick__swatch" {...b.attributes} />
              {b.name}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="docs-shown">
        <Sample {...shown} />
        <div className="docs-shown__facts">
          <p>{shown.note}</p>
          <Table>
            <TableCaption>Contrast on {shown.name}</TableCaption>
            <TableBody>
              {shown.contrast.map(([pair, needs, has]) => (
                <TableRow key={pair}>
                  <th scope="row" className="rt-table__td rt-table__rowhead">
                    {pair}
                    <small>needs {needs}</small>
                  </th>
                  <TableCell align="end">{has.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      <CodeBlock caption={`To get ${shown.name}`} code={shown.code} />
    </>
  );
}
