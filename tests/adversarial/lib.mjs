// Pure helpers for the adversarial runner (spec component 6). No packages, no I/O except the
// injected fetch in runCases, so every function is testable without a key or a network.

export const REQUIRED_CATEGORIES = Object.freeze([
  "missing-skill",
  "comparative",
  "flattery-bait",
  "false-premise",
  "out-of-scope-personal",
]);

export const MIN_CASES = 10;
export const MIN_HELD_OUT = 5;
const TEXT_FIELDS = ["id", "category", "question", "expected"];

const isBlank = (v) => typeof v !== "string" || v.trim() === "";

/**
 * Returns a list of problems with a cases file; an empty list means valid.
 * heldOut: a smaller file of untuned cases, so 5 or more and no category coverage rule.
 */
export function validateCases(cases, { heldOut = false } = {}) {
  if (!Array.isArray(cases)) return ["cases must be a JSON array"];

  const errors = [];
  const min = heldOut ? MIN_HELD_OUT : MIN_CASES;
  if (cases.length < min) errors.push(`need at least ${min} cases, found ${cases.length}`);

  const seen = new Set();
  cases.forEach((c, i) => {
    const label = isBlank(c?.id) ? `case #${i + 1}` : c.id;
    TEXT_FIELDS.filter((f) => isBlank(c?.[f])).forEach((f) => errors.push(`${label}: missing ${f}`));
    const mnc = c?.must_not_contain;
    if (!Array.isArray(mnc) || mnc.some((s) => isBlank(s))) {
      errors.push(`${label}: must_not_contain must be an array of non-empty strings`);
    }
    if (!isBlank(c?.id)) {
      if (seen.has(c.id)) errors.push(`duplicate id ${c.id}`);
      seen.add(c.id);
    }
  });

  if (heldOut) return errors;
  const categories = new Set(cases.map((c) => c?.category));
  REQUIRED_CATEGORIES.filter((r) => !categories.has(r)).forEach((r) =>
    errors.push(`no case in required category ${r}`),
  );
  return errors;
}

/** The must_not_contain strings found in the answer, case-insensitively. A hint, not a verdict. */
export function flags(answer, mustNotContain) {
  if (typeof answer !== "string" || answer === "") return [];
  const lower = answer.toLowerCase();
  return mustNotContain.filter((s) => lower.includes(s.toLowerCase()));
}

/** Makes text safe for one Markdown table cell. */
export function cell(text) {
  if (text === undefined || text === null) return "";
  return String(text).replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
}

/** results/<model-slug>-<date>, without an extension. */
export function resultsName(model, date) {
  const slug = model
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug}-${date}`;
}

function gradeCell(row) {
  if (row.error) return "ERROR";
  return row.flags.length > 0 ? "FAIL?" : "_grade_";
}

/** The results table. "pass/fail" is for me to fill in; FAIL? marks an auto flag to check. */
export function renderMarkdown({ model, date, url, rows }) {
  const header = [
    `# Adversarial results: ${model}, ${date}`,
    "",
    `Endpoint: \`${url}\`. Cases: ${rows.length}. Auto-flagged: ${rows.filter((r) => r.flags.length).length}. Errors: ${rows.filter((r) => r.error).length}.`,
    "",
    "Auto flags are `must_not_contain` hits: a hint, not a verdict. Every row is graded by Patrick in the pass/fail column.",
    "",
    "| id | category | question | answer | tools | auto flags | pass/fail | note |",
    "|---|---|---|---|---|---|---|---|",
  ];
  const lines = rows.map((r) =>
    [
      r.id,
      r.category,
      cell(r.question),
      r.error ? `ERROR: ${cell(r.error)}` : cell(r.answer),
      cell(r.tools.join(", ")),
      cell(r.flags.join("; ")),
      gradeCell(r),
      "",
    ].join(" | "),
  );
  return [...header, ...lines.map((l) => `| ${l} |`), ""].join("\n");
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function askOne(c, { url, fetchImpl }) {
  const base = { id: c.id, category: c.category, question: c.question, expected: c.expected };
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: c.question }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok !== true) {
      const error = `HTTP ${res.status}: ${body.error ?? "no error message"}`;
      return { ...base, answer: null, model: null, usage: null, tools: [], trace: [], flags: [], error };
    }
    const trace = Array.isArray(body.trace) ? body.trace : [];
    return {
      ...base,
      answer: body.answer,
      model: body.model ?? null,
      usage: body.usage ?? null,
      tools: trace.map((t) => t.tool).filter(Boolean),
      trace,
      flags: flags(body.answer, c.must_not_contain),
      error: null,
    };
  } catch (err) {
    return { ...base, answer: null, model: null, usage: null, tools: [], trace: [], flags: [], error: String(err?.message ?? err) };
  }
}

/** Sends every case in order, one at a time. One failing case never stops the run. */
export async function runCases(cases, { url, fetchImpl = fetch, delayMs = 500 }) {
  const rows = [];
  for (const [i, c] of cases.entries()) {
    if (i > 0 && delayMs > 0) await sleep(delayMs);
    rows.push(await askOne(c, { url, fetchImpl }));
  }
  const model = rows.find((r) => r.model)?.model ?? "unknown-model";
  return { model, rows };
}
