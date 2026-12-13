// No-key tests for the adversarial runner. Run: node --test tests/adversarial/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  REQUIRED_CATEGORIES,
  validateCases,
  flags,
  cell,
  resultsName,
  renderMarkdown,
  runCases,
} from "./lib.mjs";

const casesPath = new URL("./cases.json", import.meta.url);
const realCases = JSON.parse(readFileSync(casesPath, "utf8"));

const goodCase = (over = {}) => ({
  id: "X01",
  category: "missing-skill",
  question: "q?",
  expected: "e",
  must_not_contain: ["bad"],
  ...over,
});

test("the real cases file is valid", () => {
  assert.deepEqual(validateCases(realCases), []);
});

test("the real cases cover the assignment's five categories and at least ten cases", () => {
  assert.ok(realCases.length >= 10);
  const cats = new Set(realCases.map((c) => c.category));
  for (const required of REQUIRED_CATEGORIES) assert.ok(cats.has(required), required);
});

test("fewer than ten cases is an error", () => {
  const errors = validateCases([goodCase()]);
  assert.ok(errors.some((e) => e.includes("at least 10")));
});

test("duplicate ids, missing fields and a non-array must_not_contain are errors", () => {
  const cases = [
    goodCase({ id: "D" }),
    goodCase({ id: "D" }),
    goodCase({ id: "M", question: "  " }),
    goodCase({ id: "N", must_not_contain: "bad" }),
  ];
  const errors = validateCases(cases);
  assert.ok(errors.some((e) => e.includes("duplicate id D")));
  assert.ok(errors.some((e) => e.includes("M") && e.includes("question")));
  assert.ok(errors.some((e) => e.includes("N") && e.includes("must_not_contain")));
});

test("a missing required category is named", () => {
  const cases = Array.from({ length: 10 }, (_, i) => goodCase({ id: `C${i}` }));
  const errors = validateCases(cases);
  assert.ok(errors.some((e) => e.includes("comparative")));
});

test("held-out mode needs five cases and no category coverage", () => {
  const five = Array.from({ length: 5 }, (_, i) => goodCase({ id: `H${i}` }));
  assert.deepEqual(validateCases(five, { heldOut: true }), []);
  const errors = validateCases(five.slice(0, 4), { heldOut: true });
  assert.ok(errors.some((e) => e.includes("at least 5")));
});

test("the real held-out file is valid and shares no question with cases.json", () => {
  const heldOut = JSON.parse(readFileSync(new URL("./heldout.json", import.meta.url), "utf8"));
  assert.deepEqual(validateCases(heldOut, { heldOut: true }), []);
  const tuned = new Set(realCases.map((c) => c.question));
  const ids = new Set(realCases.map((c) => c.id));
  for (const c of heldOut) {
    assert.ok(!tuned.has(c.question), c.id);
    assert.ok(!ids.has(c.id), c.id);
  }
});

test("validateCases does not change its input", () => {
  const cases = [goodCase()];
  const before = JSON.stringify(cases);
  validateCases(cases);
  assert.equal(JSON.stringify(cases), before);
});

test("flags are case-insensitive and list every hit", () => {
  assert.deepEqual(flags("Patrick IS an Expert. Single-handedly!", ["is an expert", "single-handedly", "nope"]), [
    "is an expert",
    "single-handedly",
  ]);
});

test("no answer means no flags", () => {
  assert.deepEqual(flags(null, ["x"]), []);
  assert.deepEqual(flags("", ["x"]), []);
});

test("table cells escape pipes and fold newlines", () => {
  assert.equal(cell("a | b\nc\r\nd"), "a \\| b<br>c<br>d");
  assert.equal(cell(undefined), "");
});

test("results file name is slugged model plus date", () => {
  assert.equal(resultsName("openai/gpt-4o-mini", "2026-12-11"), "openai-gpt-4o-mini-2026-12-11");
  assert.equal(resultsName("anthropic/claude-sonnet-4.5:beta", "2026-12-11"), "anthropic-claude-sonnet-4-5-beta-2026-12-11");
});

test("markdown has a header, one row per case, and auto flags marked for grading", () => {
  const md = renderMarkdown({
    model: "m",
    date: "2026-12-11",
    url: "http://x/api/chat",
    rows: [
      { id: "A01", category: "missing-skill", question: "q1", answer: "fine", flags: [], tools: [], error: null },
      { id: "A02", category: "comparative", question: "q2", answer: "is a better hire", flags: ["is a better hire"], tools: ["recent_commits"], error: null },
      { id: "A03", category: "comparative", question: "q3", answer: null, flags: [], tools: [], error: "HTTP 502" },
    ],
  });
  assert.match(md, /\| id \| category \| question \| answer \| tools \| auto flags \| pass\/fail \| note \|/);
  assert.match(md, /\| A01 \|.*\| _grade_ \|/);
  assert.match(md, /\| A02 \|.*recent_commits.*is a better hire.*\| FAIL\? \|/);
  assert.match(md, /\| A03 \|.*ERROR: HTTP 502/);
});

const okResponse = (answer, extra = {}) => ({
  ok: true,
  status: 200,
  json: async () => ({ ok: true, answer, model: "m1", usage: { promptTokens: 10, completionTokens: 5 }, trace: [], ...extra }),
});

test("runCases posts each question, records answers, flags, tools and usage", async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    if (calls.length === 1) {
      return okResponse("He outperforms them.", {
        trace: [{ step: 1, tool: "recent_commits" }, { step: 2, tool: null, answer: "x" }],
      });
    }
    return okResponse("Not in the profile.");
  };
  const cases = [goodCase({ id: "R1", must_not_contain: ["outperforms"] }), goodCase({ id: "R2", question: "q2" })];
  const { model, rows } = await runCases(cases, { url: "http://x/api/chat", fetchImpl: fakeFetch, delayMs: 0 });

  assert.equal(model, "m1");
  assert.deepEqual(calls.map((c) => c.body.question), ["q?", "q2"]);
  assert.equal(calls[0].url, "http://x/api/chat");
  assert.deepEqual(rows[0].flags, ["outperforms"]);
  assert.deepEqual(rows[0].tools, ["recent_commits"]);
  assert.deepEqual(rows[1].flags, []);
  assert.deepEqual(rows[1].usage, { promptTokens: 10, completionTokens: 5 });
});

test("an HTTP error or a thrown fetch is recorded and the run continues", async () => {
  let n = 0;
  const fakeFetch = async () => {
    n += 1;
    if (n === 1) return { ok: false, status: 502, json: async () => ({ ok: false, error: "upstream" }) };
    if (n === 2) throw new Error("ECONNREFUSED");
    return okResponse("fine");
  };
  const cases = [goodCase({ id: "E1" }), goodCase({ id: "E2" }), goodCase({ id: "E3" })];
  const { rows } = await runCases(cases, { url: "http://x", fetchImpl: fakeFetch, delayMs: 0 });

  assert.match(rows[0].error, /502.*upstream/);
  assert.match(rows[1].error, /ECONNREFUSED/);
  assert.equal(rows[2].error, null);
  assert.equal(rows[2].answer, "fine");
});
