import { CasePart, Expectation, LineResult, LineVerdict } from "../../../../../plugins/laminar/evals/grade-document.mjs";
import { CheckState } from "../../../../../plugins/laminar/skills/review/scripts/checks/check-result/CheckState.mjs";

const ANY_FAILURE = "any";

const FEWEST_REPEATS_TO_COMPARE = 3;

const REPORTED_STATES = Object.freeze([CheckState.FAIL, CheckState.TO_CONSIDER]);

const PART_WORDS_BY_PART_MAP = Object.freeze({ [CasePart.REST]: "outside the held-out part, or in the tuning half of the code cases", [CasePart.HELD_OUT]: "in the held-out part, or in the confirming half of the code cases" });

const failureOf = caseLine => caseLine.failure ?? ANY_FAILURE;

const listRepeats = runs => [...new Set(runs.map(run => run.repeat))].sort((left, right) => left - right);

function countByTimes(keys) {
  const timesByKeyMap = new Map();
  for (const key of keys) timesByKeyMap.set(key, (timesByKeyMap.get(key) ?? 0) + 1);
  const times = [...timesByKeyMap.values()];
  return [...new Set(times)].sort().map(count => `${times.filter(each => each === count).length} in ${count}`).join(", ") || "none";
}

function countReasons(linesNotGraded) {
  const linesByReasonMap = Map.groupBy(linesNotGraded, ({ reason }) => reason);
  return [...linesByReasonMap].map(([reason, lines]) => `${lines.length} because ${reason}`).join("; ");
}

const listGradedLines = (runs, part, failure, expectation) => runs.flatMap(run => (run.grades ?? [])
  .filter(grade => grade.caseLine.part === part && failureOf(grade.caseLine) === failure && (grade.caseLine.expectation === Expectation.EXPECTED) === (expectation === Expectation.EXPECTED))
  .map(grade => ({ run, grade, key: `${run.document}\n${grade.caseLine.label}` })));

function formatLineSums(title, lines, verdict, repeats) {
  if (lines.length === 0) return `  ${title}: no line`;
  const perRepeat = repeats.map(repeat => {
    const ofTheRepeat = lines.filter(line => line.run.repeat === repeat);
    return `${ofTheRepeat.filter(line => line.grade.verdict === verdict).length}/${ofTheRepeat.length}`;
  });
  const agreement = countByTimes(lines.filter(line => line.grade.verdict === verdict).map(line => line.key));
  return `  ${title}: ${perRepeat.join(" ")} per repeat; lines by the repeats that agree: ${agreement}`;
}

function formatUnlistedSums(runs, failure, repeats) {
  const perRepeat = repeats.map(repeat => {
    const graded = runs.filter(run => run.repeat === repeat && run.grades !== undefined);
    const countOfTheFailure = field => graded.flatMap(run => run[field]).filter(entry => entry.failure === failure).length;
    return `${countOfTheFailure("unlistedFindings")}+${countOfTheFailure("unlistedConsiderations")}`;
  });
  return `  unlisted findings+questions per repeat: ${perRepeat.join(" ")}`;
}

function formatMissingPartSums(lines, repeats) {
  const perRepeat = repeats.map(repeat => {
    const ofTheRepeat = lines.filter(line => line.run.repeat === repeat);
    const found = ofTheRepeat.reduce((sum, line) => sum + line.grade.missingPartsFound, 0);
    return `${found}/${ofTheRepeat.reduce((sum, line) => sum + line.grade.caseLine.detailSets.length, 0)}`;
  });
  return `  missing parts found: ${perRepeat.join(" ")} per repeat`;
}

const listReportedPairs = (runs, failure) => runs.flatMap(run => run.results
  .filter(result => result.failure === failure && REPORTED_STATES.includes(result.state))
  .map(result => `${run.document}\n${result.target.ids.join(", ")}`));

function listSumsOfTheFailure(runs, failure, repeats) {
  const lines = [`failure ${failure}`];
  for (const part of Object.values(CasePart)) {
    const planted = listGradedLines(runs, part, failure, Expectation.EXPECTED);
    const clean = listGradedLines(runs, part, failure, Expectation.FORBIDDEN);
    if (planted.length + clean.length === 0) continue;
    lines.push(` ${PART_WORDS_BY_PART_MAP[part]}`);
    lines.push(formatLineSums("planted found", planted.filter(line => line.grade.caseLine.result === LineResult.FINDING), LineVerdict.KEPT, repeats));
    if (planted.some(line => line.grade.verdict === LineVerdict.WRONG_DETAILS)) lines.push(formatLineSums("planted found with wrong details", planted, LineVerdict.WRONG_DETAILS, repeats));
    if (planted.some(line => line.grade.verdict === LineVerdict.RIGHT_LIST_OTHER_SIDE)) lines.push(formatLineSums(`planted with ${LineVerdict.RIGHT_LIST_OTHER_SIDE}`, planted, LineVerdict.RIGHT_LIST_OTHER_SIDE, repeats));
    const withMissingParts = planted.filter(line => line.grade.missingPartsFound !== undefined);
    if (withMissingParts.length > 0) lines.push(formatMissingPartSums(withMissingParts, repeats));
    const questions = planted.filter(line => line.grade.caseLine.result === LineResult.TO_CONSIDER);
    if (questions.length > 0) lines.push(formatLineSums("expected questions found", questions, LineVerdict.KEPT, repeats));
    lines.push(formatLineSums("clean lines hit", clean, LineVerdict.HIT, repeats));
  }
  if (failure === ANY_FAILURE) return lines;
  lines.push(formatUnlistedSums(runs, failure, repeats));
  lines.push(`  reported pairs by the repeats that agree: ${countByTimes(listReportedPairs(runs, failure))}`);
  return lines;
}

export function formatTheRepeatSums(runs) {
  const repeats = listRepeats(runs);
  const documents = [...new Set(runs.map(run => run.document))];
  const thinDocuments = documents.filter(document => runs.filter(run => run.document === document).length < FEWEST_REPEATS_TO_COMPARE);
  const failures = [...new Set(runs.flatMap(run => [
    ...run.results.map(result => result.failure),
    ...(run.grades ?? []).map(grade => failureOf(grade.caseLine)),
  ]))].sort();
  const lines = [`${runs.length} run(s) of ${documents.length} document(s), repeats ${repeats.join(" ")}, ${runs.filter(run => run.grades !== undefined).length} graded`];
  const linesNotGraded = runs.flatMap(run => run.linesNotGraded ?? []);
  if (linesNotGraded.length > 0) lines.push(`${linesNotGraded.length} line(s) of the cases not graded:${countReasons(linesNotGraded)}`);
  if (thinDocuments.length > 0) lines.push(`NOTE  ${thinDocuments.length} document(s) hold fewer than ${FEWEST_REPEATS_TO_COMPARE} finished runs; compare no form on these sums`);
  for (const failure of failures) lines.push(...listSumsOfTheFailure(runs, failure, repeats));
  return lines.join("\n");
}
