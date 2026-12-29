import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readCheckRules, readVerifierReviewConventions, readVerifierReviewConventionsOfTheBody } = await import(path.join(scripts, "checks/CheckText.mjs"));
const { buildCoveredPathFileText, buildRefuteFileText } = await import(path.join(scripts, "review/findings/second-look/RefuteFileText.mjs"));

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

const A_FINDING = { shownName: "OrderDesk#placeOrder", scale: "method", checkId: "S2", summary: "a claim", citedLines: [{ file: "OrderDesk.java", line: 3, text: "placeOrder()" }] };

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
  const text = buildRefuteFileText({ finding: A_FINDING, group: {}, judgeType: "judge-simplicity-method", rules: "## Method rules", verifierReviewConventions: "### Review conventions\n- Prediction Failure: an entry.", codeUnderReviewFile: { path: "/run/code-under-review/U1.md", text: "code" } });

  // then
  const judgeRules = text.indexOf("Rules: judge-simplicity-method");
  const verifierBlock = text.indexOf("Rules: verifier");
  assert.ok(judgeRules >= 0 && verifierBlock > judgeRules && text.indexOf("Code under review:") > verifierBlock);
});

test("should write no Rules block of the verifier where no entry names the check", () => {
  // when
  const text = buildRefuteFileText({ finding: A_FINDING, group: {}, judgeType: "judge-simplicity-method", rules: "## Method rules", verifierReviewConventions: "", codeUnderReviewFile: { path: "/run/code-under-review/U1.md", text: "code" } });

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

test("should write no Rules block of the verifier into the file of a covered path", () => {
  // given
  const covered = { number: 2, checkId: "CD4", shownName: "CargoDesk#loadContainer", file: "CargoDesk.java", line: 10, test: { file: "CargoDeskTest.java", line: 20, callingTestNames: [] }, outcome: "a container is loaded", citedLines: [] };

  // when
  const text = buildCoveredPathFileText({ covered, judgeType: "judge-correctness-test-plan", rules: "## Test rules", codeUnderReviewFile: { path: "/run/code-under-review/U2.md", text: "code" } });

  // then
  assert.equal(text.includes("Rules: verifier"), false);
});
