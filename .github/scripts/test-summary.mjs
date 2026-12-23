// Reporters for Vitest and Playwright that hand their results to CI's one report (#310, #359).
// In CI (CI_REPORT_DIR set) each suite writes a small JSON file, which report.mjs turns into the page. In
// the release workflow, which has no report job, Vitest writes a block to its own job's summary instead.
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// oxlint-disable-next-line no-control-regex -- the escape character is what is taken out
const line = (text) => String(text ?? "").replace(/\u001b\[[\d;]*m/g, "").split("\n").find((l) => l.trim())?.trim() ?? "";
// A code span ends at a backtick.
export const code = (text) => `\`${line(text).replaceAll("`", "'")}\``;

/** What a suite found: { title, passed, failed, skipped, ms, failures: [{ where, name, message }] }. */
const empty = (title) => ({ title, passed: 0, failed: 0, skipped: 0, ms: 0, failures: [] });

export function vitestResult(title, modules, unhandled = []) {
  const result = empty(title);
  for (const m of modules) {
    result.ms += m.diagnostic().duration;
    for (const error of m.errors()) result.failures.push({ where: m.relativeModuleId, name: "did not run", message: line(error.message) });
    for (const t of m.children.allTests()) {
      const { state, errors } = t.result();
      if (state in result) result[state] += 1;
      if (state === "failed") result.failures.push({ where: m.relativeModuleId, name: t.fullName, message: line(errors?.[0]?.message) });
    }
  }
  for (const error of unhandled) result.failures.push({ where: "", name: "outside a test", message: line(error.message) });
  return result;
}

export function resultBlock({ title, passed, failed, skipped, failures }) {
  const lines = [`## ${title}`, "", `${passed} passed, ${failed} failed, ${skipped} skipped`, ""];
  if (failures.length > 0) lines.push(...failures.map(failureLine), "");
  return `${lines.join("\n")}\n`;
}

export const failureLine = ({ where, name, message }) => `- ${where ? `${code(where)}: ` : ""}${code(name)}${message ? `<br>${code(message)}` : ""}`;

function save(result, env = process.env) {
  mkdirSync(env.CI_REPORT_DIR, { recursive: true });
  const name = `${result.title} ${env.CI_REPORT_PART ?? ""}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  writeFileSync(join(env.CI_REPORT_DIR, `${name}.json`), JSON.stringify(result));
}

/**
 * Spread into a Vitest `test` config. Outside GitHub Actions it is empty, because `reporters: undefined`
 * would switch every reporter off.
 */
export function ciReporters(title, env = process.env) {
  if (!env.GITHUB_ACTIONS || !env.GITHUB_STEP_SUMMARY) return {};
  const own = {
    onTestRunEnd(modules, unhandled) {
      const result = vitestResult(title, modules, unhandled);
      if (env.CI_REPORT_DIR) save(result, env);
      else appendFileSync(env.GITHUB_STEP_SUMMARY, resultBlock(result));
    },
  };
  return { reporters: ["default", ["github-actions", { jobSummary: { enabled: false } }], own] };
}

/** A Playwright reporter: ["../../.github/scripts/test-summary.mjs", { title: "Story checks" }]. */
export default class PlaywrightReport {
  constructor({ title }) {
    this.title = title;
  }
  onBegin(_config, suite) {
    this.suite = suite;
  }
  onEnd({ duration }) {
    if (!process.env.CI_REPORT_DIR) return;
    const result = { ...empty(this.title), ms: duration };
    for (const test of this.suite.allTests()) {
      const outcome = test.outcome();
      if (outcome === "skipped") result.skipped += 1;
      else if (outcome !== "unexpected") result.passed += 1;
      else {
        result.failed += 1;
        const [, browser, file, ...title] = test.titlePath();
        result.failures.push({ where: browser ? `${file} (${browser})` : file, name: title.join(" > "), message: line(test.results.at(-1)?.error?.message) });
      }
    }
    save(result);
  }
}
