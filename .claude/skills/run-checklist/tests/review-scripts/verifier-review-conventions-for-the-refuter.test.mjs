import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readCheckRules, readVerifierReviewConventions, readVerifierReviewConventionsOfTheBody } = await import(path.join(scripts, "checks/CheckText.mjs"));
const { buildRefuteFileText } = await import(path.join(scripts, "review/merge/verify/RefuteFileText.mjs"));
const { VerifyHandOff } = await import(path.join(scripts, "review/merge/verify/VerifyHandOff.mjs"));

const BODY = [
  "## Reading rules",
  "",
  "### Patterns",
  "",
  "- Prediction Failure: a pattern entry of the verifier.",
  "",
  "### Review conventions",
  "",
  "- An entry for every check.",
  "- Prediction Failure and Unnamed Part Failure: an entry for 2 checks.",
  "- Fail Fast: an entry for a prevention check.",
  "",
  "## When to report",
].join("\n");

const A_POSSIBLE_FINDING = { displayName: "OrderDesk#placeOrder", scale: "METHOD", check: "S2", summary: "a claim", evidence: [{ file: "OrderDesk.java", line: 3, text: "placeOrder()" }] };

test("should give the refuter only the Review conventions that open with the name of the raised check", () => {
  // when
  const forPrediction = readVerifierReviewConventionsOfTheBody(BODY, ["S2"]);
  const forPrevention = readVerifierReviewConventionsOfTheBody(BODY, ["CP7"]);
  const forNesting = readVerifierReviewConventionsOfTheBody(BODY, ["S6"]);

  // then
  assert.equal(forPrediction, "### Review conventions\n- Prediction Failure and Unnamed Part Failure: an entry for 2 checks.");
  assert.equal(forPrevention, "### Review conventions\n- Fail Fast: an entry for a prevention check.");
  assert.equal(forNesting, "");
});

test("should take the entry for the refuter from the body of the verifier, word for word", () => {
  // given
  const rulesOfTheVerifier = readCheckRules("verifier");

  // when
  const forTheRefuter = readVerifierReviewConventions(["S5"]);

  // then
  const entries = forTheRefuter.split("\n").filter(line => line.startsWith("- "));
  assert.ok(entries.length > 0);
  for (const entry of entries) assert.ok(rulesOfTheVerifier.includes(entry));
});

test("should write the Rules block of the verifier after the rules of the judge and before the code under review", () => {
  // when
  const text = buildRefuteFileText({ possibleFinding: A_POSSIBLE_FINDING, item: null, judgeType: "judge-simplicity-method", rules: "## Method rules", verifierReviewConventions: "### Review conventions\n- Prediction Failure: an entry.", codeUnderReviewFile: { path: "/run/code-under-review/U1.md", text: "code" } });

  // then
  const judgeRules = text.indexOf("Rules: judge-simplicity-method");
  const verifierBlock = text.indexOf("Rules: verifier");
  assert.ok(judgeRules >= 0 && verifierBlock > judgeRules && text.indexOf("Code under review:") > verifierBlock);
});

test("should write no Rules block of the verifier where no entry names the check", () => {
  // when
  const text = buildRefuteFileText({ possibleFinding: A_POSSIBLE_FINDING, item: null, judgeType: "judge-simplicity-method", rules: "## Method rules", verifierReviewConventions: "", codeUnderReviewFile: { path: "/run/code-under-review/U1.md", text: "code" } });

  // then
  assert.equal(text.includes("Rules: verifier"), false);
});

test("should give the refuter no entry whose opening holds words beside the check names", () => {
  // given
  const body = BODY.replace("- Fail Fast: an entry for a prevention check.", "- Unnamed Part Failure where a class is new: an entry with words beside the check name.\n- Prediction Failure and a long name: an entry with words beside the check names.");

  // when
  const forTheRefuter = readVerifierReviewConventionsOfTheBody(body, ["S2", "S5"]);

  // then
  assert.equal(forTheRefuter, "### Review conventions\n- Prediction Failure and Unnamed Part Failure: an entry for 2 checks.");
});

const CARGO_DESK = "cargo/src/main/java/org/harbour/cargo/CargoDesk.java";
const CARGO_DESK_TEST = "cargo/src/test/java/org/harbour/cargo/CargoDeskTest.java";

const unnamedPartFinding = {
  number: 1,
  possibleFindingId: "U1|S5",
  codeUnderReviewId: "U1",
  judgeType: "judge-simplicity-method",
  check: "S5",
  displayName: "CargoDesk#loadContainer",
  scale: "METHOD",
  summary: "Weighing the container is a detail with no name among the steps of loading it.",
  confidence: "high",
  evidence: [{ file: CARGO_DESK, line: 12, text: "int weight = scale.weigh(container);" }],
};

const coveredLoading = {
  number: 2,
  codeUnderReviewId: "U2",
  check: "CD4",
  judgeType: "judge-correctness-test-plan",
  abstractionPlace: { file: CARGO_DESK, line: 10, displayName: "CargoDesk#loadContainer" },
  test: { file: CARGO_DESK_TEST, line: 20, displayName: "CargoDeskTest#shouldLoadTheContainerWhenTheShipHasRoom" },
  outcome: "a container is loaded onto a ship with room",
};

const cargoGroup = { id: "G1", judgeType: "judge-simplicity-method", possibleFindings: [unnamedPartFinding] };

const cargoItem = {
  id: "G1",
  number: 1,
  displayName: "CargoDesk#loadContainer",
  checks: ["S5"],
  consideredChecks: [],
  judgeType: "judge-simplicity-method",
  inChange: true,
  changedQuotedLines: `${CARGO_DESK}:12`,
  changedLines: `${CARGO_DESK}:10-14`,
  changedLinesByFileMap: { [CARGO_DESK]: "10-14" },
  belongingAnswers: [],
  quotedLines: [{ file: CARGO_DESK, line: 12, text: "int weight = scale.weigh(container);", context: [] }],
};

test("should write the Rules block of the verifier into the refute file of an S5 possible finding and into no covered path file", () => {
  // given
  const folder = createTemporaryFolder("laminar-verifier-block-");
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  fs.writeFileSync(path.join(folder, "code-under-review", "U1-judge-simplicity-method.md"), "code of the method");
  fs.writeFileSync(path.join(folder, "code-under-review", "U2-judge-correctness-test-plan.md"), "code of the application");
  const handOff = new VerifyHandOff(folder, { groups: [cargoGroup], items: [cargoItem], coveredPaths: [coveredLoading], everyCodeUnderReview: [{ id: "U1", judgeType: "judge-simplicity-method" }, { id: "U2", judgeType: "judge-correctness-test-plan" }] });

  // when
  handOff.writeTo();

  // then
  const refuteFile = fs.readFileSync(path.join(folder, "refute", "1.md"), "utf8");
  const coveredPathFile = fs.readFileSync(path.join(folder, "refute", "2.md"), "utf8");
  assert.ok(refuteFile.includes(`Rules: verifier\n\n${readVerifierReviewConventions(["S5"])}`));
  assert.equal(coveredPathFile.startsWith("Covered path: 2 · CD4 · "), true);
  assert.equal(coveredPathFile.includes("Rules: verifier"), false);
});
