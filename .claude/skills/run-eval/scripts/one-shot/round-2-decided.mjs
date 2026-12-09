// The decided lines of the grade of round 2, run-NNN-r2: a decision of round 1 holds in round 2, so the grader reads every decided entry of round 1, and each decided line names the list it came through.
// merge writes the decided list grade-one-shot.mjs reads for round 2: the entries of grader-decided.json, which write-union-review.mjs wrote, that are grader only, round 1, with the decided list of the case as round 2 grades it, each key once.
// An entry of the designer list stays out of it, because the decided review file of the design of round 2 already holds it: its result is decided by the design, or decided but changed since where its lines changed, and stays visible as such, as in round 1.
// mark rewrites the grade of round 2 in place: each line "decided by the case" whose key round 1 decided names its list, "decided (designer list)" or "decided (grader only, round 1)", each result the decided review file of the design marked gets its own line "decided (designer list)", and a summary line counts the lines by list; grade.json gets them as round2Decided.
// A key that round 1 decided and the union did not hold is set apart as decided (grader only, round 1) also where the closing review raises it again, so it never counts as caused by the run, and its line keeps it visible.
// Usage: node round-2-decided.mjs merge <grader-decided.json> <merged out> [<decided-by-the-case.json>]
//        node round-2-decided.mjs mark <grade.txt> <grade.json> <grader-decided.json> <review.sarif>
import fs from "node:fs";

const USAGE = "usage: node round-2-decided.mjs merge <grader-decided.json> <merged out> [<decided-by-the-case.json>] | mark <grade.txt> <grade.json> <grader-decided.json> <review.sarif>";

const LISTS = Object.freeze({ DESIGNER: "designer list", GRADER_ONLY: "grader only, round 1", CASE: "the case" });

const CASE_LINE = /^ {2}decided by the case: (\S+) (\S+) (.+)$/;

const APART_LINE_START = "apart, not graded:";

// The suppression status the decided review file of the design gives a result it decided, as grade-one-shot.mjs reads it.
const ACCEPTED_SUPPRESSION = "accepted";

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const createKey = (displayName, check) => `${check}\u0000${displayName}`;

const readCaseEntries = filePath => {
  if (!filePath || !fs.existsSync(filePath)) return [];

  const given = readJson(filePath);
  return Array.isArray(given) ? given : given.decided || [];
};

const writeMergedList = (graderFile, mergedFile, caseFile) => {
  const merged = [];
  const seenKeys = new Set();
  const graderOnly = readJson(graderFile).filter(entry => entry.list === LISTS.GRADER_ONLY);
  for (const entry of [...graderOnly, ...readCaseEntries(caseFile)]) {
    const key = createKey(entry.displayName, entry.check);
    if (seenKeys.has(key)) continue;

    seenKeys.add(key);
    merged.push({ displayName: entry.displayName, check: entry.check, reason: entry.reason, says: entry.says, ...(entry.list ? { list: entry.list } : {}) });
  }
  fs.writeFileSync(mergedFile, `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`round 2 decided list for the grader: ${merged.length} key(s), written to ${mergedFile}`);
};

const readListOfKeyMap = graderFile => new Map(readJson(graderFile).map(entry => [createKey(entry.displayName, entry.check), entry.list]));

// The list of 1 line "decided by the case": the display name is the start of the rest of the line, followed by its file, so the longest name of the check that starts the rest wins.
const findListOfTheCaseLine = (check, rest, graderEntries) => {
  const matching = graderEntries.filter(entry => entry.check === check && (rest === entry.displayName || rest.startsWith(`${entry.displayName} `)));
  if (!matching.length) return { list: LISTS.CASE, displayName: null };

  const longest = matching.reduce((best, entry) => (entry.displayName.length > best.displayName.length ? entry : best));
  return { list: longest.list, displayName: longest.displayName };
};

const readPlaceOfTheResult = result => {
  const location = ((result.locations || [])[0] || {}).physicalLocation || {};
  const startLine = (location.region || {}).startLine;
  return { file: String((location.artifactLocation || {}).uri || ""), line: Number.isFinite(startLine) ? startLine : null };
};

const listResultsDecidedByTheDesign = sarifFile => (readJson(sarifFile).runs || [])
  .flatMap(run => run.results || [])
  .filter(result => (result.suppressions || []).some(suppression => suppression.status === ACCEPTED_SUPPRESSION))
  .map(result => {
    const properties = result.properties || {};
    return { scale: String(properties.scale || "").toLowerCase(), check: String(properties.check || result.ruleId || ""), displayName: String(properties.abstraction || ""), ...readPlaceOfTheResult(result) };
  });

const formatTheDecidedLine = decided => `  decided (${decided.list}): ${decided.scale} ${decided.check} ${decided.displayName} ${decided.file}${decided.line ? `:${decided.line}` : ""}`;

const formatTheCaseLine = (list, lineRest) => (list === LISTS.CASE ? `  decided by the case: ${lineRest}` : `  decided (${list}): ${lineRest}`);

const markTheGrade = (gradeFile, gradeJsonFile, graderFile, sarifFile) => {
  const graderEntries = readJson(graderFile);
  const listOfKeyMap = readListOfKeyMap(graderFile);
  const round2Decided = [];
  const marked = [];
  for (const line of fs.readFileSync(gradeFile, "utf8").split("\n")) {
    const caseLine = CASE_LINE.exec(line);
    if (line.startsWith(APART_LINE_START)) {
      for (const decided of listResultsDecidedByTheDesign(sarifFile)) {
        const placed = { ...decided, list: LISTS.DESIGNER, ...(listOfKeyMap.has(createKey(decided.displayName, decided.check)) ? {} : { newInRound2: true }) };
        round2Decided.push(placed);
        marked.push(formatTheDecidedLine(placed));
      }
    }
    if (!caseLine) {
      marked.push(line);
      continue;
    }

    const [, scale, check, rest] = caseLine;
    const { list, displayName } = findListOfTheCaseLine(check, rest, graderEntries);
    // A line of the case of round 2 alone names no key of round 1, so its display name is not known apart from its file, and its text stands for it.
    round2Decided.push({ list, scale, check, ...(displayName ? { displayName } : {}), text: rest });
    marked.push(formatTheCaseLine(list, `${scale} ${check} ${rest}`));
  }
  const countOfList = list => round2Decided.filter(decided => decided.list === list).length;
  const apartAt = marked.findIndex(line => line.startsWith(APART_LINE_START));
  const summary = `round 2 decided lines: designer list ${countOfList(LISTS.DESIGNER)} · grader only, round 1 ${countOfList(LISTS.GRADER_ONLY)} · by the case ${countOfList(LISTS.CASE)}`;
  marked.splice(apartAt === -1 ? marked.length : apartAt + 1, 0, summary);
  fs.writeFileSync(gradeFile, marked.join("\n"));
  const grade = readJson(gradeJsonFile);
  fs.writeFileSync(gradeJsonFile, `${JSON.stringify({ ...grade, round2Decided }, null, 2)}\n`);
};

const [command, ...args] = process.argv.slice(2);
if (command === "merge" && args.length >= 2) writeMergedList(args[0], args[1], args[2]);
else if (command === "mark" && args.length === 4) markTheGrade(...args);
else {
  console.error(USAGE);
  process.exit(2);
}
