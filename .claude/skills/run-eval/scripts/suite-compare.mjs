import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const USAGE = "usage: node suite-compare.mjs --old <suite folder> --new <suite folder> [--rep <name>] [--repository <root>] [--cases <cases folder>] [--fail-on-new-failure]";
const CODE_UNDER_REVIEW = "code-under-review";
const REVIEW_FILE = "review.md";
const EXPECTED_FILE = "expected.md";
const CASE_MAP_FILE = "case-map.json";
const MUST_NOT_APPEAR = "Must not appear";
const ALLOWED_TOTAL_DIFFERENCE = 3;
const HEAD_LENGTH_LIMIT = 72;

const KIND_WORD = "Application|Module|Class|Method|Variable";
const MUST_NOT_LINE = new RegExp(`^(${KIND_WORD})\\s+\`([^\`]+)\`(?:\\s+(?:used bare\\s+)?in\\s+\`([^\`]+)\`)?,\\s*([^,]+?)(?:,\\s*also in\\s+(\`[^,]+\`))?(?:,\\s*because\\s+.+?)?\\.?\\s*$`);
const NAMED_ABSTRACTION = new RegExp(`^(${KIND_WORD})\\s+\`([^\`]+)\`(?:\\s+(?:used bare\\s+)?in\\s+\`([^\`]+)\`)?$`);
const LIMITED_LINE = /^(.+?),\s*([^,]+?),\s*at most\s+(\d+)\s+at\s+(High|Moderate|Low)\s+confidence(?:,\s*because\s+.+?)?\.?\s*$/i;
const ABSTRACTION_SEPARATOR = new RegExp(`\\s+or\\s+(?=(?:${KIND_WORD})\\s+\`)`);
const ANY_OTHER_LINE = /^Any other (finding|consideration)/;
const BACKTICKED_NAME = /`([^`]+)`/g;
const GRADED_LINE = /^(PASS|FAIL)\s+(.+?) — (.+)$/;
const LIMITED_HEAD = /, at most \d+ at (high|moderate|low) confidence$/;
const LIMITED_COUNT = /^(\d+) finding\(s\) raised$/;
const NOT_FOUND_ENDINGS = ["no finding raised", "nothing raised under To consider"];
const OTHER_FINDING_ENDING = /^raised(?: under To consider)?, and the case allows no other/;
const KIND_BY_SCALE = { APPLICATION: "application", SYSTEM: "module", MODULE: "module", CLASS: "class", METHOD: "method", VARIABLE: "variable" };

const collapsed = given => String(given || "").replace(/\s+/g, " ").trim();
const sameText = (left, right) => collapsed(left).toLowerCase() === collapsed(right).toLowerCase();
const canonicalOf = item => (item.enclosing ? `${item.enclosing}#${item.name}` : item.name);
const shortened = given => (given.length > HEAD_LENGTH_LIMIT ? `${given.slice(0, HEAD_LENGTH_LIMIT - 3)}...` : given);
const gradeHeadOf = item => shortened(`${item.kind} ${item.name}${item.enclosing ? ` in ${item.enclosing}` : ""}`);
const backtickedNamesIn = text => [...String(text || "").matchAll(BACKTICKED_NAME)].map(found => found[1]);
const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

function optionsOf(words) {
  const options = { failOnNewFailure: false };
  for (let index = 0; index < words.length; index++) {
    const word = words[index];
    if (word === "--fail-on-new-failure") { options.failOnNewFailure = true; continue; }
    const value = words[index + 1];
    if (!word.startsWith("--") || value === undefined) stopWithUsage();
    options[word.slice(2)] = value;
    index++;
  }
  if (!options.old || !options.new) stopWithUsage();
  options.repository = path.resolve(options.repository || process.cwd());
  options.cases = path.resolve(options.cases || path.join(options.repository, "plugins/laminar/evals/review"));
  return options;
}

function stopWithUsage() {
  console.error(USAGE);
  process.exit(2);
}

