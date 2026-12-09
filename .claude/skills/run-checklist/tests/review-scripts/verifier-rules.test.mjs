import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findJudgeType, readCheckRules, readCheckRulesOfTheBody } = await import(path.join(scripts, "checks/CheckText.mjs"));
const { CHECKS_BY_ID_MAP } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));

const rulesOf = standards => standards.split("\n### ").filter(section => !section.startsWith("Words\n")).join("\n### ").split("\n").filter(line => line.startsWith("- "));

const rulesOpeningWith = (standards, name) => rulesOf(standards).filter(line => line.startsWith(`- ${name}:`) || line.startsWith(`- ${name},`));

const listHeadingsOf = standards => standards.split("\n").filter(line => line.startsWith("### "));

const PREVENTION_DECISIONS = Object.values(CHECKS_BY_ID_MAP).filter(check => check.id.startsWith("CP")).map(check => check.name);

const namesNoDecision = line => !PREVENTION_DECISIONS.some(name => line.startsWith(`- ${name}:`) || line.startsWith(`- ${name},`) || line.startsWith(`- ${name} and `));

const A_FAILURE_IN_EVERY_FORM = "- Fail Fast and Remove Edge Cases:";

const rulesNamingFailureForms = standards => rulesOf(standards).filter(line => line.startsWith(A_FAILURE_IN_EVERY_FORM));

