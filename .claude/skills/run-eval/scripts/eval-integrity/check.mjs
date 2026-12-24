import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findRepositoryRoot, readMaintainerSettings } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { getHashOfCaseInputs, isStoredHashCurrent, removeOutputsOfCase } from "./case-inputs.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPOSITORY = findRepositoryRoot(HERE);
const CONFIG = readMaintainerSettings({ repositoryRoot: REPOSITORY });
const EVALS = path.join(REPOSITORY, "plugins/laminar/evals");
const REVIEW_CASES = path.join(EVALS, "review");
const CODE_STYLE_CASES = path.join(EVALS, "code-style");
const DESIGN_CASES = path.join(EVALS, "design");
const GRADER = path.join(EVALS, "grade.mjs");
const DESIGN_GRADER = path.join(EVALS, "grade-design.mjs");
const RUN_REVIEW = CONFIG.reviewScripts.runner;
const GATE = CONFIG.gateFolder;

if (!GATE) {
  process.stderr.write("eval-integrity: no gate folder; set gateFolder in .claude/maintainer-settings.local.json of the main worktree\n");
  process.exit(2);
}

const OUTPUT = path.join(GATE, "eval-integrity");
const FIXTURES = path.join(OUTPUT, "fixtures");
const RUNS = path.join(OUTPUT, "runs/rep-1");
const CACHE = path.join(OUTPUT, "cache");
const RESULTS_FILE = path.join(OUTPUT, "results.json");
const TABLE_FILE = path.join(OUTPUT, "table.md");

const RELEASE_SUITE_NAME = /^eval-0(\d{2})(\d)$/;
const SUITES_COMPARED = 2;

const RELEASE_SUBJECT_PREFIXES = ["build: release", "chore\\(release\\): move the plugin to"];

function getReleaseCommit(version) {
  const subject = `^(${RELEASE_SUBJECT_PREFIXES.join("|")}) ${version.replace(/\./g, "\\.")}$`;
  const commit = spawnSync("git", ["log", "-n", "1", "--format=%h", "--extended-regexp", `--grep=${subject}`], { cwd: REPOSITORY, encoding: "utf8" }).stdout.trim();
  if (!commit) throw new Error(`no commit "build: release ${version}" or "chore(release): move the plugin to ${version}" names the release of a suite`);
  return commit;
}

function getReviewCasesAt(commit) {
  const paths = spawnSync("git", ["ls-tree", "-r", "--name-only", commit, "--", "plugins/laminar/evals/review"], { cwd: REPOSITORY, encoding: "utf8", maxBuffer: 1 << 26 }).stdout.split("\n");
  const caseFilesMap = new Map();
  for (const filePath of paths) {
    const [caseName, fileName] = filePath.split("/").slice(-2);
    if (fileName !== "expected.md" && fileName !== "change.diff") continue;
    caseFilesMap.set(caseName, (caseFilesMap.get(caseName) || 0) + 1);
  }
  return [...caseFilesMap].filter(([, fileCount]) => fileCount === 2).map(([caseName]) => caseName);
}

function isFullSuite(suiteFolder, commit) {
  const listedCases = new Set(fs.readFileSync(path.join(suiteFolder, "cases.txt"), "utf8").split("\n").map(line => line.trim()));
  return getReviewCasesAt(commit).every(caseName => listedCases.has(caseName));
}

function getLatestReleaseSuites() {
  const releaseSuites = [];
  for (const entry of fs.readdirSync(GATE, { withFileTypes: true })) {
    const version = RELEASE_SUITE_NAME.exec(entry.name);
    if (!entry.isDirectory() || !version) continue;
    releaseSuites.push({ name: entry.name, version: `0.${Number(version[1])}.${version[2]}`, order: Number(`${version[1]}${version[2]}`) });
  }
  const latest = releaseSuites.sort((left, right) => left.order - right.order).slice(-SUITES_COMPARED);
  return latest.map(suite => {
    const commit = getReleaseCommit(suite.version);
    return { name: suite.name, commit, full: isFullSuite(path.join(GATE, suite.name), commit) };
  });
}

const SUITES = getLatestReleaseSuites();
const LATEST_SUITE = SUITES.at(-1);
const OLDER_SUITE = SUITES.length === SUITES_COMPARED ? SUITES[0] : undefined;
const DRIFT_BETWEEN_SUITES_NOT_CHECKED = "not checked, no suite pair";
const DRIFT_SINCE_LATEST_SUITE_NOT_CHECKED = "not checked, no suite";
const DRIFT_NOT_CHECKED = new Set([DRIFT_BETWEEN_SUITES_NOT_CHECKED, DRIFT_SINCE_LATEST_SUITE_NOT_CHECKED]);
if (SUITES.length < SUITES_COMPARED) {
  process.stderr.write(`${SUITES.length} stored suite(s) in ${GATE}: the drift between suites is not checked${LATEST_SUITE ? "" : ", nor the drift since the latest suite"}\n`);
}

const { CHECK_WORDS } = await import(path.join(CONFIG.reviewScripts.folder, "checks/CheckWords.mjs"));

