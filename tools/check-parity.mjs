// T9.01 parity sweep. Links every Keep/Fix/Complete/Replace/New row of docs/FEATURE_PARITY_MATRIX.md to the
// implemented test cases (docs/TEST_CASES.md) that cover its acceptance criteria.
//   node tools/check-parity.mjs          fails if a row has no implemented test, or the column is stale
//   node tools/check-parity.mjs --write  (re)writes the "Verified by" column
import { readFileSync, writeFileSync } from "node:fs";

const MATRIX = new URL("../docs/FEATURE_PARITY_MATRIX.md", import.meta.url);
const CASES = new URL("../docs/TEST_CASES.md", import.meta.url);
const VERIFIED_CODES = ["Keep", "Fix", "Complete", "Replace", "New"];
const SHOWN = 6;

/** "F11-AC1…3, F2-AC4" → F11-AC1, F11-AC2, F11-AC3, F2-AC4. Also accepts "..." and "-" ranges. */
export function criteria(text) {
  const found = new Set();
  for (const m of text.matchAll(/F(\d+)-AC(\d+)(?:\s*(?:…|\.\.\.|–)\s*(?:F\d+-AC)?(\d+))?/g)) {
    const from = Number(m[2]);
    const to = m[3] ? Number(m[3]) : from;
    for (let n = from; n <= to; n++) found.add(`F${m[1]}-AC${n}`);
  }
  return found;
}

const cells = (line) => line.split("|").slice(1, -1).map((c) => c.trim());

// Implemented test cases: | TC-… | kind | description | ACs | Impl |
const tests = [];
for (const line of readFileSync(CASES, "utf8").split("\n")) {
  if (!/^\| TC-[A-Z0-9-]+ \|/.test(line)) continue;
  const [id, , , acs, impl] = cells(line);
  if (impl) tests.push({ id, acs: criteria(acs ?? ""), refs: (acs ?? "").split(/,\s*/).map((r) => r.trim()) });
}

const lines = readFileSync(MATRIX, "utf8").split("\n");
const problems = [];
let stale = false;
const out = lines.map((line, i) => {
  if (line.startsWith("| # | v1 behaviour |")) {
    return line.includes("Verified by") ? line : `${line} Verified by |`;
  }
  if (line.startsWith("|---") && lines[i - 1]?.startsWith("| # | v1 behaviour |")) {
    return lines[i - 1].includes("Verified by") ? line : `${line}---|`;
  }
  if (!/^\| P-\d+ \|/.test(line)) return line;
  const row = cells(line);
  const [id, , , decision, ref] = row;
  const code = /\*\*(\w+)\*\*/.exec(decision)?.[1];
  let verified = "—";
  if (VERIFIED_CODES.includes(code)) {
    const wanted = criteria(ref);
    // Rows that cite a document (ADR, Principles, ARCHITECTURE) match test cases citing the same reference.
    const ids = tests
      .filter((t) => (wanted.size > 0 ? [...t.acs].some((ac) => wanted.has(ac)) : t.refs.includes(ref)))
      .map((t) => t.id);
    if (ids.length === 0) problems.push(`${id} (${code}, ${ref || "no criteria"}) has no implemented test`);
    verified = ids.length > SHOWN ? `${ids.slice(0, SHOWN).join(", ")} +${ids.length - SHOWN}` : ids.join(", ") || "**gap**";
  }
  const next = `| ${[...row.slice(0, 5), verified].join(" | ")} |`;
  if (row[5] !== verified) stale = true;
  return next;
});

if (process.argv.includes("--write")) {
  writeFileSync(MATRIX, out.join("\n"));
  console.log("Verified by column written.");
} else if (stale) {
  problems.push("The Verified by column is stale: run node tools/check-parity.mjs --write");
}
if (problems.length > 0) {
  console.error(`Parity sweep: ${problems.length} problem(s)\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log("Parity sweep: every Keep/Fix/Complete/Replace/New row has an implemented test.");
