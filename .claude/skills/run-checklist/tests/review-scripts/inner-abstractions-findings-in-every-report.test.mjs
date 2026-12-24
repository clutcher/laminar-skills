import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const REVIEW = path.join(scripts, "runReview.mjs");
const SOURCE = "parcel-desk/src/main/java/com/example/parcel";
const LABELS = `${SOURCE}/labels`;

const FEES_AND_ROUTES = "The labels folder also holds the fees and the routes.";
const FEES = "The folder claims labels but holds the fees.";
const ROUTES = "The folder claims labels but holds the routes.";

const runFolders = [];

after(() => {
  removeScratchRepositories();
  for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const javaClass = (packageName, name) => [`package ${packageName};`, "", `public class ${name} {`, "  public int count() {", "    return 3;", "  }", "}"];

const BASE = {
  "parcel-desk/pom.xml": ["<project><artifactId>parcel-desk</artifactId></project>"],
  [`${SOURCE}/booking/CarrierBooking.java`]: javaClass("com.example.parcel.booking", "CarrierBooking"),
};

const CHANGE = Object.fromEntries(["LabelPrinter", "FeeTable", "FeeRate", "CourierRoute", "RouteStop"]
  .map(name => [`${LABELS}/${name}.java`, javaClass("com.example.parcel.labels", name)]));

const runReview = (...args) => execFileSync("node", [REVIEW, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

const prepareTheChange = () => {
  const runFolder = createTemporaryFolder("laminar-every-report-run-");
  runFolders.push(runFolder);
  runReview("extract", "--run", runFolder, "--repo", scratchChange(BASE, CHANGE).repository, "--range", "main...change");
  runReview("prepare", "--run", runFolder);
  return runFolder;
};

const findIdOfTheCall = (runFolder, judgeType) => JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")).codeUnderReview
  .find(call => call.judgeType === judgeType && call.path === LABELS).id;

const buildFinding = (codeUnderReviewId, summary, partByNameMap, fields = {}) => ({
  check: "S5", codeUnderReviewId, summary, confidence: "high", inChange: true,
  evidence: Object.keys(partByNameMap).map(name => ({ file: `${LABELS}/${name}.java` })),
  belongingAnswers: Object.entries(partByNameMap).map(([name, part]) => `${name}.java: detail of ${part}`),
  ...fields,
});

const writeJson = (file, value) => {
  fs.writeFileSync(file, JSON.stringify(value));
  return file;
};

const readTheReports = (runFolder, findings) => {
  runReview("merge", "--run", runFolder, "--findings", writeJson(path.join(runFolder, "possible-findings.json"), { findings, covered: [], notRun: [] }));
  const refutations = findings.map((_, at) => ({ possibleFinding: at + 1, answer: "not refuted", reason: "it holds" }));
  runReview("render", "--run", runFolder, "--verdicts", writeJson(path.join(runFolder, "verdicts.json"), { refutations, verdicts: [], notVerified: [] }));
  const readReport = name => fs.readFileSync(path.join(runFolder, name), "utf8");
  return { review: readReport("review.md"), evidence: readReport("review-evidence.md"), results: JSON.parse(readReport("review.sarif")).runs[0].results };
};

test("should hold the same 2 findings in the banner and in every report when the inner judge splits what the folder judge found as 1", () => {
  // given
  const runFolder = prepareTheChange();
  const folderCallId = findIdOfTheCall(runFolder, "judge-simplicity-module");
  const innerCallId = findIdOfTheCall(runFolder, "judge-simplicity-module-inner-abstractions");
  const findings = [
    buildFinding(folderCallId, FEES_AND_ROUTES, { FeeTable: "fees", FeeRate: "fees", CourierRoute: "routes", RouteStop: "routes" }),
    buildFinding(innerCallId, FEES, { FeeTable: "fees", FeeRate: "fees" }, { missingName: "parcel fees", details: ["FeeTable.java", "FeeRate.java"] }),
    buildFinding(innerCallId, ROUTES, { CourierRoute: "routes", RouteStop: "routes" }, { missingName: "courier routes", details: ["CourierRoute.java", "RouteStop.java"] }),
  ];

  // when
  const { review, evidence, results } = readTheReports(runFolder, findings);

  // then
  assert.ok(review.includes(`findings: ${results.length} kept`));
  for (const summary of [FEES_AND_ROUTES, ROUTES]) {
    assert.ok(review.includes(summary));
    assert.ok(evidence.includes(summary));
    assert.ok(results.some(result => result.message.text.includes(summary)));
  }
  assert.equal(results.filter(result => result.ruleId.includes("S5")).length, 2);
});

test("should print the missing name and the details of the joined finding in the evidence report beside its summary", () => {
  // given
  const runFolder = prepareTheChange();
  const findings = [
    buildFinding(findIdOfTheCall(runFolder, "judge-simplicity-module"), FEES_AND_ROUTES, { FeeTable: "fees" }),
    buildFinding(findIdOfTheCall(runFolder, "judge-simplicity-module-inner-abstractions"), FEES, { FeeTable: "fees", FeeRate: "fees" }, { missingName: "parcel fees", details: ["FeeTable.java", "FeeRate.java"] }),
  ];

  // when
  const { evidence } = readTheReports(runFolder, findings);

  // then
  assert.ok(evidence.includes([
    `Also found by the other judge of this abstraction: ${FEES}`,
    "Its missing name: parcel fees",
    "Its details:",
    "- FeeTable.java",
    "- FeeRate.java",
  ].join("\n")));
});

test("should print only the summary of the joined finding when it holds no missing name and no details", () => {
  // given
  const runFolder = prepareTheChange();
  const findings = [
    buildFinding(findIdOfTheCall(runFolder, "judge-simplicity-module"), FEES_AND_ROUTES, { FeeTable: "fees" }, { confidence: "moderate", whatWouldConfirm: "a second fee file" }),
    buildFinding(findIdOfTheCall(runFolder, "judge-simplicity-module-inner-abstractions"), FEES, { FeeTable: "fees" }, { missingName: "parcel fees", details: ["FeeTable.java"] }),
  ];

  // when
  const { evidence } = readTheReports(runFolder, findings);

  // then
  assert.ok(evidence.includes(`Also found by the other judge of this abstraction: ${FEES_AND_ROUTES}`));
  assert.ok(!evidence.includes("Its missing name:"));
  assert.ok(!evidence.includes("Its details:"));
});
