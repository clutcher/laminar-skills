import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { listPlannedCalls } = await import(path.join(scripts, "review/judges/cost/PlannedCalls.mjs"));
const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { CORE_OPERATION } = await import(path.join(scripts, "enrichments/declarations/CoreOperation.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));

const SCHEMA = "fleet/src/main/resources/graphql/fleet.graphqls";

const createAbstraction = (id, scale, line, fields = {}) => {
  const place = { source: SCHEMA, fromLine: line, toLine: line };
  return { id, scale, name: id, namePlace: place, places: [place], ...fields };
};

const listFlags = (abstractions, judgeCall, enrichments = new EnrichmentsFile()) => listPlannedCalls({
  abstractionsFile: new AbstractionsFile({ sources: [{ path: SCHEMA, lineCount: 40 }], abstractions, changes: [], relations: [] }),
  enrichments,
  runFacts: { mode: "REPOSITORY", target: "", applicationRoots: [], judgedOrder: abstractions.map(({ id }) => ({ id })), judgeCalls: [{ id: "U1", ...judgeCall }] },
}).map(({ isAboutAFileJudgedWhole }) => isAboutAFileJudgedWhole);

const WHOLE_TYPE = createAbstraction("Bike", "class", 5, { reviewScope: "whole" });
const FIELD = createAbstraction("frameClass", "variable", 10, { enclosingAbstractionId: "Bike" });
const UNCHANGED_METHOD = createAbstraction("lendBike", "method", 12, { enclosingAbstractionId: "Bike", reviewScope: "context only" });

for (const { words, target, judgeType, isCounted } of [
  { words: "count an entry boundary when the type of its field is judged whole", target: FIELD, judgeType: "judge-design-entry-boundary", isCounted: true },
  { words: "count a call that starts from an unchanged method when its type is judged whole", target: UNCHANGED_METHOD, judgeType: "judge-simplicity-method", isCounted: true },
  { words: "not count the call of a changed member when only its type is judged whole", target: FIELD, judgeType: "judge-simplicity-variable", isCounted: false },
]) {
  test(`should ${words}`, () => {
    // when
    const flags = listFlags([WHOLE_TYPE, target], { judgeType, checkIds: ["S1"], target: { ids: [target.id] } });

    // then
    assert.deepEqual(flags, [isCounted]);
  });
}

test("should not count a call on the changed operations of a core type when only the type is judged whole", () => {
  // given
  const operationsOfTheType = [WHOLE_TYPE.id, FIELD.id];
  const enrichments = new EnrichmentsFile();
  enrichments.addEnrichment(CORE_OPERATION.createEnrichment([
    { role: "type", recordId: WHOLE_TYPE.id, place: WHOLE_TYPE.namePlace },
    { role: "implementation", name: "BikeResolver", place: { source: "fleet/src/main/java/BikeResolver.java", fromLine: 3, toLine: 9 } },
    { role: "core", place: { source: "fleet/src/main" } },
  ], new TargetAbstractionIds(operationsOfTheType)));

  // when
  const flags = listFlags([WHOLE_TYPE, FIELD], { judgeType: "judge-design-leaked-details", checkIds: ["D3"], enrichment: "coreOperation", target: { ids: operationsOfTheType } }, enrichments);

  // then
  assert.deepEqual(flags, [false]);
});
