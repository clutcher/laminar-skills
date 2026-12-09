import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";
import { codeUnderReviewOfThePrepareReturn } from "./prepare-return.mjs";

const { compactCodeUnderReview, compactIoPaths, compactScreenBatches } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { SCREEN_FIELDS_BY_CHECK_MAP } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));

const checksOf = (...ids) => ids.map(id => ({ id, fields: SCREEN_FIELDS_BY_CHECK_MAP[id] || [] }));

const THE_PREVENTION_CHECKS = checksOf("CP1", "CP3", "CP4", "CP6", "CP7");

const THE_LOCKER_REVIEW = [
  { id: "U1", abstractionId: "A3", judgeType: "judge-correctness-prevention", checks: THE_PREVENTION_CHECKS },
  { id: "U2", abstractionId: "A7", judgeType: "judge-correctness-prevention", checks: THE_PREVENTION_CHECKS },
  { id: "U3", abstractionId: "A7", judgeType: "judge-simplicity-method", checks: checksOf("S2", "S5") },
  { id: "U4", abstractionId: "core:lockers/src/LockerDesk.java:20", judgeType: "judge-design-leaked-details", checks: checksOf("D3") },
  { id: "U5", abstractionId: "io-paths:lockers/src/SlotStore.java:12", judgeType: "judge-performance-io-paths", checks: checksOf("P1", "P2") },
];

const THE_SCREEN_BATCHES = [{ id: "B1", abstractions: [{ abstractionId: "A3" }, { abstractionId: "A7" }, { abstractionId: "core:lockers/src/LockerDesk.java:20" }] }];

test("should name each judge type and each set of checks once however many calls share them", () => {
  // given
  const everyCodeUnderReview = THE_LOCKER_REVIEW;

  // when
  const compact = compactCodeUnderReview(everyCodeUnderReview, THE_SCREEN_BATCHES);

  // then
  assert.deepEqual(compact.judgeTypes, ["judge-correctness-prevention", "judge-simplicity-method", "judge-design-leaked-details", "judge-performance-io-paths"]);
  assert.deepEqual(compact.checkSets, [["CP1", "CP3", "CP4", "CP6", "CP7"], ["S2", "S5"], ["D3"], ["P1", "P2"]]);
  assert.deepEqual(compact.list.slice(0, 3), [[1, 3, 0, 0, {}], [2, 7, 0, 0, {}], [3, 7, 1, 1]]);
});

test("should keep the id of a relation the screen reads and drop the id of one no screen reads", () => {
  // given
  const everyCodeUnderReview = THE_LOCKER_REVIEW;

  // when
  const unpackedCodeUnderReview = codeUnderReviewOfThePrepareReturn({ codeUnderReview: compactCodeUnderReview(everyCodeUnderReview, THE_SCREEN_BATCHES) });

  // then
  assert.deepEqual(unpackedCodeUnderReview.map(judgeCall => judgeCall.abstraction), [3, 7, 7, "core:lockers/src/LockerDesk.java:20", 0]);
});

test("should carry an end method and the count of its end calls, and a screen batch by its count of abstractions", () => {
  // given
  const everyIoPathsCodeUnderReview = [{ id: "U5", end: { id: "E2" }, calls: [{ id: "E2.1" }, { id: "E2.2" }, { id: "E2.3" }] }];

  // when
  const forms = [compactIoPaths(everyIoPathsCodeUnderReview), compactScreenBatches(THE_SCREEN_BATCHES)];

  // then
  assert.deepEqual(forms, [[[5, 2, 3]], [3]]);
});

test("should mark a core operation with an output of its own as not screened, so its leaked details check starts beside the screen", () => {
  // given
  const coreOperationWithItsOwnOutput = { id: "U4", abstractionId: "core:lockers/src/LockerDesk.java:20", judgeType: "judge-design-leaked-details", checks: [{ id: "D3", fields: [] }] };

  // when
  const compact = compactCodeUnderReview([coreOperationWithItsOwnOutput], THE_SCREEN_BATCHES);

  // then
  assert.deepEqual(compact.list, [[4, "core:lockers/src/LockerDesk.java:20", 0, 0]]);
});

test("should carry the gate of an adapter operation that the screen asks a question of its own", () => {
  // given
  const adapterOperation = { id: "U6", abstractionId: "in-out:lockers/src/LockerController.java:31", judgeType: "judge-design-leaked-details", checks: [{ id: "D3", fields: ["decidesBusinessRule"] }] };

  // when
  const compact = compactCodeUnderReview([adapterOperation], [{ id: "B1", abstractions: [{ abstractionId: "in-out:lockers/src/LockerController.java:31" }] }]);

  // then
  assert.deepEqual(compact.list, [[6, "in-out:lockers/src/LockerController.java:31", 0, 0, { D3: ["decidesBusinessRule"] }]]);
});
