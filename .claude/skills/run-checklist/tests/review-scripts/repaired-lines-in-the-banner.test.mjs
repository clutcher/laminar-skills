import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { countTheLineCheck } = await import(path.join(scripts, "review/render/sections/LineCheckOfTheRun.mjs"));

const THE_LINE_OF_THE_TILL = Object.freeze({ file: "shop/Till.java", line: 12 });

const createCheckedFinding = position => ({ finding: { position, check: "S2", reported: THE_LINE_OF_THE_TILL }, isDropped: false, repairedLines: [THE_LINE_OF_THE_TILL] });

test("should leave out the repaired lines of a finding when another finding took it in", () => {
  // given
  const checkedAnswers = [
    { judgeCallId: "U1", findings: [createCheckedFinding(0), createCheckedFinding(1)], coveredPaths: [] },
    { judgeCallId: "U2", findings: [createCheckedFinding(0)], coveredPaths: [] },
  ];

  // when
  const { repairedCount } = countTheLineCheck(checkedAnswers, [{ judgeCallId: "U1", position: 0 }]);

  // then
  assert.equal(repairedCount, 2);
});

test("should list what the line check dropped with the findings first and the covered paths after them", () => {
  // given
  const createDropped = check => ({ finding: { position: 0, check, reported: THE_LINE_OF_THE_TILL }, lines: [], isDropped: true });
  const checkedAnswers = [
    { judgeCallId: "U1", findings: [], coveredPaths: [createDropped("CD4")] },
    { judgeCallId: "U2", findings: [createDropped("S2")], coveredPaths: [] },
  ];

  // when
  const { dropped } = countTheLineCheck(checkedAnswers, []);

  // then
  assert.deepEqual(dropped.map(({ checkId }) => checkId), ["S2", "CD4"]);
});
