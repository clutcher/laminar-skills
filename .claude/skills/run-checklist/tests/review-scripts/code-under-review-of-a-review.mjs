import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { readTrackOfTheJudge } = await import(path.join(scripts, "checks/JudgeType.mjs"));
const { writeCostPlanOfTheReview } = await import(path.join(scripts, "review/judges/CostOfTheReview.mjs"));
const { COST_PLAN_FILE } = await import(path.join(scripts, "review/judges/cost/CostPlan.mjs"));
const { REACHING_TESTS } = await import(path.join(scripts, "enrichments/declarations/ReachingTests.mjs"));
const { JudgedAbstraction } = await import(path.join(scripts, "review/judges/JudgedAbstraction.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));

const listNames = (item, role) => item.items.listByRole(role).map(({ name }) => name);

const describeReachingTest = test => ({
  path: test.place.source,
  kind: test.kind,
  methods: listNames(test, "testMethod"),
  changedInTheChange: test.items.findByRole("isChangedToo") !== undefined,
});

// The text and the further files of a call are written where a test first reads them.
function describeJudgeCall(judgeCall, review) {
  const listJudged = () => judgeCall.target.ids.map(id => new JudgedAbstraction(new TargetAbstractionIds([id]), review.given));
  return {
    id: judgeCall.id,
    judgeType: judgeCall.judgeType,
    track: readTrackOfTheJudge(judgeCall.judgeType),
    displayName: judgeCall.shownName,
    name: judgeCall.name,
    path: judgeCall.path,
    scale: judgeCall.judged.scaleWord,
    changeKind: judgeCall.judged.changeWord,
    isTest: judgeCall.judged.isTest,
    abstractionId: judgeCall.target.ids[0],
    abstractionIds: judgeCall.target.ids,
    checks: judgeCall.checkIds.map(id => ({ id })),
    judgeCall,
    get text() {
      return judgeCall.text;
    },
    get filesBeside() {
      judgeCall.text;
      return judgeCall.filesBeside;
    },
    get boundaries() {
      return listJudged().map(judged => ({ path: judged.path, name: judged.name, displayName: judged.shownName }));
    },
    // Where a walk that the message rests on stopped.
    get stops() {
      return listJudged().flatMap(judged => judged.listItems(REACHING_TESTS, "leftOut")).filter(({ text }) => text !== undefined).map(({ text }) => text);
    },
    get tests() {
      return listJudged().flatMap(judged => judged.listItems(REACHING_TESTS, "test")).map(describeReachingTest);
    },
  };
}

// 1 entry for each call of a judge of a planned review, with what the judge is asked and what it reads.
export const listCodeUnderReview = review => review.judgeCalls.map(judgeCall => describeJudgeCall(judgeCall, review));

export function readCostPlanOfTheReview(review) {
  writeCostPlanOfTheReview(review.runFolder, { ...review.built, runFacts: review.runFacts });
  return JSON.parse(fs.readFileSync(path.join(review.runFolder, COST_PLAN_FILE), "utf8"));
}