const KIND_WORD = "Application|Module|Class|Method|Variable";
const NUMBERED_HEAD = new RegExp(`^(\\d+)\\.\\s+(${KIND_WORD})\\s+(.+?)\\s*$`);
const NAME_WITH_ITS_ENCLOSING = /^`([^`]+)`(?:\s+(?:used bare\s+)?in\s+`([^`]+)`)?$/;
const SUB_POINT = /^(\s+)-\s+(.+?)\.?\s*$/;
const MUST_NOT_LINE = new RegExp(`^(${KIND_WORD})\\s+\`([^\`]+)\`(?:\\s+(?:used bare\\s+)?in\\s+\`([^\`]+)\`)?,\\s*([^,]+?)(?:,\\s*also in\\s+(\`[^,]+\`))?(?:,\\s*because\\s+.+?)?\\.?\\s*$`);
const NAMED_ABSTRACTION = new RegExp(`^(${KIND_WORD})\\s+\`([^\`]+)\`(?:\\s+(?:used bare\\s+)?in\\s+\`([^\`]+)\`)?$`);
const LIMITED_LINE = /^(.+?),\s*([^,]+?),\s*at most\s+(\d+)\s+at\s+(High|Moderate|Low)\s+confidence(?:,\s*because\s+.+?)?\.?\s*$/i;
const ABSTRACTION_SEPARATOR = new RegExp(`\\s+or\\s+(?=(?:${KIND_WORD})\\s+\`)`);
const ANY_OTHER_LINE = /^Any other (finding|consideration)/;
const SECTION_HEAD = /^##\s+(.+?)\s*$/;
const MUST_NOT_APPEAR = "Must not appear";
const TO_CONSIDER = "To consider";

const SIMPLICITY_JUDGE_BY_KIND = {
  variable: ["simplicity-variable"],
  method: ["simplicity-method", "simplicity-comment", "correctness-simplicity-test-method"],
  class: ["simplicity-class", "simplicity-class-inner-abstractions", "simplicity-comment"],
  module: ["simplicity-module", "simplicity-module-inner-abstractions"],
  system: ["simplicity-module", "simplicity-module-inner-abstractions"],
};

const JUDGES_BY_CHECK = {
  S1: () => ["simplicity-decision", "design-entry-boundary"],
  S2: kind => SIMPLICITY_JUDGE_BY_KIND[kind] || [],
  S4: () => ["correctness-simplicity-test-method"],
  S5: kind => SIMPLICITY_JUDGE_BY_KIND[kind] || [],
  S6: () => ["simplicity-method"],
  D1: () => ["design-over-extraction"],
  D2: () => ["design-scoped-parameters"],
  D3: () => ["design-leaked-details", "design-entry-boundary"],
  D4: () => ["design-missing-boundary"],
  D5: () => ["design-type-per-variant"],
  CP1: () => ["correctness-prevention", "design-entry-boundary"],
  CP3: () => ["correctness-prevention"],
  CP4: () => ["correctness-prevention"],
  CP5: () => ["correctness-prevention"],
  CP6: () => ["correctness-validate-at-the-boundary"],
  CP7: () => ["correctness-prevention"],
  CD2: () => ["correctness-simplicity-test-method"],
  CD4: () => ["correctness-test-plan"],
  CD5: () => ["correctness-test-plan"],
  CD6: () => ["correctness-test-plan"],
  CD7: () => ["correctness-test-plan"],
  P1: () => ["performance-io-paths"],
  P2: () => ["performance-abstraction", "performance-io-paths"],
  P3: () => ["performance-abstraction"],
  P4: () => ["performance-abstraction"],
};

const KIND_BY_SCALE = { APPLICATION: "application", SYSTEM: "module", MODULE: "module", CLASS: "class", METHOD: "method", VARIABLE: "variable" };

const collapsed = given => String(given || "").replace(/\s+/g, " ").trim();
const sameText = (left, right) => collapsed(left).toLowerCase() === collapsed(right).toLowerCase();
const leadWordIn = point => collapsed(String(point || "").split(/[.:]/)[0]);
const canonicalOf = item => (item.enclosing ? `${item.enclosing}#${item.name}` : item.name);
const headTextOf = item => `${item.kind} ${canonicalOf(item)}, ${item.lead}`;

const checkIdNamedBy = word => {
  const parts = String(word).split(/\s+\/\s+/).map(collapsed);
  for (const part of [collapsed(word), ...parts]) {
    const rule = CHECK_WORDS.find(held => [held.lead, held.check, held.id].some(name => sameText(name, part)));
    if (rule) return rule.id;
  }
  return null;
};

function run(command, args, options = {}) {
  const finished = spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, ...options, env: { ...process.env, XDG_CACHE_HOME: CACHE, ...(options.env || {}) } });
  return { status: finished.status, stdout: finished.stdout || "", stderr: finished.stderr || "" };
}

const linesBefore = (text, heading) => {
  const lines = String(text).split(/\r?\n/);
  const start = lines.findIndex(line => line.trim() === `## ${heading}`);
  return lines.slice(0, start < 0 ? lines.length : start);
};

const linesOfSection = (text, heading) => {
  const lines = String(text).split(/\r?\n/);
  const start = lines.findIndex(line => line.trim() === `## ${heading}`);
  if (start < 0) return [];
  const after = lines.slice(start + 1).findIndex(line => line.startsWith("## "));
  return lines.slice(start + 1, after < 0 ? lines.length : start + 1 + after);
};