const subfoldersOf = folder => (fs.existsSync(folder) ? fs.readdirSync(folder, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort() : []);

const caseNamesIn = casesFolder => subfoldersOf(casesFolder).filter(name => fs.existsSync(path.join(casesFolder, name, EXPECTED_FILE)));

function repetitionFoldersOf(suiteFolder) {
  const runs = path.join(suiteFolder, "runs");
  const repetitions = subfoldersOf(runs).filter(name => name.startsWith("rep-")).map(name => path.join(runs, name));
  return repetitions.length ? repetitions : [suiteFolder];
}

// The case folder of each case name from case-map.json of a suite that names its run folders case-NN; a suite with no map names them by case.
function readCaseFoldersMap(root) {
  const mapFile = path.join(root, CASE_MAP_FILE);
  if (!fs.existsSync(mapFile)) return new Map();

  return new Map(Object.entries(readJson(mapFile)).map(([caseFolder, caseName]) => [caseName, caseFolder]));
}

function suiteOf(folder, wantedRepetition) {
  const root = path.resolve(folder);
  const repetitions = repetitionFoldersOf(root);
  const compared = wantedRepetition ? repetitions.find(held => path.basename(held) === wantedRepetition) : repetitions[0];
  if (!compared) { console.error(`no repetition ${wantedRepetition} in ${root}`); process.exit(2); }
  return { name: path.basename(root), root, repetitions, compared, caseFoldersMap: readCaseFoldersMap(root) };
}

const getRunFolder = (suite, repetition, caseName) => path.join(repetition, suite.caseFoldersMap.get(caseName) || caseName);

function linesOfSection(text, heading) {
  const lines = String(text).split(/\r?\n/);
  const start = lines.findIndex(line => line.trim() === `## ${heading}`);
  if (start < 0) return [];
  const after = lines.slice(start + 1).findIndex(line => line.startsWith("## "));
  return lines.slice(start + 1, after < 0 ? lines.length : start + 1 + after).map(collapsed).filter(Boolean);
}

function forbiddenItemsOf(expectation) {
  const lines = linesOfSection(expectation, MUST_NOT_APPEAR).filter(line => !ANY_OTHER_LINE.test(line));
  const mustNot = [];
  const limited = [];
  for (const line of lines) {
    const limitedLine = LIMITED_LINE.exec(line);
    if (limitedLine) {
      const abstractions = limitedLine[1].split(ABSTRACTION_SEPARATOR).map(collapsed).map(one => NAMED_ABSTRACTION.exec(one)).filter(Boolean)
        .map(found => ({ kind: found[1], name: found[2], enclosing: found[3] || "" }));
      const lead = collapsed(limitedLine[2]);
      const head = `${abstractions.map(gradeHeadOf).join(" or ")}, ${lead}, at most ${limitedLine[3]} at ${limitedLine[4].toLowerCase()} confidence`;
      limited.push({ head, lead, abstractions });
      continue;
    }
    const found = MUST_NOT_LINE.exec(line);
    if (!found) continue;
    const abstraction = { kind: found[1], name: found[2], enclosing: found[3] || "" };
    const lead = collapsed(found[4]);
    const alsoIn = backtickedNamesIn(found[5]);
    const head = `${gradeHeadOf(abstraction)}, ${lead}${alsoIn.length ? `, also in ${alsoIn.join(", ")}` : ""}`;
    mustNot.push({ head, lead, abstractions: [abstraction] });
  }
  return [...mustNot, ...limited];
}

function gradeRun(grader, caseFolder, runFolder) {
  const reviewFile = path.join(runFolder, REVIEW_FILE);
  if (!fs.existsSync(reviewFile)) return { status: "no run" };
  const graded = spawnSync("node", [grader, caseFolder, reviewFile], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (graded.status !== 0 && graded.status !== 1) return { status: "grade error" };
  return { status: graded.status === 0 ? "pass" : "fail", ...resultsOfGradeOutput(graded.stdout) };
}

function resultsOfGradeOutput(output) {
  const expected = new Map();
  const forbidden = new Map();
  const others = new Set();
  for (const line of output.split("\n")) {
    const graded = GRADED_LINE.exec(line);
    if (!graded) continue;
    const [, verdict, head, ending] = graded;
    const passed = verdict === "PASS";
    if (head.startsWith("Any other ")) continue;
    if (OTHER_FINDING_ENDING.test(ending)) { others.add(head); continue; }
    if (ending === "no forbidden finding raised" || ending.endsWith("forbidden finding(s) raised")) { forbidden.set(head, { raised: !passed, failed: !passed }); continue; }
    if (LIMITED_HEAD.test(head)) {
      const counted = LIMITED_COUNT.exec(ending);
      forbidden.set(head, { raised: counted ? Number(counted[1]) > 0 : true, failed: !passed });
      continue;
    }
    expected.set(head, { passed, found: !NOT_FOUND_ENDINGS.includes(ending) });
  }
  return { expected, forbidden, others };
}

function checkIdNamedBy(lead, checkWords) {
  for (const part of [collapsed(lead), ...String(lead).split(/\s+\/\s+/).map(collapsed)]) {
    const rule = checkWords.find(held => [held.lead, held.check, held.id].some(name => sameText(name, part)));
    if (rule) return rule.id;
  }
  return null;
}

function groupedNamesIn(name) {
  const names = String(name || "").split(/,\s*/).filter(Boolean);
  return names.length > 1 ? names : [];
}

function displayNamesOf(displayName) {
  const [first, ...rest] = String(displayName || "").split(/,\s*/);
  const owner = first.includes("#") ? first.slice(0, first.indexOf("#") + 1) : "";
  return [displayName, first, ...rest.map(name => `${owner}${name}`)].filter(Boolean);
}

function aliasesOf(abstraction) {
  const names = new Set([abstraction.displayName, abstraction.name]);
  if (abstraction.enclosingTypeName) {
    names.add(`${abstraction.enclosingTypeName}#${abstraction.name}`);
    names.add(`${abstraction.enclosingTypeName}.${abstraction.name}`);
  }
  if (abstraction.usedIn) names.add(`${abstraction.usedIn}#${abstraction.displayName}`);
  for (const groupedName of groupedNamesIn(abstraction.name)) names.add(abstraction.enclosingTypeName ? `${abstraction.enclosingTypeName}#${groupedName}` : groupedName);
  return [...names].filter(Boolean);
}

function abstractionsByIdOf(runFolder) {
  const file = path.join(runFolder, "review-abstractions.json");
  const byId = new Map();
  if (!fs.existsSync(file)) return byId;
  const addWithChildren = abstraction => {
    byId.set(abstraction.id, { kind: KIND_BY_SCALE[abstraction.scale] || String(abstraction.scale).toLowerCase(), aliases: aliasesOf(abstraction) });
    (abstraction.children || []).forEach(addWithChildren);
  };
  readJson(file).abstractions.forEach(addWithChildren);
  return byId;
}

function askedQuestionsOf(runFolder) {
  const prepareFile = path.join(runFolder, "prepare.json");
  if (!fs.existsSync(prepareFile)) return null;
  const prepared = readJson(prepareFile);
  const byId = abstractionsByIdOf(runFolder);
  const judged = (prepared.codeUnderReview || []).map(held => {
    const file = path.join(runFolder, CODE_UNDER_REVIEW, `${held.id}-${held.judgeType}.md`);
    return {
      checks: (held.checks || []).map(check => check.id),
      displayNames: displayNamesOf(held.displayName),
      members: (held.abstractionIds || [held.abstractionId]).map(id => byId.get(id)).filter(Boolean),
      text: fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "",
    };
  });
  const settled = (prepared.scriptFindings || []).map(held => ({
    checks: [held.finding?.check],
    displayNames: displayNamesOf(held.codeUnderReview?.displayName),
    members: [byId.get(held.codeUnderReview?.abstractionId)].filter(Boolean),
    text: "",
  }));
  return [...judged, ...settled];
}

const mentionsTheName = (text, canonical) => [`\`${canonical}\``, `${canonical} `, `${canonical}\n`, `${canonical}(`].some(form => text.includes(form));

function isAskedAbout(abstraction, checkId, questions) {
  const wanted = new Set([canonicalOf(abstraction), abstraction.enclosing ? `${abstraction.name} in ${abstraction.enclosing}` : abstraction.name]);
  return questions.filter(question => question.checks.includes(checkId)).some(question => question.displayNames.some(name => wanted.has(name))
    || question.members.some(member => member.kind === abstraction.kind.toLowerCase() && member.aliases.some(alias => wanted.has(alias)))
    || mentionsTheName(question.text, canonicalOf(abstraction)));
}

function questionsOfEveryRun(suites, caseName) {
  const questionLists = suites.flatMap(suite => suite.repetitions.map(repetition => askedQuestionsOf(getRunFolder(suite, repetition, caseName)))).filter(Boolean);
  return questionLists.length ? questionLists.flat() : null;
}

function deadForbiddenLinesOf(caseName, expectation, gradesOfEveryRun, suites, checkWords) {
  const graded = gradesOfEveryRun.filter(grade => grade.forbidden);
  if (!graded.length) return [];
  const neverRaised = forbiddenItemsOf(expectation).filter(item => graded.every(grade => !grade.forbidden.get(item.head)?.raised));
  if (!neverRaised.length) return [];
  const questions = questionsOfEveryRun(suites, caseName);
  return neverRaised.flatMap(item => {
    const checkId = checkIdNamedBy(item.lead, checkWords);
    if (!checkId) return [{ caseName, head: item.head, reason: `never raised, and the lead word "${item.lead}" names no check` }];
    if (!questions) return [{ caseName, head: item.head, reason: "never raised; no prepared run tells whether a judge is asked" }];
    if (item.abstractions.some(abstraction => isAskedAbout(abstraction, checkId, questions))) return [];
    return [{ caseName, head: item.head, reason: `never raised, and no code under review asks ${checkId} about it` }];
  });
}

const RUN_FOLDER_FORMS = [
  [/laminar-review-[a-z]+-[0-9a-f]{4,}/g, "laminar-review-<HEX>"],
  [/\b[0-9a-f]{12}\b/g, "<COMMIT>"],
];

const UNIT_FILE = /^(U\d+)-(.*)$/;

function codeUnderReviewTextsOf(runFolder, suiteRoot) {
  const folder = path.join(runFolder, CODE_UNDER_REVIEW);
  if (!fs.existsSync(folder)) return null;
  // The fixture folder is named by the case or case-NN, as the run folder is, so 2 suites of the 2 forms compare equal.
  const fixture = path.join(suiteRoot, "fixtures", path.basename(runFolder));
  const texts = new Map();
  for (const name of fs.readdirSync(folder).sort()) {
    const unit = UNIT_FILE.exec(name);
    const raw = fs.readFileSync(path.join(folder, name), "utf8");
    const firstLine = raw.split("\n", 1)[0];
    const title = unit && firstLine.startsWith(`### ${unit[1]} `) ? firstLine.slice(`### ${unit[1]} `.length) : "";
    const key = unit ? `${unit[2]} ${title}` : name;
    const withoutOwnUnit = unit ? raw.replace(new RegExp(`\\b${unit[1]}\\b`, "g"), "U#") : raw;
    const withoutRunFolder = withoutOwnUnit.split(runFolder).join("<run>").split(fixture).join("<fixture>").split(suiteRoot).join("<suite>");
    texts.set(key, RUN_FOLDER_FORMS.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), withoutRunFolder));
  }
  return texts;
}

