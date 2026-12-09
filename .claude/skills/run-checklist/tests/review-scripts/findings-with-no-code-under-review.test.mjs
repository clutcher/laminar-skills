import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { scratchChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const BOOKING = "ferry/src/main/java/org/harbour/ferry/booking";

const FARE_TABLE_FILE = `${BOOKING}/FareTable.java`;

const FERRY_CHANGE = {
  [FARE_TABLE_FILE]: [
    "package org.harbour.ferry.booking;",
    "",
    "public class FareTable {",
    "",
    "    public int fareCentsFor(String routeCode) {",
    "        if (routeCode.equals(\"KH-OS-NIGHT\")) {",
    "            return 2400;",
    "        }",
    "        return 1850;",
    "    }",
    "}",
  ],
};

const NIGHT_ROUTE_LINE = 6;

const ID_OF_NO_CODE_UNDER_REVIEW = "U999";

const NIGHT_ROUTE_SUMMARY = "The night route fare is a rule the method decides inline.";

test.after(() => removeScratchRepositories());

const prepareTheFerryChange = () => {
  const { repository } = scratchChange({ "README.md": ["# Ferry"] }, FERRY_CHANGE);
  const runFolder = createTemporaryFolder("laminar-no-code-under-review-");
  const review = (...args) => execFileSync("node", [path.join(scripts, "runReview.mjs"), ...args, "--run", runFolder], { encoding: "utf8" });
  review("extract", "--repo", repository, "--range", "main...change");
  review("prepare");
  return { runFolder, review };
};

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const findTheFareMethod = runFolder => readJson(path.join(runFolder, "prepare.json")).codeUnderReview
  .find(codeUnderReview => codeUnderReview.displayName === "FareTable#fareCentsFor");

const buildNightRouteFinding = (codeUnderReviewId, check) => ({
  codeUnderReviewId,
  check,
  evidence: [{ file: FARE_TABLE_FILE, lines: [NIGHT_ROUTE_LINE] }],
  summary: NIGHT_ROUTE_SUMMARY,
  confidence: "high",
});

const mergeAndRender = (prepared, findings) => {
  const possibleFindingsFile = path.join(prepared.runFolder, "returns", "possible-findings.json");
  const verdictsFile = path.join(prepared.runFolder, "returns", "verdicts.json");
  fs.writeFileSync(possibleFindingsFile, JSON.stringify({ findings, notRun: [] }));
  fs.writeFileSync(verdictsFile, JSON.stringify({ verifierVerdict: "", verdicts: [{ itemId: "G1", decision: "keep" }] }));
  const mergeOutput = prepared.review("merge", "--findings", possibleFindingsFile);
  prepared.review("render", "--verdicts", verdictsFile);
  return {
    mergeOutput,
    merged: readJson(path.join(prepared.runFolder, "merge.json")),
    evidence: fs.readFileSync(path.join(prepared.runFolder, "review-evidence.md"), "utf8"),
    banner: fs.readFileSync(path.join(prepared.runFolder, "review.md"), "utf8").split("\n")[0],
    sarif: readJson(path.join(prepared.runFolder, "review.sarif")),
  };
};

test("should drop the finding and render the rest of the review when the finding names a code under review that prepare.json does not hold", () => {
  // given
  const prepared = prepareTheFerryChange();
  const fareMethod = findTheFareMethod(prepared.runFolder);
  const check = fareMethod.checks[0].id;
  const findings = [buildNightRouteFinding(fareMethod.id, check), buildNightRouteFinding(ID_OF_NO_CODE_UNDER_REVIEW, check)];

  // when
  const out = mergeAndRender(prepared, findings);

  // then
  assert.equal(out.sarif.runs[0].results.filter(result => result.message.text.endsWith(NIGHT_ROUTE_SUMMARY)).length, 1);
  assert.equal(out.merged.counts.droppedWithNoCodeUnderReview, 1);
  assert.deepEqual(out.merged.droppedWithNoCodeUnderReview.map(finding => [finding.codeUnderReviewId, finding.file, finding.line]), [[ID_OF_NO_CODE_UNDER_REVIEW, FARE_TABLE_FILE, NIGHT_ROUTE_LINE]]);
  assert.match(out.mergeOutput, /dropped by the line check, 1 dropped as their code under review is not in prepare\.json, /);
  assert.match(out.banner, /dropped by the line check, 1 dropped as their code under review is not in prepare\.json · run folder: /);
  assert.ok(out.evidence.split("\n").includes(`- \`${FARE_TABLE_FILE}:${NIGHT_ROUTE_LINE}\`, ${check}: its code under review ${ID_OF_NO_CODE_UNDER_REVIEW} is not in prepare.json`));
});

test("should write no count and no list of dropped findings with no code under review when every finding names a code under review of prepare.json", () => {
  // given
  const prepared = prepareTheFerryChange();
  const fareMethod = findTheFareMethod(prepared.runFolder);
  const findings = [buildNightRouteFinding(fareMethod.id, fareMethod.checks[0].id)];

  // when
  const out = mergeAndRender(prepared, findings);

  // then
  assert.equal("droppedWithNoCodeUnderReview" in out.merged.counts, false);
  assert.equal("droppedWithNoCodeUnderReview" in out.merged, false);
  assert.doesNotMatch(out.mergeOutput, /not in prepare\.json/);
  assert.doesNotMatch(out.banner, /not in prepare\.json/);
  assert.match(out.evidence, /## Dropped\n\nThe line check dropped no possible finding\./);
});