test("should keep only the Exclude Illegal States entries when every prevention item is CP1", () => {
  // given
  const whole = readCheckRules("judge-correctness-prevention");

  // when
  const standards = readCheckRules("judge-correctness-prevention", ["CP1"]);

  // then
  assert.ok(rulesOpeningWith(standards, "Exclude Illegal States").length > 0);
  assert.deepEqual(rulesOpeningWith(standards, "Exclude Illegal States"), rulesOpeningWith(whole, "Exclude Illegal States"));
  assert.deepEqual(rulesOpeningWith(standards, "Protect the State"), []);
  assert.deepEqual(rulesOpeningWith(standards, "Fail Fast"), []);
  assert.deepEqual(rulesOf(standards).filter(namesNoDecision), rulesOf(whole).filter(namesNoDecision));
  assert.equal(rulesOf(standards).filter(namesNoDecision).length, 3);
  assert.match(standards, /^## Prevention rules/);
});

test("should keep the entries of both decisions when prevention items name CP1 and CP7", () => {
  // given
  const whole = readCheckRules("judge-correctness-prevention");

  // when
  const standards = readCheckRules("judge-correctness-prevention", ["CP1", "CP7"]);

  // then
  assert.deepEqual(rulesOpeningWith(standards, "Exclude Illegal States"), rulesOpeningWith(whole, "Exclude Illegal States"));
  assert.deepEqual(rulesOpeningWith(standards, "Fail Fast"), rulesOpeningWith(whole, "Fail Fast"));
  assert.deepEqual(rulesOpeningWith(standards, "Remove Edge Cases"), []);
  assert.deepEqual(rulesOpeningWith(standards, "Validate at the Boundary"), []);
  assert.ok(listHeadingsOf(standards).includes("### Review conventions"));
});

test("should match the check when an item names it by name instead of by id", () => {
  // given
  const ioPathsById = readCheckRules("judge-performance-io-paths", ["P1"]);

  // when
  const ioPathsByName = readCheckRules("judge-performance-io-paths", ["Looped I/O"]);

  // then
  assert.equal(ioPathsByName, ioPathsById);
  assert.ok(rulesOpeningWith(ioPathsByName, "Looped I/O").length > 0);
  assert.deepEqual(rulesOpeningWith(ioPathsByName, "Repeated Retrieval"), []);
});

test("should give the verifier of an I/O paths finding the Looped I/O and Repeated Retrieval entries of its judge, and no entry of the other waste checks", () => {
  // given
  const raised = ["P1", "P2"];

  // when
  const standards = readCheckRules("judge-performance-io-paths", raised);

  // then
  assert.ok(rulesOpeningWith(standards, "Looped I/O").length > 0);
  assert.ok(rulesOpeningWith(standards, "Repeated Retrieval").length > 0);
  assert.deepEqual(rulesOpeningWith(standards, "Excess Retrieval"), []);
  assert.deepEqual(rulesOpeningWith(standards, "Resource Recreation"), []);
});

test("should give the reader of a per-abstraction performance finding no Looped I/O entry, because that judge never answers it", () => {
  // given
  const raised = ["P2", "P3", "P4"];

  // when
  const standards = readCheckRules("judge-performance-abstraction", raised);

  // then
  assert.deepEqual(rulesOpeningWith(standards, "Looped I/O"), []);
  assert.ok(rulesOpeningWith(standards, "Repeated Retrieval").length > 0);
  assert.ok(rulesOpeningWith(standards, "Resource Recreation").length > 0);
});

test("should keep the hidden form entry when Excess Retrieval is raised", () => {
  // given
  const raised = ["P3"];

  // when
  const standards = readCheckRules("judge-performance-abstraction", raised);

  // then
  assert.ok(rulesOf(standards).some(line => line.startsWith("- Excess Retrieval, hidden form:")));
  assert.ok(rulesOf(standards).some(line => line.startsWith("- Excess Retrieval:")));
  assert.deepEqual(rulesOpeningWith(standards, "Looped I/O"), []);
  assert.deepEqual(rulesOpeningWith(standards, "Repeated Retrieval"), []);
});

const PREVENTION_JUDGE = "judge-correctness-prevention";

const KENNEL_PREVENTION_BODY = [
  "## What you judge",
  "",
  "A boarding kennel booking.",
  "",
  "## Prevention rules",
  "",
  "### Principles",
  "",
  "- Remove Hidden Dependencies: a booking fee that reads the season calendar names the calendar in its signature.",
  "- Exclude Illegal States: a booking that is either confirmed or cancelled holds 1 type per state.",
  "",
  "### Patterns",
  "",
  "- Protect the State: a kennel run changes its occupancy only through its own methods.",
  "",
  "### Derived patterns",
  "",
  "- Remove Hidden Dependencies, derived: a vaccination check that reads the clinic register takes the register.",
  "- Fail Fast and Remove Edge Cases: a booking with no dog stops at its creation.",
  "",
  "## When to report",
  "",
  "Report a finding.",
].join("\n");

test("should drop a list heading when no entry of that list stays", () => {
  // given
  const whole = readCheckRulesOfTheBody(KENNEL_PREVENTION_BODY, PREVENTION_JUDGE);

  // when
  const standards = readCheckRulesOfTheBody(KENNEL_PREVENTION_BODY, PREVENTION_JUDGE, ["CP5"]);

  // then
  assert.deepEqual(listHeadingsOf(whole), ["### Principles", "### Patterns", "### Derived patterns"]);
  assert.deepEqual(listHeadingsOf(standards), ["### Principles", "### Derived patterns"]);
  assert.doesNotMatch(standards, /\n{3,}/);
});

const SIMPLICITY_FAILURES = ["Prediction Failure", "Unnamed Part Failure", "Open Construct Overload", "Compression Failure", "Test Behavior"];

const namesNoFailure = line => !SIMPLICITY_FAILURES.some(name => line.startsWith(`- ${name}:`) || line.startsWith(`- ${name},`) || line.startsWith(`- ${name} and `));

const rulesNamingOnly = (standards, name) => rulesOf(standards).filter(line => line.startsWith(`- ${name}:`));

test("should keep the prediction failure entries and drop the unnamed part failure entries when every class item is S2", () => {
  // given
  const whole = readCheckRules("judge-simplicity-class");

  // when
  const standards = readCheckRules("judge-simplicity-class", ["S2"]);

  // then
  assert.ok(standards.length < whole.length);
  assert.deepEqual(rulesNamingOnly(standards, "Prediction Failure"), rulesNamingOnly(whole, "Prediction Failure"));
  assert.deepEqual(rulesNamingOnly(standards, "Unnamed Part Failure"), []);
  assert.deepEqual(rulesOf(standards).filter(namesNoFailure), rulesOf(whole).filter(namesNoFailure));
});

test("should send the class rules whole when a class item holds both S2 and S5", () => {
  // given
  const whole = readCheckRules("judge-simplicity-class");

  // when
  const standards = readCheckRules("judge-simplicity-class", ["S2", "S5"]);

  // then
  assert.equal(standards, whole);
});

test("should drop the open construct entries when no method item is S6", () => {
  // given
  const whole = readCheckRules("judge-simplicity-method");

  // when
  const standards = readCheckRules("judge-simplicity-method", ["S2", "S5"]);

  // then
  assert.ok(rulesNamingOnly(whole, "Open Construct Overload").length > 0);
  assert.deepEqual(rulesNamingOnly(standards, "Open Construct Overload"), []);
  assert.ok(rulesOf(standards).some(line => line.startsWith("- Unnamed Part Failure and Open Construct Overload:")));
});

test("should keep only the open construct entries and the shared entries when every method item is S6", () => {
  // given
  const whole = readCheckRules("judge-simplicity-method");

  // when
  const standards = readCheckRules("judge-simplicity-method", ["S6"]);

  // then
  assert.deepEqual(rulesNamingOnly(standards, "Prediction Failure"), []);
  assert.deepEqual(rulesNamingOnly(standards, "Unnamed Part Failure"), []);
  assert.deepEqual(rulesNamingOnly(standards, "Open Construct Overload"), rulesNamingOnly(whole, "Open Construct Overload"));
  assert.deepEqual(rulesOf(standards).filter(namesNoFailure), rulesOf(whole).filter(namesNoFailure));
});

test("should keep only the test behavior entries and the shared entries when every test method item is CD2", () => {
  // given
  const whole = readCheckRules("judge-correctness-simplicity-test-method");

  // when
  const standards = readCheckRules("judge-correctness-simplicity-test-method", ["CD2"]);

  // then
  assert.ok(standards.length < whole.length);
  assert.deepEqual(rulesNamingOnly(standards, "Test Behavior"), rulesNamingOnly(whole, "Test Behavior"));
  assert.deepEqual(rulesOf(standards).filter(line => !line.slice(2).split(/[:,]/)[0].split(" and ").includes("Test Behavior")), rulesOf(whole).filter(namesNoFailure));
});

test("should send the variable rules whole when a variable item is raised, because the variable judge answers 1 check", () => {
  // given
  const whole = readCheckRules("judge-simplicity-variable");

  // when
  const standards = readCheckRules("judge-simplicity-variable", ["S2"]);

  // then
  assert.ok(whole.length > 0);
  assert.equal(standards, whole);
});

test("should send the test plan rules whole when a unit test needed item is raised", () => {
  // given
  const whole = readCheckRules("judge-correctness-test-plan");

  // when
  const standards = readCheckRules("judge-correctness-test-plan", ["CD5"]);

  // then
  assert.ok(whole.length > 0);
  assert.equal(standards, whole);
});

test("should name the judge of a correctness check by its id when no judge type is given", () => {
  // given
  const checks = ["CD2", "CD4", "CD5", "CD6", "CD7"];

  // when
  const judgeTypes = checks.map(check => findJudgeType(check));

  // then
  assert.deepEqual(judgeTypes, [
    "judge-correctness-simplicity-test-method",
    "judge-correctness-test-plan",
    "judge-correctness-test-plan",
    "judge-correctness-test-plan",
    "judge-correctness-test-plan",
  ]);
});

test("should name no judge when a correctness check is retired", () => {
  // given
  const retired = ["CD1", "CD3"];

  // when
  const judgeTypes = retired.map(check => findJudgeType(check));

  // then
  assert.deepEqual(judgeTypes, [undefined, undefined]);
});

test("should send an entry that names 2 decisions when either of them is raised and drop it when neither is", () => {
  // given
  const whole = readCheckRulesOfTheBody(KENNEL_PREVENTION_BODY, PREVENTION_JUDGE);

  // when
  const forFailFast = readCheckRulesOfTheBody(KENNEL_PREVENTION_BODY, PREVENTION_JUDGE, ["CP7"]);
  const forEdgeCases = readCheckRulesOfTheBody(KENNEL_PREVENTION_BODY, PREVENTION_JUDGE, ["CP4"]);
  const forIllegalStates = readCheckRulesOfTheBody(KENNEL_PREVENTION_BODY, PREVENTION_JUDGE, ["CP1"]);

  // then
  assert.equal(rulesNamingFailureForms(whole).length, 1);
  assert.deepEqual(rulesNamingFailureForms(forFailFast), rulesNamingFailureForms(whole));
  assert.deepEqual(rulesNamingFailureForms(forEdgeCases), rulesNamingFailureForms(whole));
  assert.deepEqual(rulesNamingFailureForms(forIllegalStates), []);
});

test("should give the verifier the boundary rules for a validate at the boundary item and leave them out of the prevention rules", () => {
  // given
  const prevention = readCheckRules("judge-correctness-prevention");

  // when
  const boundary = readCheckRules(findJudgeType("CP6"), ["CP6"]);

  // then
  assert.equal(findJudgeType("CP6"), "judge-correctness-validate-at-the-boundary");
  assert.match(boundary, /^## Boundary rules/);
  assert.ok(rulesOpeningWith(boundary, "Validate at the Boundary").length > 0);
  assert.equal(rulesOf(boundary).length, rulesOpeningWith(boundary, "Validate at the Boundary").length);
  assert.deepEqual(rulesOpeningWith(prevention, "Validate at the Boundary"), []);
});

test("should name the design judge of each design check by its id", () => {
  // given
  const checks = ["D1", "D2", "D3"];

  // when
  const judgeTypes = checks.map(check => findJudgeType(check));

  // then
  assert.deepEqual(judgeTypes, ["judge-design-over-extraction", "judge-design-scoped-parameters", "judge-design-leaked-details"]);
});

test("should give the verifier of a leaked details item only the rules of leaked details", () => {
  // given
  const raised = ["D3"];

  // when
  const standards = readCheckRules("judge-design-leaked-details", raised);

  // then
  assert.match(standards, /^## Leaked Details rules/);
  assert.ok(rulesOf(standards).length > 0);
  assert.ok(rulesOf(standards).every(line => line.startsWith("- Leaked Details:")));
  assert.doesNotMatch(standards, /Over-Extraction|Scoped Parameters/);
});

test("should give the verifier of an over-extraction item the fragment tests and no scoped parameter rule", () => {
  // given
  const raised = ["Over-Extraction"];

  // when
  const standards = readCheckRules("judge-design-over-extraction", raised);

  // then
  assert.match(standards, /a called method is a fragment (and not a part )?where all 3 hold/);
  assert.doesNotMatch(standards, /Scoped Parameters|Leaked Details/);
});

test("should keep the unnamed part failure entries and drop the prediction failure entries when every module item is S5", () => {
  // given
  const whole = readCheckRules("judge-simplicity-module");

  // when
  const standards = readCheckRules("judge-simplicity-module", ["S5"]);

  // then
  assert.ok(standards.length < whole.length);
  assert.deepEqual(rulesNamingOnly(standards, "Unnamed Part Failure"), rulesNamingOnly(whole, "Unnamed Part Failure"));
  assert.deepEqual(rulesNamingOnly(standards, "Prediction Failure"), []);
  assert.deepEqual(rulesOf(standards).filter(namesNoFailure), rulesOf(whole).filter(namesNoFailure));
});

const wordsOf = standards => {
  const lines = standards.split("\n");
  const from = lines.indexOf("### Words");
  if (from < 0) return [];
  const rest = lines.slice(from + 1);
  const to = rest.findIndex(line => line.startsWith("### "));
  return (to < 0 ? rest : rest.slice(0, to)).filter(line => line.trim());
};

test("should give the verifier the words of the module judge whichever module checks the items raise", () => {
  // given
  const whole = readCheckRules("judge-simplicity-module");
  const subsets = [["S2"], ["S5"], ["S2", "S5"]];

  // when
  const cut = subsets.map(checks => readCheckRules("judge-simplicity-module", checks));

  // then
  assert.ok(wordsOf(whole).some(line => line.startsWith("- Part: ")));
  assert.ok(wordsOf(whole).some(line => line.startsWith("- Detail: ")));
  cut.forEach(standards => assert.deepEqual(wordsOf(standards), wordsOf(whole)));
  cut.forEach(standards => assert.equal(listHeadingsOf(standards)[0], "### Words"));
});

const ENTRY_BOUNDARY_JUDGE = "judge-design-entry-boundary";

test("should give the reader of a leaked details item of the entry boundary judge the leaked details entries and no incomplete mental model entry of its own", () => {
  // given
  const whole = readCheckRules(ENTRY_BOUNDARY_JUDGE);

  // when
  const standards = readCheckRules(ENTRY_BOUNDARY_JUDGE, ["D3"]);

  // then
  assert.ok(rulesOpeningWith(whole, "Leaked Details").length > 0);
  assert.deepEqual(rulesOpeningWith(standards, "Leaked Details"), rulesOpeningWith(whole, "Leaked Details"));
  assert.deepEqual(rulesOpeningWith(standards, "Incomplete Mental Model"), []);
  assert.deepEqual(rulesOpeningWith(standards, "Exclude Illegal States"), []);
  assert.ok(rulesOf(standards).some(line => line.startsWith("- Incomplete Mental Model and Leaked Details:")));
});

test("should give the reader of an incomplete mental model item of the entry boundary judge no leaked details entry", () => {
  // given
  const whole = readCheckRules(ENTRY_BOUNDARY_JUDGE);

  // when
  const standards = readCheckRules(ENTRY_BOUNDARY_JUDGE, ["S1"]);

  // then
  assert.deepEqual(rulesOpeningWith(standards, "Incomplete Mental Model"), rulesOpeningWith(whole, "Incomplete Mental Model"));
  assert.deepEqual(rulesOpeningWith(standards, "Leaked Details"), []);
});

test("should hold no rule in the verifier that raises a finding or files a copy in another application as a finding", () => {
  // given
  const verifier = "verifier";

  // when
  const standards = readCheckRules(verifier);

  // then
  assert.match(standards, /^## Reading rules/);
  assert.ok(rulesOf(standards).length > 0);
  assert.deepEqual(rulesOf(standards).filter(line => /\braise/i.test(line)), []);
  assert.deepEqual(rulesOf(standards).filter(line => /another application/.test(line)), []);
});