function codeUnderReviewChangeOf(caseName, oldSuite, newSuite) {
  const oldTexts = codeUnderReviewTextsOf(getRunFolder(oldSuite, oldSuite.compared, caseName), oldSuite.root);
  const newTexts = codeUnderReviewTextsOf(getRunFolder(newSuite, newSuite.compared, caseName), newSuite.root);
  if (!oldTexts || !newTexts) return "unknown";
  const keys = new Set([...oldTexts.keys(), ...newTexts.keys()]);
  const changed = [...keys].filter(key => oldTexts.get(key) !== newTexts.get(key)).length;
  return changed ? `changed (${changed} file(s))` : "same";
}

function differencesOf(oldGrade, newGrade) {
  const bothGraded = oldGrade.expected && newGrade.expected;
  if (!bothGraded) return { newlyFailingExpected: [], newlyPassingExpected: [], newForbidden: [], stoppedExpected: [], stoppedForbidden: [] };
  const expectedHeads = [...new Set([...oldGrade.expected.keys(), ...newGrade.expected.keys()])];
  const forbiddenHeads = [...new Set([...oldGrade.forbidden.keys(), ...newGrade.forbidden.keys()])];
  const was = (map, head, field) => Boolean(map.get(head)?.[field]);
  return {
    newlyFailingExpected: expectedHeads.filter(head => was(oldGrade.expected, head, "passed") && !was(newGrade.expected, head, "passed")),
    newlyPassingExpected: expectedHeads.filter(head => !was(oldGrade.expected, head, "passed") && was(newGrade.expected, head, "passed")),
    newForbidden: [
      ...forbiddenHeads.filter(head => was(newGrade.forbidden, head, "failed") && !was(oldGrade.forbidden, head, "failed")),
      ...[...newGrade.others].filter(head => !oldGrade.others.has(head)).map(head => `${head} (any other finding)`),
    ],
    stoppedExpected: expectedHeads.filter(head => was(oldGrade.expected, head, "found") && !was(newGrade.expected, head, "found")),
    stoppedForbidden: [
      ...forbiddenHeads.filter(head => was(oldGrade.forbidden, head, "raised") && !was(newGrade.forbidden, head, "raised")),
      ...[...oldGrade.others].filter(head => !newGrade.others.has(head)).map(head => `${head} (any other finding)`),
    ],
  };
}

