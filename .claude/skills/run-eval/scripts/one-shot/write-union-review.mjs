// Writes the input of round 2 of 1 one-shot run at no model cost: the union of the 2 closing reviews of the same final tree as 1 review run folder the designer can read, and the decided list the run carries.
// The union keeps each result once by its finding key, the display name with the check, as review 1 holds it where both hold it, and notes its sources under unionSources in the properties of each SARIF result; review.md is review 1 with each item of review 2 that holds a key review 1 lacks added under its own track heading, every item numbered again in the order of the file; review-evidence.md is that of review 1 with the evidence blocks of review 2 it lacks added at its end; prepare.json, review-abstractions.json, code-graph.json and code-under-review come from review 1, because both reviews prepared the same tree.
// The decided list is the decided list of plan 1 of round 1, results/plans/1/decided-review.json, with the decided list of the case as round 1 had it, the decided.json of the input review for a fix-from-review run, each key once and only where the union holds it, because a key no finding holds stops the finish of the design; a reach stays out, because plan 1 of round 1 wrote each reach key as an entry of its own.
// The grader list, grader-decided.json, holds every decided entry of round 1, each key once: those 2 lists and the decided list the grader of round 1 read, decided-by-the-case.json of the case at the repositoryHead of round 1, given by --grader-case-decided; each entry names its list, the designer list where decided.json carries its key, else grader only, round 1, because a decision of round 1 holds in round 2 also where no finding of the union raises its key (decision of 2026-11-19).
// The list is checked against the union by the plugin's own checkDecidedListForm and resolveDecidedList before decided.json is written; on a defect the script stops with no decided.json and deletes nothing.
// Usage: node write-union-review.mjs <plugin root> <review 1 run folder> <review 2 run folder> <new input folder> [--decided-review <decided-review.json>] [--case-decided <decided.json>] [--grader-case-decided <decided-by-the-case.json>] [--label-1 <text>] [--label-2 <text>]
import fs from "node:fs";
import path from "node:path";

const USAGE = "usage: node write-union-review.mjs <plugin root> <review 1 run folder> <review 2 run folder> <new input folder> [--decided-review <decided-review.json>] [--case-decided <decided.json>] [--grader-case-decided <decided-by-the-case.json>] [--label-1 <text>] [--label-2 <text>]";
const [pluginRoot, firstFolder, secondFolder, inputFolder, ...optionArgs] = process.argv.slice(2);
if (!pluginRoot || !firstFolder || !secondFolder || !inputFolder) {
  console.error(USAGE);
  process.exit(2);
}

const stopWith = message => {
  console.error(`${message}; stop`);
  process.exit(1);
};

const readOptions = args => {
  const options = { decidedReview: null, caseDecided: null, graderCaseDecided: null, firstLabel: firstFolder, secondLabel: secondFolder };
  const optionNames = { "--decided-review": "decidedReview", "--case-decided": "caseDecided", "--grader-case-decided": "graderCaseDecided", "--label-1": "firstLabel", "--label-2": "secondLabel" };
  for (let at = 0; at < args.length; at += 2) {
    const name = optionNames[args[at]];
    if (!name || args[at + 1] === undefined) stopWith(`unknown option ${args[at]}\n${USAGE}`);

    options[name] = args[at + 1];
  }
  return options;
};

const options = readOptions(optionArgs);
const designScripts = path.join(pluginRoot, "skills/design/scripts");
const { readRunFolder, createFindingKey } = await import(path.join(designScripts, "round/RunFolder.mjs"));
const { checkDecidedListForm, resolveDecidedList, DecidedListStop } = await import(path.join(designScripts, "plan/DecidedList.mjs"));

// The list through which a decided entry of round 1 reaches the grade of round 2.
const GRADER_LISTS = Object.freeze({ DESIGNER: "designer list", GRADER_ONLY: "grader only, round 1" });

