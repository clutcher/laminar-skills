import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { formatItem } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));

const HARBOR_TIDES = "harbor/src/main/java/com/example/harbor/tides/TideTable.java";
const FERRY_TIDES = "ferry/src/main/java/com/example/ferry/tides/TideTable.java";
const FERRY_BERTHS = "ferry/src/main/java/com/example/ferry/berths/BerthPlan.java";

const createDecisionFinding = alsoAt => ({
  checkId: "S1", judgeType: "judge-simplicity-decision", confidence: "low", summary: "the harbor finds high water by its own offset table",
  file: HARBOR_TIDES, line: 14, shownName: "TideTable#highWaterAt", enclosingName: "TideTable", scale: "method", alsoAt,
});

const formatAlsoIn = alsoAt => formatItem([createDecisionFinding(alsoAt)], 1).split("\n").find(line => line.includes("Also in"));

test("should tell a same-named copy apart by its application in the Also in line", () => {
  // given
  const alsoAt = [
    { file: FERRY_TIDES, line: 14, shownName: "TideTable#highWaterAt", application: "ferry" },
    { file: FERRY_BERTHS, line: 11, shownName: "BerthPlan#nextFreeBerth", application: "ferry" },
  ];

  // when
  const alsoIn = formatAlsoIn(alsoAt);

  // then
  assert.equal(alsoIn.trim(), "- Also in `TideTable#highWaterAt` in application `ferry`; `BerthPlan#nextFreeBerth`.");
});

test("should tell a same-named copy apart by its file when it sits in the application of the judged method", () => {
  // given
  const harborCopy = "harbor/src/main/java/com/example/harbor/legacy/TideTable.java";
  const alsoAt = [{ file: harborCopy, line: 14, shownName: "TideTable#highWaterAt", application: "harbor", isInItsOwnApplication: true }];

  // when
  const alsoIn = formatAlsoIn(alsoAt);

  // then
  assert.equal(alsoIn.trim(), `- Also in \`TideTable#highWaterAt\` in \`${harborCopy}\`.`);
});