function compareCase(caseName, options, suites, checkWords) {
  const caseFolder = path.join(options.cases, caseName);
  const expectation = fs.readFileSync(path.join(caseFolder, EXPECTED_FILE), "utf8");
  const [oldSuite, newSuite] = suites;
  const oldGrade = gradeRun(options.grader, caseFolder, getRunFolder(oldSuite, oldSuite.compared, caseName));
  const newGrade = gradeRun(options.grader, caseFolder, getRunFolder(newSuite, newSuite.compared, caseName));
  const otherRuns = suites.flatMap(suite => suite.repetitions.filter(held => held !== suite.compared).map(repetition => getRunFolder(suite, repetition, caseName)));
  const gradesOfEveryRun = [oldGrade, newGrade, ...otherRuns.map(runFolder => gradeRun(options.grader, caseFolder, runFolder))];
  return {
    caseName,
    oldStatus: oldGrade.status,
    newStatus: newGrade.status,
    codeUnderReview: codeUnderReviewChangeOf(caseName, oldSuite, newSuite),
    ...differencesOf(oldGrade, newGrade),
    deadForbiddenLines: deadForbiddenLinesOf(caseName, expectation, gradesOfEveryRun, suites, checkWords),
  };
}

const DETAIL_LABELS = [
  ["newlyFailingExpected", "newly failing expected"],
  ["newForbidden", "new forbidden"],
  ["stoppedExpected", "stopped, expected found before"],
  ["stoppedForbidden", "stopped, forbidden raised before"],
  ["newlyPassingExpected", "newly passing expected"],
];

