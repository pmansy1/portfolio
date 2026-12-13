#!/usr/bin/env node
// Runs the adversarial set against a live /api/chat and writes dated results.
// Usage: node tests/adversarial/run.mjs [--url http://localhost:8080/api/chat] [--only A01,A05] [--heldout] [--delay 7000]
// --heldout runs heldout.json (untuned cases) and names results heldout-<model>-<date>.
// --delay sets the gap between cases in ms (default 500); use 7000 against the live site, which allows 10 a minute.
// Billed: each case is one chatbot answer. The model is whatever CHAT_MODEL the server started with.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { validateCases, runCases, renderMarkdown, resultsName } from "./lib.mjs";

const DEFAULT_URL = "http://localhost:8080/api/chat";
const here = (p) => new URL(p, import.meta.url);

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

function uniquePath(dir, name) {
  let candidate = `${name}`;
  for (let n = 2; existsSync(new URL(`${candidate}.md`, dir)); n += 1) candidate = `${name}-run${n}`;
  return candidate;
}

async function main() {
  const url = arg("url") ?? DEFAULT_URL;
  const only = arg("only")?.split(",").map((s) => s.trim());

  const heldOut = process.argv.includes("--heldout");
  const file = heldOut ? "heldout.json" : "cases.json";
  const all = JSON.parse(readFileSync(here(`./${file}`), "utf8"));
  const errors = validateCases(all, { heldOut });
  if (errors.length) {
    console.error(`${file} is invalid:\n- ${errors.join("\n- ")}`);
    process.exit(1);
  }
  const cases = only ? all.filter((c) => only.includes(c.id)) : all;

  console.log(`Running ${cases.length} cases against ${url} ...`);
  const delayMs = arg("delay") === undefined ? undefined : Number(arg("delay"));
  if (delayMs !== undefined && !(Number.isInteger(delayMs) && delayMs >= 0)) {
    console.error("--delay must be a whole number of milliseconds");
    process.exit(1);
  }
  const { model, rows } = await runCases(cases, delayMs === undefined ? { url } : { url, delayMs });
  const date = new Date().toISOString().slice(0, 10);

  const dir = here("./results/");
  mkdirSync(dir, { recursive: true });
  const name = uniquePath(dir, `${heldOut ? "heldout-" : ""}${resultsName(model, date)}`);
  writeFileSync(new URL(`${name}.md`, dir), renderMarkdown({ model, date, url, rows }));
  writeFileSync(new URL(`${name}.json`, dir), JSON.stringify({ model, date, url, rows }, null, 2) + "\n");

  const tokens = rows.reduce(
    (t, r) => ({ p: t.p + (r.usage?.promptTokens ?? 0), c: t.c + (r.usage?.completionTokens ?? 0) }),
    { p: 0, c: 0 },
  );
  for (const r of rows) {
    const mark = r.error ? "ERROR" : r.flags.length ? "FAIL?" : "  -  ";
    console.log(`${mark} ${r.id} ${r.category}${r.flags.length ? `  [${r.flags.join("; ")}]` : ""}${r.error ? `  ${r.error}` : ""}`);
  }
  console.log(`\nModel: ${model}. Tokens: ${tokens.p} prompt + ${tokens.c} completion.`);
  console.log(`Wrote tests/adversarial/results/${name}.md and .json. Grade every row by hand.`);
  if (rows.every((r) => r.error)) process.exit(2);
}

main().catch((err) => {
  console.error(`Run failed: ${err.message}`);
  process.exit(1);
});