const SOURCES = Object.freeze({ FIRST: "review 1", SECOND: "review 2" });
const COPIED_FROM_THE_FIRST = Object.freeze(["prepare.json", "review-abstractions.json", "code-graph.json", "code-under-review"]);
const ITEM_HEAD = /^(\d+)\.((?: \[[^\]]*\])? (?:Application|Module|Class|Method|Variable|Abstraction)(?: .*)?)$/;
const TRACK_HEADING = /^## (.+)$/;
const PART_HEADING = /^### (.+)$/;
const ITEM_LINE = /^\s+\S/;
const TO_CONSIDER = "To consider";
const LIMITS = "Limits";
// The order in which the render prints the sections of review.md, so a track that review 1 lacks goes where the render would put it.
const TRACK_ORDER = Object.freeze(["Simplicity", "Design", "Correctness · Prevention", "Correctness · Detection", "Performance", TO_CONSIDER, "Decided by the design", "Decided, but changed since the decision", LIMITS]);
const ALREADY_COVERED = "Already covered";
const EVIDENCE_HEAD = /^\*\*`[^`]*`\*\* — \S+ `([^`]+)`/;
const EVIDENCE_SECTION_OF_THE_SECOND = "Kept only by the second closing review";

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const readResultsOfTheSarif = sarif => (sarif.runs || []).flatMap(run => run.results || []);

const readKeyOfTheResult = result => createFindingKey(String((result.properties || {}).abstraction || ""), String((result.properties || {}).check || result.ruleId || ""));

const readPrepareCounts = folder => JSON.stringify(readJson(path.join(folder, "prepare.json")).counts);

// The SARIF union: every result of review 1, then each result of review 2 whose key review 1 lacks, each with the reviews that hold its key; the rules of review 2 that review 1 lacks join the rules of the run.
const createUnionSarif = (firstSarif, secondSarif) => {
  const secondKeys = new Set(readResultsOfTheSarif(secondSarif).map(readKeyOfTheResult));
  const firstKeys = new Set(readResultsOfTheSarif(firstSarif).map(readKeyOfTheResult));
  const markTheSources = (result, sources) => ({ ...result, properties: { ...(result.properties || {}), unionSources: sources } });
  const firstResults = readResultsOfTheSarif(firstSarif).map(result => markTheSources(result, secondKeys.has(readKeyOfTheResult(result)) ? [SOURCES.FIRST, SOURCES.SECOND] : [SOURCES.FIRST]));
  const seenSecondKeys = new Set();
  const secondOnlyResults = [];
  for (const result of readResultsOfTheSarif(secondSarif)) {
    const key = readKeyOfTheResult(result);
    if (firstKeys.has(key) || seenSecondKeys.has(key)) continue;

    seenSecondKeys.add(key);
    secondOnlyResults.push(markTheSources(result, [SOURCES.SECOND]));
  }
  const union = structuredClone(firstSarif);
  const firstRun = union.runs[0];
  const driver = ((firstRun.tool || {}).driver) || {};
  const ruleIds = new Set((driver.rules || []).map(rule => String(rule.id)));
  const secondRules = (secondSarif.runs || []).flatMap(run => ((run.tool || {}).driver || {}).rules || []);
  driver.rules = [...(driver.rules || []), ...secondRules.filter(rule => !ruleIds.has(String(rule.id)))];
  firstRun.results = [...firstResults, ...secondOnlyResults];
  return { union, secondOnlyKeys: seenSecondKeys, bothKeys: [...firstKeys].filter(key => secondKeys.has(key)) };
};

// The item blocks of a review.md, each with its number, its lines, its track heading and its part heading: the head line and every indented line after it.
const listItemBlocks = lines => {
  const blocks = [];
  let track = "";
  let part = "";
  let block = null;
  for (const line of lines) {
    const trackHeading = TRACK_HEADING.exec(line);
    const partHeading = PART_HEADING.exec(line);
    const head = ITEM_HEAD.exec(line);
    if (trackHeading) [track, part] = [trackHeading[1], ""];
    if (partHeading) part = partHeading[1];
    if (head) {
      block = { number: Number(head[1]), lines: [line], track, part };
      blocks.push(block);
      continue;
    }
    if (block && ITEM_LINE.test(line)) {
      block.lines.push(line);
      continue;
    }
    block = null;
  }
  return blocks;
};

const findHeadingAt = (lines, heading, from = 0, to = lines.length) => {
  for (let at = from; at < to; at++) if (lines[at] === heading) return at;
  return -1;
};

const findTheNextTrackAt = (lines, from) => {
  for (let at = from; at < lines.length; at++) if (TRACK_HEADING.test(lines[at])) return at;
  return lines.length;
};

// The line before which a new track goes: the first track heading of review 1 that the render prints after it, else the end.
const findWhereTheTrackGoes = (lines, track) => {
  const order = TRACK_ORDER.indexOf(track);
  for (let at = 0; at < lines.length; at++) {
    const heading = TRACK_HEADING.exec(lines[at]);
    if (heading && order !== -1 && TRACK_ORDER.indexOf(heading[1]) > order) return at;
  }
  return findHeadingAt(lines, `## ${LIMITS}`) === -1 ? lines.length : findHeadingAt(lines, `## ${LIMITS}`);
};

// The line before which an item of the part goes inside its track: the end of the part where review 1 prints it, else a new part before the already covered list, else the end of the track.
const insertTheBlock = (lines, block) => {
  let trackAt = findHeadingAt(lines, `## ${block.track}`);
  if (trackAt === -1) {
    const at = findWhereTheTrackGoes(lines, block.track);
    lines.splice(at, 0, `## ${block.track}`, "");
    trackAt = at;
  }
  const trackEnd = findTheNextTrackAt(lines, trackAt + 1);
  if (!block.part) {
    lines.splice(trackEnd, 0, ...block.lines, "");
    return;
  }
  const partAt = findHeadingAt(lines, `### ${block.part}`, trackAt + 1, trackEnd);
  if (partAt === -1) {
    const coveredAt = findHeadingAt(lines, `### ${ALREADY_COVERED}`, trackAt + 1, trackEnd);
    lines.splice(coveredAt === -1 ? trackEnd : coveredAt, 0, `### ${block.part}`, "", ...block.lines, "");
    return;
  }
  let partEnd = trackEnd;
  for (let at = partAt + 1; at < trackEnd; at++) {
    if (PART_HEADING.test(lines[at])) {
      partEnd = at;
      break;
    }
  }
  lines.splice(partEnd, 0, ...block.lines, "");
};

const renumberTheItems = lines => {
  let number = 0;
  return lines.map(line => {
    const head = ITEM_HEAD.exec(line);
    if (!head) return line;

    number += 1;
    return `${number}.${head[2]}`;
  });
};

// review.md of the union: review 1, a line that names the union, and each item of review 2 that holds a key review 1 lacks; an item that also holds a key of review 1 is added whole and named in the warnings.
const createUnionReview = (firstText, secondText, secondRun, secondOnlyKeys, counts) => {
  const lines = firstText.replace(/\n+$/, "").split("\n");
  const keysOfItemMap = new Map(secondRun.items.map(item => [item.number, item.findings.map(finding => finding.findingKey)]));
  const added = [];
  const warnings = [];
  for (const block of listItemBlocks(secondText.split("\n"))) {
    const keys = keysOfItemMap.get(block.number) || [];
    if (!keys.some(key => secondOnlyKeys.has(key))) continue;

    const sharedKeys = keys.filter(key => !secondOnlyKeys.has(key));
    if (sharedKeys.length) warnings.push(`item ${block.number} of review 2 also holds ${sharedKeys.join(", ")} of review 1, and is added whole`);
    insertTheBlock(lines, block);
    added.push({ number: block.number, track: block.track, part: block.part, keys });
  }
  const unionLine = `**Union** · the findings of 2 closing reviews of the same tree, each finding key once: ${counts.both} in both, ${counts.firstOnly} only in review 1, ${counts.secondOnly} only in review 2 · review 1: ${options.firstLabel} · review 2: ${options.secondLabel}`;
  lines.splice(1, 0, "", unionLine);
  return { text: `${renumberTheItems(lines).join("\n").replace(/\n{3,}/g, "\n\n")}\n`, added, warnings };
};

// The evidence blocks of a review-evidence.md, each keyed by its display name with the check of its second line.
const listEvidenceBlocks = text => {
  const blocks = [];
  let block = null;
  for (const line of text.split("\n")) {
    const head = EVIDENCE_HEAD.exec(line);
    if (head) {
      block = { displayName: head[1], lines: [line] };
      blocks.push(block);
      continue;
    }
    if (!block) continue;
    if (TRACK_HEADING.test(line)) {
      block = null;
      continue;
    }
    if (block.lines.length === 1) block.check = line.split(" ")[0];
    block.lines.push(line);
  }
  return blocks.map(other => ({ ...other, key: createFindingKey(other.displayName, other.check || ""), text: other.lines.join("\n").replace(/\n+$/, "") }));
};

const createUnionEvidence = (firstText, secondText) => {
  const firstKeys = new Set(listEvidenceBlocks(firstText).map(block => block.key));
  const secondOnly = listEvidenceBlocks(secondText).filter(block => !firstKeys.has(block.key));
  if (!secondOnly.length) return { text: firstText, addedCount: 0 };

  return { text: `${firstText.replace(/\n+$/, "")}\n\n## ${EVIDENCE_SECTION_OF_THE_SECOND}\n\n${secondOnly.map(block => block.text).join("\n\n")}\n`, addedCount: secondOnly.length };
};

const createDecidedEntry = (entry, source) => ({
  displayName: entry.displayName,
  check: entry.check,
  reason: entry.reason,
  says: entry.says,
  ...(entry.decidedBy ? { decidedBy: entry.decidedBy } : {}),
  source,
});

const readDecidedReviewEntries = filePath => (filePath ? readJson(filePath).decided || [] : []);

const readCaseDecidedEntries = filePath => {
  if (!filePath) return [];

  const given = readJson(filePath);
  return Array.isArray(given) ? given : given.decided || [];
};

// The carried list: each key once, plan 1 of round 1 first, then the case; a key no result of the union holds is listed apart, because it would stop the finish of the design.
// The grader list holds every key once, those of the carried list as the designer list and every other one as grader only, round 1.
const createCarriedList = unionKeys => {
  const carried = [];
  const notRaised = [];
  const graderList = [];
  const seenKeys = new Set();
  const designerCandidates = [
    ...readDecidedReviewEntries(options.decidedReview).map(entry => createDecidedEntry(entry, "plan 1 of round 1")),
    ...readCaseDecidedEntries(options.caseDecided).map(entry => createDecidedEntry(entry, "the decided list of the case")),
  ];
  for (const entry of designerCandidates) {
    const key = createFindingKey(entry.displayName, entry.check);
    if (seenKeys.has(key)) continue;

    seenKeys.add(key);
    const isCarried = unionKeys.has(key);
    graderList.push({ ...entry, list: isCarried ? GRADER_LISTS.DESIGNER : GRADER_LISTS.GRADER_ONLY });
    if (isCarried) carried.push(entry);
    else notRaised.push(`${entry.check} ${entry.displayName} (${entry.source})`);
  }
  for (const entry of readCaseDecidedEntries(options.graderCaseDecided).map(given => createDecidedEntry(given, "the decided list the grader of round 1 read"))) {
    const key = createFindingKey(entry.displayName, entry.check);
    if (seenKeys.has(key)) continue;

    seenKeys.add(key);
    graderList.push({ ...entry, list: GRADER_LISTS.GRADER_ONLY });
  }
  return { carried, notRaised, graderList };
};

// The fixture path differs between 2 reviews of the same tree, because each review has its own run root, so it is left out of the comparison.
const FIXTURE_PATH = /"[^"]*\/repo(?=[/"])/g;

const readAbstractionsWithoutTheRunRoot = folder => {
  const abstractionsFile = path.join(folder, "review-abstractions.json");
  return fs.existsSync(abstractionsFile) ? fs.readFileSync(abstractionsFile, "utf8").replace(FIXTURE_PATH, "\"<fixture>") : "";
};

const copyTheSharedFiles = (unionFolder, warnings) => {
  for (const name of COPIED_FROM_THE_FIRST) {
    const source = path.join(firstFolder, name);
    if (fs.existsSync(source)) fs.cpSync(source, path.join(unionFolder, name), { recursive: true });
  }
  if (readPrepareCounts(firstFolder) !== readPrepareCounts(secondFolder)) warnings.push("the 2 reviews planned other counts in prepare.json, so they may not have reviewed the same tree");
  if (readAbstractionsWithoutTheRunRoot(firstFolder) !== readAbstractionsWithoutTheRunRoot(secondFolder)) warnings.push("review-abstractions.json differs between the 2 reviews beyond the path of the fixture; the union keeps that of review 1");
};

const listUnjoinedFindings = run => {
  const joined = new Set(run.items.flatMap(item => item.findings.map(finding => finding.findingKey)));
  return run.findings.filter(finding => !joined.has(finding.findingKey)).map(finding => `${finding.check} ${finding.displayName}`);
};

if (fs.existsSync(inputFolder)) stopWith(`${inputFolder} exists already`);
const firstSarif = readJson(path.join(firstFolder, "review.sarif"));
const secondSarif = readJson(path.join(secondFolder, "review.sarif"));
const secondRun = readRunFolder(secondFolder, false);
const { union, secondOnlyKeys, bothKeys } = createUnionSarif(firstSarif, secondSarif);
const firstOnlyCount = new Set(readResultsOfTheSarif(firstSarif).map(readKeyOfTheResult)).size - bothKeys.length;
const counts = { both: bothKeys.length, firstOnly: firstOnlyCount, secondOnly: secondOnlyKeys.size };
const review = createUnionReview(fs.readFileSync(path.join(firstFolder, "review.md"), "utf8"), fs.readFileSync(path.join(secondFolder, "review.md"), "utf8"), secondRun, secondOnlyKeys, counts);
const evidence = createUnionEvidence(fs.readFileSync(path.join(firstFolder, "review-evidence.md"), "utf8"), fs.readFileSync(path.join(secondFolder, "review-evidence.md"), "utf8"));

const unionFolder = path.join(inputFolder, "review");
fs.mkdirSync(unionFolder, { recursive: true });
copyTheSharedFiles(unionFolder, review.warnings);
fs.writeFileSync(path.join(unionFolder, "review.sarif"), `${JSON.stringify(union, null, 2)}\n`);
fs.writeFileSync(path.join(unionFolder, "review.md"), review.text);
fs.writeFileSync(path.join(unionFolder, "review-evidence.md"), evidence.text);

const unionRun = readRunFolder(unionFolder, false);
const unionKeys = new Set([...unionRun.findings, ...unionRun.decidedFindings, ...(unionRun.changedSinceFindings || [])].map(finding => finding.findingKey));
const { carried, notRaised, graderList } = createCarriedList(unionKeys);
let resolved;
try {
  resolved = resolveDecidedList(checkDecidedListForm(carried), unionRun);
} catch (error) {
  if (!(error instanceof DecidedListStop)) throw error;
  stopWith(`${error.message}\nno decided.json was written; remove ${path.resolve(inputFolder)} by its full literal path before a new try`);
}
if (resolved.defects.length) {
  for (const defect of resolved.defects) console.error(`defect\t${defect.code}\t${defect.name}\t${defect.sentence}`);
  stopWith(`the carried decided list holds ${resolved.defects.length} defect(s) against the union, so no decided.json was written; remove ${path.resolve(inputFolder)} by its full literal path before a new try`);
}
fs.writeFileSync(path.join(inputFolder, "decided.json"), `${JSON.stringify(carried, null, 2)}\n`);
fs.writeFileSync(path.join(inputFolder, "grader-decided.json"), `${JSON.stringify(graderList, null, 2)}\n`);

const changedSinceKeys = new Set((unionRun.changedSinceFindings || []).map(finding => finding.findingKey));
const unjoined = listUnjoinedFindings(unionRun);
const unionRecord = {
  review1: options.firstLabel,
  review2: options.secondLabel,
  counts,
  addedItemsOfReview2: review.added,
  addedEvidenceBlocksOfReview2: evidence.addedCount,
  findings: unionRun.findings.map(finding => ({ check: finding.check, displayName: finding.displayName, scale: finding.scale, toConsider: finding.toConsider })),
  findingsJoinedToNoItem: unjoined,
  carried: carried.length,
  carriedOnChangedSince: carried.filter(entry => changedSinceKeys.has(createFindingKey(entry.displayName, entry.check))).map(entry => `${entry.check} ${entry.displayName}`),
  notCarriedNotRaised: notRaised,
  graderOnly: graderList.filter(entry => entry.list === GRADER_LISTS.GRADER_ONLY).length,
  notRefreshedLines: resolved.notRefreshedLines.length,
  warnings: review.warnings,
};
fs.writeFileSync(path.join(inputFolder, "union.json"), `${JSON.stringify(unionRecord, null, 2)}\n`);

console.log(`union review: ${counts.both} key(s) in both, ${counts.firstOnly} only in review 1, ${counts.secondOnly} only in review 2; ${unionRun.items.length} item(s), ${review.added.length} added from review 2, ${evidence.addedCount} evidence block(s) added; ${unionRun.findings.length} finding(s) open, ${unionRun.decidedFindings.length} decided, ${(unionRun.changedSinceFindings || []).length} decided but changed since`);
console.log(`decided list: ${carried.length} carried, of them ${unionRecord.carriedOnChangedSince.length} on a result decided but changed since; ${notRaised.length} not carried, because neither review holds the key; 0 defects by resolveDecidedList`);
console.log(`grader list: ${graderList.length} key(s) of round 1, ${carried.length} through the designer list, ${unionRecord.graderOnly} grader only, round 1`);
for (const line of unjoined) console.log(`joined to no item: ${line}`);
for (const warning of review.warnings) console.log(`warning: ${warning}`);
console.log(`written: ${unionFolder}, ${path.join(inputFolder, "decided.json")}, ${path.join(inputFolder, "grader-decided.json")}, ${path.join(inputFolder, "union.json")}`);