function printCaseTable(comparisons, suites) {
  const width = Math.max(...comparisons.map(comparison => comparison.caseName.length));
  console.log(`${"Case".padEnd(width)}  ${suites[0].name.padEnd(12)}  ${suites[1].name.padEnd(12)}  Code under review`);
  for (const comparison of comparisons) {
    console.log(`${comparison.caseName.padEnd(width)}  ${comparison.oldStatus.padEnd(12)}  ${comparison.newStatus.padEnd(12)}  ${comparison.codeUnderReview}`);
    for (const [field, label] of DETAIL_LABELS) for (const head of comparison[field]) console.log(`    ${label}: ${head}`);
  }
}

function printDeadForbiddenLines(comparisons) {
  const dead = comparisons.flatMap(comparison => comparison.deadForbiddenLines);
  console.log(`\n${dead.length} dead forbidden lines, listed for the person who runs the session:`);
  for (const line of dead) console.log(`  ${line.caseName}: ${line.head}: ${line.reason}`);
}

function totalsOf(comparisons, field) {
  const statuses = comparisons.map(comparison => comparison[field]);
  return { passed: statuses.filter(status => status === "pass").length, graded: statuses.filter(status => status === "pass" || status === "fail").length };
}

function printSummary(comparisons, suites) {
  const oldTotals = totalsOf(comparisons, "oldStatus");
  const newTotals = totalsOf(comparisons, "newStatus");
  const difference = newTotals.passed - oldTotals.passed;
  const within = Math.abs(difference) <= ALLOWED_TOTAL_DIFFERENCE ? "within" : "not within";
  const newlyFailing = comparisons.filter(comparison => comparison.oldStatus === "pass" && comparison.newStatus === "fail").length;
  console.log(`\nSummary: ${suites[0].name} ${oldTotals.passed}/${oldTotals.graded} pass, ${suites[1].name} ${newTotals.passed}/${newTotals.graded} pass, difference ${difference >= 0 ? "+" : ""}${difference}, ${within} ${ALLOWED_TOTAL_DIFFERENCE} of the old; ${newlyFailing} case(s) newly fail`);
}

async function main() {
  const options = optionsOf(process.argv.slice(2));
  options.grader = path.join(options.repository, "plugins/laminar/evals/grade.mjs");
  const { CHECK_WORDS } = await import(path.join(options.repository, "plugins/laminar/skills/review/scripts/checks/CheckWords.mjs"));
  const suites = [suiteOf(options.old, options.rep), suiteOf(options.new, options.rep)];
  const comparisons = caseNamesIn(options.cases).map(caseName => compareCase(caseName, options, suites, CHECK_WORDS));
  printCaseTable(comparisons, suites);
  printDeadForbiddenLines(comparisons);
  printSummary(comparisons, suites);
  const anyNewFailure = comparisons.some(comparison => comparison.oldStatus === "pass" && comparison.newStatus === "fail");
  process.exitCode = options.failOnNewFailure && anyNewFailure ? 1 : 0;
}

await main();
