import test, { after } from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

after(removeScratchRepositories);

const SOURCE = "parcel-desk/src/main/java/com/example/parcel";
const LABELS = `${SOURCE}/labels`;

const FEES_AND_ROUTES = "The labels folder also holds the fees and the routes.";
const FEES = "The folder claims labels but holds the fees.";
const ROUTES = "The folder claims labels but holds the routes.";

const javaClass = (packageName, name) => [`package ${packageName};`, "", `public class ${name} {`, "  public int count() {", "    return 3;", "  }", "}"];

const BASE = {
  "parcel-desk/pom.xml": ["<project><artifactId>parcel-desk</artifactId></project>"],
  [`${SOURCE}/booking/CarrierBooking.java`]: javaClass("com.example.parcel.booking", "CarrierBooking"),
};

const CHANGE = Object.fromEntries(["LabelPrinter", "FeeTable", "FeeRate", "CourierRoute", "RouteStop"]
  .map(name => [`${LABELS}/${name}.java`, javaClass("com.example.parcel.labels", name)]));

const prepareTheChange = () => planTheReviewOfAChange(BASE, CHANGE);

const findIdOfTheCall = (planned, judgeType) => planned.findJudgeCall(judgeType, LABELS).id;

const buildFinding = (judgeCallId, summary, partByNameMap, fields = {}) => ({
  check: "S5", judgeCallId, summary, confidence: "high", inChange: true,
  evidence: Object.keys(partByNameMap).map(name => ({ file: `${LABELS}/${name}.java` })),
  belongingAnswers: Object.entries(partByNameMap).map(([name, part]) => `${name}.java: detail of ${part}`),
  ...fields,
});

const readTheReports = async (planned, findings) => {
  const { review, evidence, sarifResults } = await answerTheReview(planned, { findings });
  return { review, evidence, results: sarifResults };
};

test("should hold the same 2 findings in the banner and in every report when the inner abstractions judge splits what the folder judge found as 1", async () => {
  // given
  const planned = prepareTheChange();
  const folderCallId = findIdOfTheCall(planned, "judge-simplicity-module");
  const innerCallId = findIdOfTheCall(planned, "judge-simplicity-module-inner-abstractions");
  const findings = [
    buildFinding(folderCallId, FEES_AND_ROUTES, { FeeTable: "fees", FeeRate: "fees", CourierRoute: "routes", RouteStop: "routes" }),
    buildFinding(innerCallId, FEES, { FeeTable: "fees", FeeRate: "fees" }, { missingName: "parcel fees", details: ["FeeTable.java", "FeeRate.java"] }),
    buildFinding(innerCallId, ROUTES, { CourierRoute: "routes", RouteStop: "routes" }, { missingName: "courier routes", details: ["CourierRoute.java", "RouteStop.java"] }),
  ];

  // when
  const { review, evidence, results } = await readTheReports(planned, findings);

  // then
  assert.ok(review.includes(`findings: ${results.length} kept`));
  for (const summary of [FEES_AND_ROUTES, ROUTES]) {
    assert.ok(review.includes(summary));
    assert.ok(evidence.includes(summary));
    assert.ok(results.some(result => result.message.text.includes(summary)));
  }
  assert.equal(results.filter(result => result.ruleId.includes("S5")).length, 2);
});

test("should print the missing name and the details of the joined finding in the evidence report beside its summary", async () => {
  // given
  const planned = prepareTheChange();
  const findings = [
    buildFinding(findIdOfTheCall(planned, "judge-simplicity-module"), FEES_AND_ROUTES, { FeeTable: "fees" }),
    buildFinding(findIdOfTheCall(planned, "judge-simplicity-module-inner-abstractions"), FEES, { FeeTable: "fees", FeeRate: "fees" }, { missingName: "parcel fees", details: ["FeeTable.java", "FeeRate.java"] }),
  ];

  // when
  const { evidence } = await readTheReports(planned, findings);

  // then
  assert.ok(evidence.includes([
    `Also found by the other judge of this abstraction: ${FEES}`,
    "Its missing name: parcel fees",
    "Its details:",
    "- FeeTable.java",
    "- FeeRate.java",
  ].join("\n")));
});

test("should print only the summary of the joined finding when it holds no missing name and no details", async () => {
  // given
  const planned = prepareTheChange();
  const findings = [
    buildFinding(findIdOfTheCall(planned, "judge-simplicity-module"), FEES_AND_ROUTES, { FeeTable: "fees" }, { confidence: "moderate", whatWouldConfirm: "a second fee file" }),
    buildFinding(findIdOfTheCall(planned, "judge-simplicity-module-inner-abstractions"), FEES, { FeeTable: "fees" }, { missingName: "parcel fees", details: ["FeeTable.java"] }),
  ];

  // when
  const { evidence } = await readTheReports(planned, findings);

  // then
  assert.ok(evidence.includes(`Also found by the other judge of this abstraction: ${FEES_AND_ROUTES}`));
  assert.ok(!evidence.includes("Its missing name:"));
  assert.ok(!evidence.includes("Its details:"));
});