function readExpectedItems(text) {
  const items = [];
  let held = null;
  let considered = false;
  for (const line of linesBefore(text, MUST_NOT_APPEAR)) {
    const section = SECTION_HEAD.exec(line);
    if (section) { considered = collapsed(section[1]) === TO_CONSIDER; held = null; continue; }
    const head = NUMBERED_HEAD.exec(line);
    if (head) {
      const rest = collapsed(head[3]).replace(/\s+·\s+existing code$/, "").replace(/\s+·\s+line\s+\d+$/, "");
      const named = NAME_WITH_ITS_ENCLOSING.exec(rest);
      held = { kind: head[2], name: named ? named[1] : rest.replace(/`/g, ""), enclosing: named ? named[2] || "" : "", considered, lead: "" };
      items.push(held);
      continue;
    }
    const point = SUB_POINT.exec(line);
    if (point && held && !held.lead) held.lead = leadWordIn(point[2]);
  }
  return items;
}

function readForbiddenItems(text) {
  const lines = linesOfSection(text, MUST_NOT_APPEAR).map(collapsed).filter(Boolean).filter(line => !ANY_OTHER_LINE.test(line));
  const items = [];
  const unparsed = [];
  for (const line of lines) {
    const limited = LIMITED_LINE.exec(line);
    if (limited) {
      for (const one of limited[1].split(ABSTRACTION_SEPARATOR).map(collapsed)) {
        const found = NAMED_ABSTRACTION.exec(one);
        if (found) items.push({ kind: found[1], name: found[2], enclosing: found[3] || "", lead: collapsed(limited[2]), limited: true });
        else unparsed.push(line);
      }
      continue;
    }
    const found = MUST_NOT_LINE.exec(line);
    if (found) items.push({ kind: found[1], name: found[2], enclosing: found[3] || "", lead: collapsed(found[4]), limited: false });
    else unparsed.push(line);
  }
  return { items, unparsed };
}

const judgeTypesOf = caseDir => {
  const file = path.join(caseDir, "judges.txt");
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, "utf8").split(",").map(collapsed).filter(Boolean).map(given => given.replace(/^(?:laminar-review-)?(?:judge-)?/, ""));
};

const fixtureCounts = { rebuilt: 0, reused: 0 };

function buildFixture(caseName, caseDir) {
  const fixture = path.join(FIXTURES, caseName);
  const targetFile = `${fixture}.target`;
  const inputsHashFile = `${fixture}.inputs`;
  const inputsHash = getHashOfCaseInputs(caseDir);
  if (fs.existsSync(targetFile) && isStoredHashCurrent(inputsHashFile, inputsHash)) {
    fixtureCounts.reused += 1;
    return { ok: true, fixture, target: fs.readFileSync(targetFile, "utf8").trim() };
  }

  fixtureCounts.rebuilt += 1;
  removeOutputsOfCase(OUTPUT, caseName, [fixture, targetFile, inputsHashFile, path.join(RUNS, caseName)]);
  const built = run("node", [GRADER, "--build", fixture, caseDir]);
  if (built.status !== 0) return { ok: false, fixture, error: collapsed(built.stderr).slice(0, 200) };
  const target = built.stdout.trim().split("\n").pop();
  fs.writeFileSync(targetFile, `${target}\n`);
  fs.writeFileSync(inputsHashFile, `${inputsHash}\n`);
  return { ok: true, fixture, target };
}

function prepareRun(caseName, caseDir, built) {
  const runFolder = path.join(RUNS, caseName);
  if (fs.existsSync(path.join(runFolder, "prepare.json"))) return { ok: true, runFolder };
  fs.mkdirSync(runFolder, { recursive: true });
  const changeArgs = built.target.endsWith(".diff") ? ["--diff", built.target] : ["--repo", built.fixture, "--range", built.target];
  const extract = run("node", [RUN_REVIEW, "extract", "--run", runFolder, ...changeArgs]);
  if (extract.status !== 0) return { ok: false, runFolder, error: `extract: ${collapsed(extract.stderr).slice(-200)}` };
  const judges = run("node", [GRADER, "--judges", caseDir]).stdout.trim().split(/\s+/).filter(Boolean);
  const prepare = run("node", [RUN_REVIEW, "prepare", "--run", runFolder, ...judges]);
  if (prepare.status !== 0) return { ok: false, runFolder, error: `prepare: ${collapsed(prepare.stderr).slice(-200)}` };
  return { ok: true, runFolder };
}

function aliasesOf(abstraction) {
  const names = new Set([abstraction.displayName, abstraction.name]);
  if (abstraction.enclosingTypeName) {
    names.add(`${abstraction.enclosingTypeName}#${abstraction.name}`);
    names.add(`${abstraction.enclosingTypeName}.${abstraction.name}`);
  }
  if (abstraction.usedIn) names.add(`${abstraction.usedIn}#${abstraction.displayName}`);
  const groupedNames = String(abstraction.name || "").split(/,\s*/).filter(Boolean);
  if (groupedNames.length > 1) {
    for (const grouped of groupedNames) names.add(abstraction.enclosingTypeName ? `${abstraction.enclosingTypeName}#${grouped}` : grouped);
  }
  return [...names].filter(Boolean);
}

const expectedAliasesOf = item => {
  const names = new Set([canonicalOf(item)]);
  if (item.enclosing) names.add(`${item.name} in ${item.enclosing}`);
  return names;
};

function readAbstractionIndex(runFolder) {
  const extracted = JSON.parse(fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8"));
  const byId = new Map();
  const walk = abstraction => {
    byId.set(abstraction.id, { id: abstraction.id, kind: KIND_BY_SCALE[abstraction.scale] || String(abstraction.scale).toLowerCase(), scale: abstraction.scale, aliases: aliasesOf(abstraction), enclosing: abstraction.enclosingTypeName || "", displayName: abstraction.displayName });
    (abstraction.children || []).forEach(walk);
  };
  extracted.abstractions.forEach(walk);
  return byId;
}

function readScheduledUnits(runFolder, byId) {
  const prepared = JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8"));
  const returned = JSON.parse(fs.readFileSync(path.join(runFolder, "prepare-return.json"), "utf8"));
  const listed = returned.codeUnderReview?.list || [];
  const judgeTypes = returned.codeUnderReview?.judgeTypes || [];
  const units = (prepared.codeUnderReview || []).map((unit, order) => {
    const entry = listed.find(held => held[1] === unit.abstractionId && judgeTypes[held[2]] === unit.judgeType) || listed[order];
    const file = entry ? path.join(runFolder, "code-under-review", `U${entry[0]}-${unit.judgeType}.md`) : "";
    return {
      judge: String(unit.judgeType).replace(/^judge-/, ""),
      checks: (unit.checks || []).map(check => check.id),
      displayName: unit.displayName || "",
      kind: KIND_BY_SCALE[unit.scale] || "",
      members: (unit.abstractionIds || [unit.abstractionId]).map(id => byId.get(id)).filter(Boolean),
      text: file && fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "",
    };
  });
  const scripted = (prepared.scriptFindings || []).map(found => ({
    judge: `script (for ${String(found.codeUnderReview.standsInFor).replace(/^judge-/, "")})`,
    standsInFor: String(found.codeUnderReview.standsInFor).replace(/^judge-/, ""),
    checks: [found.finding.check],
    displayName: found.codeUnderReview.displayName,
    kind: KIND_BY_SCALE[found.codeUnderReview.scale] || "",
    members: [byId.get(found.codeUnderReview.abstractionId)].filter(Boolean),
    text: JSON.stringify(found),
    script: true,
  }));
  return [...units, ...scripted];
}

const holdsAlias = (abstraction, wanted) => abstraction.aliases.some(alias => wanted.has(alias));

const sameKind = (item, abstraction) => item.kind.toLowerCase() === abstraction.kind;

function findAbstraction(item, byId, units) {
  const wanted = expectedAliasesOf(item);
  const all = [...byId.values()].filter(abstraction => holdsAlias(abstraction, wanted));
  const ofKind = all.filter(abstraction => sameKind(item, abstraction));
  if (ofKind.length) return { found: "abstraction", otherKind: "" };
  if (units.some(unit => unit.script && wanted.has(unit.displayName))) return { found: "script finding", otherKind: "" };
  if (all.length) return { found: "", otherKind: all.map(abstraction => abstraction.kind).join("/") };
  if (units.some(unit => mentions(unit.text, item))) return { found: "named in the code under review only", otherKind: "" };
  return { found: "", otherKind: "" };
}

const judgesThatRaise = item => {
  const id = checkIdNamedBy(item.lead);
  const judges = id && JUDGES_BY_CHECK[id] ? JUDGES_BY_CHECK[id](item.kind.toLowerCase()) : [];
  const onAFileName = item.kind === "Class" && /\.[A-Za-z0-9]+$/.test(item.name);
  return { id, judges: [...judges, ...(onAFileName ? ["simplicity-module"] : [])] };
};

const mentions = (text, item) => {
  const canonical = canonicalOf(item);
  if (text.includes(`\`${canonical}\``) || text.includes(canonical + " ") || text.includes(canonical + "\n") || text.includes(`${canonical}(`)) return true;
  return false;
};

function scheduleOf(item, units) {
  const { id, judges } = judgesThatRaise(item);
  if (!id) return { how: "", reason: `lead word "${item.lead}" names no check` };
  const wanted = expectedAliasesOf(item);
  const settled = units.find(unit => unit.script && unit.checks.includes(id) && wanted.has(unit.displayName));
  if (settled) return { how: "settled by the script", judge: "script" };
  const able = units.filter(unit => (judges.includes(unit.judge) || (unit.script && judges.includes(unit.standsInFor))) && unit.checks.includes(id));
  const direct = able.find(unit => unit.members.some(member => sameKind(item, member) && holdsAlias(member, wanted)) || wanted.has(unit.displayName));
  if (direct) return { how: "direct", judge: direct.judge };
  const member = item.kind === "Class" && able.find(unit => unit.members.some(held => held.kind === "method" && held.enclosing === canonicalOf(item)));
  if (member) return { how: "via member", judge: member.judge };
  const named = able.find(unit => mentions(unit.text, item));
  if (named) return { how: "named in the code under review", judge: named.judge };
  const anyJudge = units.find(unit => unit.checks.includes(id) && (unit.members.some(held => holdsAlias(held, wanted)) || mentions(unit.text, item)));
  return { how: "", reason: anyJudge ? `${id} reaches it only through ${anyJudge.judge}, which cannot file it on this kind` : `no unit of ${judges.join("/") || "any judge"} asks ${id} about it` };
}

const escapedForPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const CLAUDE_TEMP_ROOT = path.join(os.tmpdir(), `claude-${process.getuid()}`);
const RUN_FOLDER_PATTERN = new RegExp(`${escapedForPattern(GATE)}/eval-0\\d+|${escapedForPattern(OUTPUT)}|${escapedForPattern(CLAUDE_TEMP_ROOT)}/[^\\s\`"]*?/integrity`, "g");

const normalised = text => text
  .replace(RUN_FOLDER_PATTERN, "<BASE>")
  .replace(/laminar-review-[a-z]+-[0-9a-f]{4,}/g, "laminar-review-<HEX>")
  .replace(/\b[0-9a-f]{12}\b/g, "<COMMIT>");

function compareCodeUnderReview(left, right) {
  const leftFolder = path.join(left, "code-under-review");
  const rightFolder = path.join(right, "code-under-review");
  if (!fs.existsSync(leftFolder) || !fs.existsSync(rightFolder)) return "missing";
  const leftFiles = fs.readdirSync(leftFolder).sort();
  const rightFiles = fs.readdirSync(rightFolder).sort();
  const changed = [];
  for (const file of new Set([...leftFiles, ...rightFiles])) {
    if (!leftFiles.includes(file) || !rightFiles.includes(file)) { changed.push(`${file} (only in 1)`); continue; }
    const leftText = normalised(fs.readFileSync(path.join(leftFolder, file), "utf8"));
    const rightText = normalised(fs.readFileSync(path.join(rightFolder, file), "utf8"));
    if (leftText !== rightText) changed.push(file);
  }
  return changed.length ? `changed: ${changed.join(", ")}` : "same";
}

const CASE_MAP_FILE = "case-map.json";

// The run folder of a case in a suite: case-map.json of a newer suite names it case-NN, and an older suite with no map names it by case.
function getRunFolderOfTheSuite(suiteFolder, caseName) {
  const mapFile = path.join(suiteFolder, CASE_MAP_FILE);
  const caseNamesByFolderMap = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, "utf8")) : {};
  const caseFolder = Object.keys(caseNamesByFolderMap).find(folder => caseNamesByFolderMap[folder] === caseName) || caseName;
  return path.join(suiteFolder, "runs/rep-1", caseFolder);
}

const caseExistsAt = (commit, caseFolder) => run("git", ["cat-file", "-e", `${commit}:${caseFolder}/expected.md`], { cwd: REPOSITORY }).status === 0;

function presenceOf(caseName, caseFolder) {
  const added = run("git", ["log", "--diff-filter=A", "--format=%h %ad", "--date=short", "--", `${caseFolder}/expected.md`], { cwd: REPOSITORY }).stdout.trim().split("\n").pop() || "untracked";
  const rows = SUITES.map(suite => {
    const folder = path.join(GATE, suite.name);
    const listed = fs.readFileSync(path.join(folder, "cases.txt"), "utf8").split("\n").map(collapsed).includes(caseName);
    const runFolder = fs.existsSync(path.join(getRunFolderOfTheSuite(folder, caseName), "review.md"));
    const graded = fs.readFileSync(path.join(folder, "grades-rep-1.md"), "utf8").includes(`| \`${caseName}\` |`);
    const expected = suite.full && caseExistsAt(suite.commit, caseFolder);
    return { suite: suite.name, full: suite.full, expected, present: listed && runFolder && graded, partly: listed || runFolder || graded };
  });
  const expected = rows.filter(row => row.expected);
  const missing = expected.filter(row => !row.present).map(row => row.suite);
  return { added, expected: expected.length, present: expected.filter(row => row.present).length, missing, inPartial: rows.filter(row => !row.full && row.present).map(row => row.suite) };
}

function checkReviewCase(caseName) {
  const caseDir = path.join(REVIEW_CASES, caseName);
  const caseFolder = `plugins/laminar/evals/review/${caseName}`;
  const expectation = fs.readFileSync(path.join(caseDir, "expected.md"), "utf8");
  const result = { caseName, family: "review" };
  const built = buildFixture(caseName, caseDir);
  result.build = built.ok ? "ok" : `FAIL ${built.error}`;
  result.presence = presenceOf(caseName, caseFolder);
  if (!built.ok) return result;
  const prepared = prepareRun(caseName, caseDir, built);
  result.prepare = prepared.ok ? "ok" : `FAIL ${prepared.error}`;
  if (!prepared.ok) return result;
  const byId = readAbstractionIndex(prepared.runFolder);
  const units = readScheduledUnits(prepared.runFolder, byId);
  const judgeTypes = judgeTypesOf(caseDir);
  result.expected = readExpectedItems(expectation).map(item => {
    const exists = findAbstraction(item, byId, units);
    const scheduled = scheduleOf(item, units);
    const listedJudges = judgeTypes ? judgesThatRaise(item).judges.filter(judge => judgeTypes.includes(judge)) : null;
    return { head: headTextOf(item) + (item.considered ? " (to consider)" : ""), exists: exists.found, otherKind: exists.otherKind, scheduled: scheduled.how, judge: scheduled.judge || "", reason: scheduled.reason || "", inJudgesTxt: listedJudges ? listedJudges.length > 0 : true };
  });
  const forbidden = readForbiddenItems(expectation);
  result.unparsedForbidden = forbidden.unparsed;
  result.forbidden = forbidden.items.map(item => {
    const exists = findAbstraction(item, byId, units);
    const scheduled = scheduleOf(item, units);
    return { head: headTextOf(item) + (item.limited ? " (limited)" : ""), exists: exists.found, otherKind: exists.otherKind, scheduled: scheduled.how, reason: scheduled.reason || "" };
  });
  const runOf = suite => getRunFolderOfTheSuite(path.join(GATE, suite), caseName);
  result.driftBetweenSuites = OLDER_SUITE ? compareCodeUnderReview(runOf(OLDER_SUITE.name), runOf(LATEST_SUITE.name)) : DRIFT_BETWEEN_SUITES_NOT_CHECKED;
  result.driftSinceLatestSuite = LATEST_SUITE ? compareCodeUnderReview(runOf(LATEST_SUITE.name), prepared.runFolder) : DRIFT_SINCE_LATEST_SUITE_NOT_CHECKED;
  return result;
}

function checkCodeStyleCase(caseName) {
  const caseDir = path.join(CODE_STYLE_CASES, caseName);
  const result = { caseName, family: "code-style" };
  const built = buildFixture(`code-style--${caseName}`, caseDir);
  result.build = built.ok ? (built.target.endsWith("task.md") && fs.existsSync(built.target) ? "ok" : `ok, printed ${built.target}`) : `FAIL ${built.error}`;
  const expectation = fs.readFileSync(path.join(caseDir, "expected.md"), "utf8");
  const forbidden = readForbiddenItems(expectation);
  result.unparsedForbidden = forbidden.unparsed;
  result.forbiddenParsed = forbidden.items.length;
  result.forbiddenWithNoCheck = forbidden.items.filter(item => !checkIdNamedBy(item.lead)).map(headTextOf);
  const judgeTypes = judgeTypesOf(caseDir);
  const known = new Set(Object.values(JUDGES_BY_CHECK).flatMap(judges => ["variable", "method", "class", "module"].flatMap(judges)));
  result.unknownJudges = judgeTypes ? judgeTypes.filter(judge => !known.has(judge)) : [];
  result.judgesTxt = judgeTypes ? judgeTypes.join(",") : "none";
  result.hasTask = fs.existsSync(path.join(caseDir, "task.md"));
  return result;
}

const DESIGN_INPUT_REPORTS = ["review.md", "review.sarif", "review-evidence.md"];
const SHAPE_MODEL_FILE = "shape.json";
const WRITER_MODEL_FILE = "design-model.json";
const SHAPE_RUN_SCALES = "method,class";
const QUOTED_PLACE = /^> (\S+?)(?::(\d+))?: (.*)$/;
const PLAN_PATH = /`(src\/[^`\s]+\.\w+)`/g;
const PLAN_MEMBER = /`([A-Z]\w*)#(\w+)`/g;
const NEW_FILE_LINE = /^\s*\d+\.\s+Add\s/;

