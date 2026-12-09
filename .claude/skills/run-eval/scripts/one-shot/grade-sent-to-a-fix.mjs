// Grades each finding that the fix file sends to a fix against the closing review of 1 fix-from-review run: closed only where the closing review keeps no finding on any key of the entry, its own key or a key of its alsoAcceptedOn list.
// grade-one-shot.mjs grades the kept findings of the input review by their key alone, so it cannot see the same claim kept on the other key of the entry; this grade reads both.
// A kept finding is a result of the level warning without an accepted suppression, as grade-one-shot.mjs counts it, on its check or on any check it combines in rule_ids.
// Usage: node grade-sent-to-a-fix.mjs <closing review.sarif> <fix.json>
import fs from "node:fs";

const [sarifFile, fixFile] = process.argv.slice(2);
if (!sarifFile || !fixFile) {
  console.error("usage: node grade-sent-to-a-fix.mjs <closing review.sarif> <fix.json>");
  process.exit(2);
}

const KEPT_LEVEL = "warning";
const ACCEPTED_SUPPRESSION = "accepted";

const createFindingKey = (displayName, check) => `${check} ${displayName}`;

const isKept = result => result.level === KEPT_LEVEL && !(result.suppressions || []).some(suppression => suppression.status === ACCEPTED_SUPPRESSION);

const listKeysOfTheResult = result => [...new Set([result.properties.check, result.ruleId, ...(result.properties.rule_ids || [])].filter(Boolean).map(String))]
  .map(check => createFindingKey(String(result.properties.abstraction), check));

const results = JSON.parse(fs.readFileSync(sarifFile, "utf8")).runs.flatMap(run => run.results || []);
const keptKeys = new Set(results.filter(isKept).flatMap(listKeysOfTheResult));
const fixList = JSON.parse(fs.readFileSync(fixFile, "utf8"));
let leftCount = 0;
for (const entry of fixList) {
  const entryKeys = [entry, ...(entry.alsoAcceptedOn || [])].map(other => createFindingKey(other.displayName, other.check));
  const keptEntryKeys = entryKeys.filter(key => keptKeys.has(key));
  if (keptEntryKeys.length) leftCount += 1;
  console.log(`sent to a fix: ${entryKeys[0]}: ${keptEntryKeys.length ? `left, kept on ${keptEntryKeys.join(" and ")}` : `closed, no kept finding on ${entryKeys.join(" or ")}`}`);
}
console.log(`sent to a fix: closed ${fixList.length - leftCount} · left ${leftCount}`);