const readLinesOfTheFixtureFile = (fixture, filePath) => {
  const full = path.join(fixture, filePath);
  return fs.existsSync(full) && fs.statSync(full).isFile() ? fs.readFileSync(full, "utf8").split("\n") : null;
};

const isAFolderOfTheFixture = (fixture, folderPath) => fs.existsSync(path.join(fixture, folderPath)) && fs.statSync(path.join(fixture, folderPath)).isDirectory();

const findTheFileOfTheType = (fixture, typeName) => {
  const found = run("grep", ["-rlE", `(class|record|interface|enum) ${typeName}\\b`, "--include=*.java", "."], { cwd: fixture }).stdout.trim().split("\n").filter(Boolean);
  return found.length ? found[0].replace(/^\.\//, "") : null;
};

function findProblemsOfTheSarif(caseDir, fixture, preparedNames) {
  const problems = [];
  const sarif = JSON.parse(fs.readFileSync(path.join(caseDir, "review.sarif"), "utf8"));
  for (const result of sarif.runs.flatMap(sarifRun => sarifRun.results || [])) {
    const abstraction = result.properties.abstraction;
    if (!preparedNames.has(`${result.properties.scale}\u0000${abstraction}`)) problems.push(`review.sarif: ${result.properties.scale} ${abstraction} is no abstraction prepare lists`);
    for (const place of [...(result.locations || []), ...(result.relatedLocations || [])]) {
      const uri = place.physicalLocation.artifactLocation.uri;
      const line = (place.physicalLocation.region || {}).startLine;
      const lines = readLinesOfTheFixtureFile(fixture, uri);
      if (!lines && !isAFolderOfTheFixture(fixture, uri)) problems.push(`review.sarif: ${uri} is not in the fixture`);
      else if (line && (!lines || line > lines.length)) problems.push(`review.sarif: ${uri}:${line} is past the end of the file`);
    }
  }
  return problems;
}

const SHORTENED_QUOTE_ENDING = " …";

// A quote that ends in " …" holds the start of the line, as a review shortens a long line; any other quote holds the whole line.
function isQuoteOfTheLine(quote, fileLine) {
  const quoted = collapsed(quote);
  const held = collapsed(fileLine);
  if (!quoted.endsWith(SHORTENED_QUOTE_ENDING)) return quoted === held;

  const quotedStart = collapsed(quoted.slice(0, -SHORTENED_QUOTE_ENDING.length));
  return quotedStart.length > 0 && held.startsWith(quotedStart);
}

function findProblemsOfTheQuotes(caseDir, fixture) {
  const problems = [];
  for (const quoted of fs.readFileSync(path.join(caseDir, "review-evidence.md"), "utf8").split("\n").map(line => QUOTED_PLACE.exec(line)).filter(Boolean)) {
    const [, filePath, line, text] = quoted;
    const lines = readLinesOfTheFixtureFile(fixture, filePath);
    if (!lines) { problems.push(`review-evidence.md: ${filePath} is not in the fixture`); continue; }
    if (line && !isQuoteOfTheLine(text, lines[Number(line) - 1])) problems.push(`review-evidence.md: ${filePath}:${line} quotes "${collapsed(text)}" and the file holds "${collapsed(lines[Number(line) - 1])}"`);
  }
  return problems;
}

function findProblemsOfTheReaderFile(caseDir, preparedNames) {
  const preparedDisplayNames = new Set([...preparedNames].map(key => key.split("\u0000")[1]));
  return readExpectedItems(fs.readFileSync(path.join(caseDir, "review.md"), "utf8"))
    .filter(item => !preparedDisplayNames.has(canonicalOf(item)))
    .map(item => `review.md: ${item.kind} ${canonicalOf(item)} is no abstraction prepare lists`);
}

function findProblemsOfThePlanText(caseDir, fixture) {
  const problems = [];
  for (const line of fs.readFileSync(path.join(caseDir, "plan.md"), "utf8").split("\n")) {
    const isNew = NEW_FILE_LINE.test(line);
    for (const [, filePath] of line.matchAll(PLAN_PATH)) {
      const exists = Boolean(readLinesOfTheFixtureFile(fixture, filePath));
      if (isNew && exists) problems.push(`plan.md: ${filePath} is added by the plan and already in the fixture`);
      if (!isNew && !exists) problems.push(`plan.md: ${filePath} is not in the fixture`);
    }
    for (const [, typeName, memberName] of line.matchAll(PLAN_MEMBER)) {
      const typeFile = findTheFileOfTheType(fixture, typeName);
      if (!typeFile) continue;
      if (!readLinesOfTheFixtureFile(fixture, typeFile).some(fileLine => fileLine.includes(`${memberName}(`))) problems.push(`plan.md: ${typeName}#${memberName} is not in ${typeFile}`);
    }
  }
  return problems;
}

function prepareShapeRun(runName, caseDir, built) {
  const runFolder = path.join(RUNS, runName);
  if (fs.existsSync(path.join(runFolder, "prepare.json"))) return { ok: true, runFolder };
  fs.mkdirSync(runFolder, { recursive: true });
  const judges = run("node", [GRADER, "--judges", caseDir]).stdout.trim().split(/\s+/).filter(Boolean);
  const prepare = run("node", [RUN_REVIEW, "prepare", "--run", runFolder, "--repo", built.fixture, "--shape", path.join(caseDir, SHAPE_MODEL_FILE), "--scales", SHAPE_RUN_SCALES, ...judges]);
  if (prepare.status !== 0) return { ok: false, runFolder, error: `prepare --shape: ${collapsed(prepare.stderr).slice(-200)}` };
  return { ok: true, runFolder };
}

function findProblemsOfTheShapeCase(caseName, caseDir, built) {
  const expectation = fs.readFileSync(path.join(caseDir, "expected.md"), "utf8");
  const forbidden = readForbiddenItems(expectation);
  const named = [...readExpectedItems(expectation), ...forbidden.items];
  const problems = forbidden.unparsed.map(line => `expected.md: grade.mjs reads no form in "${line}"`);
  if (!named.length) problems.push("expected.md names no abstraction");
  if (!fs.existsSync(path.join(caseDir, "judges.txt"))) problems.push("no judges.txt");
  const prepared = prepareShapeRun(`design--${caseName}`, caseDir, built);
  if (!prepared.ok) return [...problems, prepared.error];
  const codeUnderReview = JSON.parse(fs.readFileSync(path.join(prepared.runFolder, "prepare.json"), "utf8")).codeUnderReview || [];
  const preparedNames = new Set(codeUnderReview.map(code => `${KIND_BY_SCALE[code.scale]}\u0000${code.displayName}`));
  const unlisted = named.filter(item => !preparedNames.has(`${item.kind.toLowerCase()}\u0000${canonicalOf(item)}`));
  return [...problems, ...unlisted.map(item => `expected.md: ${item.kind} ${canonicalOf(item)} is no abstraction prepare --shape lists`)];
}

async function findProblemsOfTheLevel1Lines(caseDir) {
  const { isALevel1Line, readLevel1Lines } = await import(DESIGN_GRADER);
  const level1Lines = readLevel1Lines(fs.readFileSync(path.join(caseDir, "expected.md"), "utf8"));
  const problems = level1Lines.filter(line => !isALevel1Line(line)).map(line => `expected.md: no level 1 form reads "${line}"`);
  return level1Lines.length ? problems : ["expected.md holds no level 1 line", ...problems];
}

async function findProblemsOfTheConvertedCase(caseName, caseDir, built) {
  const problems = await findProblemsOfTheLevel1Lines(caseDir);
  if (!fs.existsSync(path.join(caseDir, "task.md"))) problems.push("no task.md");
  const reportsHeld = DESIGN_INPUT_REPORTS.filter(report => fs.existsSync(path.join(caseDir, report)));
  if (!reportsHeld.length) {
    if (!fs.existsSync(path.join(caseDir, "plan.md"))) problems.push("no review run and no plan.md as the input");
    else problems.push(...findProblemsOfThePlanText(caseDir, built.fixture));
    return problems;
  }
  if (reportsHeld.length < DESIGN_INPUT_REPORTS.length) problems.push(`only ${reportsHeld.join(", ")} of the 3 report files`);
  const prepared = prepareRun(`design--${caseName}`, caseDir, built);
  if (!prepared.ok) return [...problems, prepared.error];
  const codeUnderReview = JSON.parse(fs.readFileSync(path.join(prepared.runFolder, "prepare.json"), "utf8")).codeUnderReview || [];
  const preparedNames = new Set(codeUnderReview.map(code => `${code.scale}\u0000${code.displayName}`));
  problems.push(...findProblemsOfTheSarif(caseDir, built.fixture, preparedNames), ...findProblemsOfTheQuotes(caseDir, built.fixture), ...findProblemsOfTheReaderFile(caseDir, preparedNames));
  return problems;
}

const MODEL_KINDS_ON_THE_BASE = new Set(["unchanged", "modified"]);
const MODEL_KIND_CREATED = "created";

// Each folder and each child of a folder of the model, with its path from the root of the repository and its kind.
const readPathsOfTheModel = model => (Array.isArray(model.folders) ? model.folders : []).flatMap(folder => [
  { modelPath: folder.path, kind: folder.kind },
  ...(Array.isArray(folder.children) ? folder.children : []).map(child => ({ modelPath: `${folder.path}/${child.name}`, kind: child.kind })),
]);

// The fixture of a writer case is the base the writers write on: a path the model keeps stands in it, and a path the model creates does not.
function findProblemsOfTheModelPaths(caseDir, fixture) {
  const model = JSON.parse(fs.readFileSync(path.join(caseDir, WRITER_MODEL_FILE), "utf8"));
  const problems = [];
  for (const { modelPath, kind } of readPathsOfTheModel(model)) {
    const exists = fs.existsSync(path.join(fixture, modelPath));
    if (MODEL_KINDS_ON_THE_BASE.has(kind) && !exists) problems.push(`${WRITER_MODEL_FILE}: ${modelPath} is ${kind} and not in the fixture`);
    if (kind === MODEL_KIND_CREATED && exists) problems.push(`${WRITER_MODEL_FILE}: ${modelPath} is created and already in the fixture`);
  }
  return problems;
}

async function findProblemsOfTheWriterCase(caseDir, built) {
  return [...await findProblemsOfTheLevel1Lines(caseDir), ...findProblemsOfTheModelPaths(caseDir, built.fixture)];
}

async function checkDesignCase(caseName) {
  const caseDir = path.join(DESIGN_CASES, caseName);
  const result = { caseName, family: "design", problems: [] };
  const built = buildFixture(`design--${caseName}`, caseDir);
  result.build = built.ok ? "ok" : `FAIL ${built.error}`;
  if (!built.ok) return result;
  if (fs.existsSync(path.join(caseDir, SHAPE_MODEL_FILE))) result.problems = findProblemsOfTheShapeCase(caseName, caseDir, built);
  else if (fs.existsSync(path.join(caseDir, WRITER_MODEL_FILE))) result.problems = await findProblemsOfTheWriterCase(caseDir, built);
  else result.problems = await findProblemsOfTheConvertedCase(caseName, caseDir, built);
  return result;
}

const listCases = folder => fs.readdirSync(folder, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();

const DESIGN_PREFIX = "design/";
const only = process.argv.slice(2);
const onlyReviewCases = only.filter(name => !name.startsWith(DESIGN_PREFIX));
const onlyDesignCases = only.filter(name => name.startsWith(DESIGN_PREFIX)).map(name => name.slice(DESIGN_PREFIX.length));
fs.mkdirSync(FIXTURES, { recursive: true });
fs.mkdirSync(RUNS, { recursive: true });
const reviewCases = only.length ? listCases(REVIEW_CASES).filter(name => onlyReviewCases.includes(name)) : listCases(REVIEW_CASES);
const results = [];
for (const caseName of reviewCases) {
  process.stderr.write(`${caseName}\n`);
  results.push(checkReviewCase(caseName));
}
if (!only.length) for (const caseName of listCases(CODE_STYLE_CASES)) results.push(checkCodeStyleCase(caseName));
const designCases = only.length ? listCases(DESIGN_CASES).filter(name => onlyDesignCases.includes(name)) : listCases(DESIGN_CASES);
for (const caseName of designCases) {
  process.stderr.write(`${DESIGN_PREFIX}${caseName}\n`);
  results.push(await checkDesignCase(caseName));
}
fs.writeFileSync(RESULTS_FILE, `${JSON.stringify(results, null, 1)}\n`);
console.log(`${results.length} case(s) checked, results in ${RESULTS_FILE}`);

const MATCHED = new Set(["abstraction", "script finding"]);
const cell = text => String(text).replace(/\|/g, "\\|");
const listed = (prefix, entries) => (entries.length ? ` (${prefix}${entries.join("; ")})` : "");

const UNCHECKED_VERDICT = "UNCHECKED";

function getVerdictOfAReviewCase(reasons, driftByLabel) {
  const drifts = Object.values(driftByLabel);
  const drifted = drifts.some(drift => drift !== "same" && !DRIFT_NOT_CHECKED.has(drift));
  const uncheckedNote = Object.entries(driftByLabel).filter(([, drift]) => DRIFT_NOT_CHECKED.has(drift)).map(([label, drift]) => `${label}: ${drift}`).join("; ");
  if (reasons.length) return `BROKEN: ${reasons.join("; ")}${uncheckedNote ? `; ${uncheckedNote}` : ""}`;
  if (drifted) return uncheckedNote ? `DRIFT; ${uncheckedNote}` : "DRIFT";
  return uncheckedNote ? `${UNCHECKED_VERDICT}: ${uncheckedNote}` : "OK";
}

function rowOfAReviewCase(result) {
  if (result.build !== "ok" || result.prepare !== "ok") {
    return [result.caseName, result.build, "-", "-", "-", "-", "-", `${result.presence.present}/${result.presence.expected}`, `BROKEN: ${result.build !== "ok" ? "build" : result.prepare}`];
  }
  const unmatched = result.expected.filter(item => !MATCHED.has(item.exists));
  const notScheduled = result.expected.filter(item => !item.scheduled);
  const byNameOnly = result.expected.filter(item => item.scheduled === "named in the code under review");
  const dead = result.forbidden.filter(item => !item.exists);
  const reasons = [];
  if (unmatched.length) reasons.push(`${unmatched.length} expected line(s) match no abstraction`);
  if (notScheduled.length) reasons.push(`${notScheduled.length} expected line(s) never asked`);
  if (dead.length) reasons.push(`${dead.length} dead forbidden line(s)`);
  if (result.unparsedForbidden.length) reasons.push(`${result.unparsedForbidden.length} unparsed forbidden line(s)`);
  if (result.presence.missing.length) reasons.push(`missing from ${result.presence.missing.join(", ")}`);
  const verdict = getVerdictOfAReviewCase(reasons, { "drift between suites": result.driftBetweenSuites, "drift since the latest suite": result.driftSinceLatestSuite });
  const presence = `${result.presence.present}/${result.presence.expected}${listed("missing ", result.presence.missing)}${result.presence.inPartial.length ? `, also in ${result.presence.inPartial.join(", ")}` : ""}, added ${result.presence.added}`;
  return [
    result.caseName,
    "ok",
    `${result.expected.length - unmatched.length}/${result.expected.length}${listed("", unmatched.map(item => item.head))}`,
    `${result.expected.length - notScheduled.length}/${result.expected.length}${listed("", notScheduled.map(item => `${item.head}: ${item.reason}`))}${byNameOnly.length ? `, ${byNameOnly.length} reached only by name in a group or plan judge` : ""}`,
    `${result.forbidden.length - dead.length}/${result.forbidden.length}${listed("dead: ", dead.map(item => item.head + (item.otherKind ? ` (exists as ${item.otherKind})` : "")))}`,
    result.driftBetweenSuites,
    result.driftSinceLatestSuite,
    presence,
    verdict,
  ];
}

function rowOfACodeStyleCase(result) {
  const problems = [];
  if (result.build !== "ok") problems.push(`build ${result.build}`);
  if (!result.hasTask) problems.push("no task.md");
  if (result.unparsedForbidden.length) problems.push(`${result.unparsedForbidden.length} unparsed forbidden line(s)`);
  if (result.forbiddenWithNoCheck.length) problems.push(`lead words naming no check: ${result.forbiddenWithNoCheck.join("; ")}`);
  if (result.unknownJudges.length) problems.push(`unknown judge types: ${result.unknownJudges.join(", ")}`);
  return [`code-style/${result.caseName}`, result.build, "n/a", "n/a", `${result.forbiddenParsed} parsed, all name a check (names checked only after a coding run)`, "n/a", "n/a", "no suite folder", problems.length ? `BROKEN: ${problems.join("; ")}` : "OK"];
}

function rowOfADesignCase(result) {
  const problems = result.build === "ok" ? result.problems : [`build ${result.build}`, ...result.problems];
  return [`${DESIGN_PREFIX}${result.caseName}`, result.build, "n/a", "n/a", "n/a", "n/a", "n/a", "no suite folder", problems.length ? `BROKEN: ${problems.join("; ")}` : "OK"];
}

const ROW_BY_FAMILY = { review: rowOfAReviewCase, "code-style": rowOfACodeStyleCase, design: rowOfADesignCase };
const HEADER = ["Case", "Build ok", "Expected lines matched/total", "Scheduled for a judge that can raise it", "Forbidden lines alive/total", `Drift ${OLDER_SUITE?.name ?? "no suite"}→${LATEST_SUITE?.name ?? "no suite"}`, `Drift ${LATEST_SUITE?.name ?? "no suite"}→now`, "Suites present/expected", "Verdict"];
const rows = results.map(result => ROW_BY_FAMILY[result.family](result));
for (const row of rows) console.log(`${row[0]}: ${row[8]}`);
const uncheckedSummary = SUITES.length < SUITES_COMPARED ? ` · drift between suites not checked, ${SUITES.length} stored suite(s)` : "";
const summaryLine = `${rows.filter(row => row[8] === "OK").length} OK · ${rows.filter(row => row[8].startsWith("DRIFT")).length} DRIFT · ${rows.filter(row => row[8].startsWith(UNCHECKED_VERDICT)).length} ${UNCHECKED_VERDICT} · ${rows.filter(row => row[8].startsWith("BROKEN")).length} BROKEN · ${rows.length} case(s)${uncheckedSummary} · rebuilt ${fixtureCounts.rebuilt}, reused ${fixtureCounts.reused}`;
console.log(summaryLine);
const tableLines = [
  "# Eval case integrity",
  "",
  summaryLine,
  "",
  `| ${HEADER.join(" | ")} |`,
  `|${HEADER.map(() => "---").join("|")}|`,
  ...rows.map(row => `| ${row.map(cell).join(" | ")} |`),
  "",
];
const unreachable = results.filter(result => result.family === "review" && result.forbidden).flatMap(result => result.forbidden.filter(item => item.exists && !item.scheduled).map(item => `- \`${result.caseName}\`: ${item.head}: ${item.reason}`));
tableLines.push("## Forbidden lines that name an abstraction no judge able to raise their check is asked about", "", `${unreachable.length} line(s). They name something that exists, yet no code under review asks a judge that can file the check on it, so they cannot fail either; most guard a check whose judge type the case's judges.txt leaves out or a class whose members alone are judged.`, "", ...unreachable, "");
if (!only.length) fs.writeFileSync(TABLE_FILE, tableLines.join("\n"));
