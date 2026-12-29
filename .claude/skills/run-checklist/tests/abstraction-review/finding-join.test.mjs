import test from "node:test";
import assert from "node:assert/strict";
import { createAbstraction, createAbstractionsFile, DOCUMENT_SOURCE } from "./abstractionsFixture.mjs";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import { TargetAbstractionIds } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/TargetAbstractionIds.mjs";
import { Finding } from "../../../../../plugins/laminar/skills/review/scripts/results/Finding.mjs";
import { listStandingFindings } from "../../../../../plugins/laminar/skills/review/scripts/results/StandingFindings.mjs";
import { joinFindings } from "../../../../../plugins/laminar/skills/review/scripts/results/joins/FindingJoining.mjs";

const JOINING_CHECK_ID = "IM/decisionInSeveralPlaces";

const OTHER_CHECK_ID = "UP/detailsAmongParts";

const PRICE_ID = "design:/price";

const BANNER_ID = "design:/banner";

const NOTE_ID = "design:/note";

const LIST_ID = "design:/price-list";

const INDEXED_FILE = new AbstractionsFile(createAbstractionsFile([PRICE_ID, BANNER_ID, NOTE_ID, LIST_ID].map(id => createAbstraction({ id }))));

const createCitation = (recordId, line) => ({ field: "statements", recordId, place: { source: DOCUMENT_SOURCE, fromLine: line, toLine: line } });

function createFinding(id, recordId, { checkId = JOINING_CHECK_ID, state = "fail", claim = `claim of ${id}`, lines = [], keeper, shownEvidence } = {}) {
  const citations = lines.map(line => createCitation(recordId, line));
  return new Finding({ id, checkId, failure: "Incomplete Mental Model", target: new TargetAbstractionIds([recordId]), reportedAt: { recordId }, state, claim, citations, keeper, shownEvidence });
}

function join(findings, { indexedFile = INDEXED_FILE, unsent = [] } = {}) {
  let lastNumber = findings.length;
  return joinFindings(findings, { joiningCheckIds: new Set([JOINING_CHECK_ID]), indexedFile, unsent, sourcePaths: [DOCUMENT_SOURCE], createNextId: () => `F${++lastNumber}` });
}

const createFindingThatCites = (id, recordId, citations) => new Finding({ ...createFinding(id, recordId), citations: citations.map(([citedId, line]) => createCitation(citedId, line)) });

function createFileWithARecordThatIsNotJudged({ contextId, removedId }) {
  const abstractions = [PRICE_ID, BANNER_ID, NOTE_ID, LIST_ID].map(id => createAbstraction({ id, ...(id === contextId ? { reviewScope: "context only" } : {}) }));
  const changes = removedId === undefined ? [] : [{ abstractionId: removedId, kind: "removed" }];
  return new AbstractionsFile(createAbstractionsFile(abstractions, [], changes));
}

const listPlaces = ({ joinedFindings }) => joinedFindings.map(({ reportedAt, joinedRecordIds }) => [reportedAt.recordId, joinedRecordIds]);

const listStandingIds = findings => {
  const { findingByIdMap, joinedFindings } = join(findings);
  const content = { checkResults: [{ findings: findings.map(({ id }) => findingByIdMap.get(id)) }], joinedFindings };
  return listStandingFindings(content, INDEXED_FILE).map(({ id }) => id);
};

const listJoinedInto = ({ findingByIdMap }) => Object.fromEntries([...findingByIdMap.values()].map(finding => [finding.id, finding.joinedInto]));

test("should join under the keeper every finding of 1 check that names it or stands on it", () => {
  // given
  const findings = [createFinding("F1", PRICE_ID, { checkId: OTHER_CHECK_ID, keeper: LIST_ID, claim: "The till changes it." }), createFinding("F2", LIST_ID, { checkId: OTHER_CHECK_ID, claim: "The shop changes it." })];

  // when
  const { joinedFindings } = join(findings);

  // then
  assert.deepEqual(joinedFindings.map(({ id, reportedAt, joinedRecordIds, claim }) => [id, reportedAt.recordId, joinedRecordIds, claim]), [["F3", LIST_ID, [PRICE_ID], "The till changes it. The shop changes it."]]);
});

test("should keep 2 findings of 1 check on 1 target when they name no keeper and share no citation", () => {
  // given
  const findings = [createFinding("F1", PRICE_ID, { lines: [3] }), createFinding("F2", PRICE_ID, { lines: [5] })];

  // when
  const joined = join(findings);

  // then
  assert.deepEqual([joined.joinedFindings, listJoinedInto(joined)], [[], { F1: undefined, F2: undefined }]);
});

test("should join a chain of 3 findings that share citations under the first cited place", () => {
  // given
  const findings = [
    createFinding("F1", BANNER_ID, { lines: [2, 4] }),
    createFinding("F2", PRICE_ID, { lines: [1] }),
    createFinding("F3", PRICE_ID, { lines: [1] }),
  ];
  findings[2] = new Finding({ ...findings[2], citations: [createCitation(PRICE_ID, 1), createCitation(BANNER_ID, 2)] });

  // when
  const joined = join(findings);

  // then
  assert.deepEqual(joined.joinedFindings.map(({ id, reportedAt, joinedRecordIds }) => [id, reportedAt.recordId, joinedRecordIds]), [["F4", PRICE_ID, [BANNER_ID]]]);
  assert.deepEqual(listJoinedInto(joined), { F1: "F4", F2: "F4", F3: "F4", F4: undefined });
});

test("should make no joined finding when a lone finding says nothing else than itself", () => {
  // given
  const findings = [createFinding("F1", PRICE_ID, { lines: [3] })];

  // when
  const { joinedFindings, findingByIdMap } = join(findings);

  // then
  assert.deepEqual([joinedFindings, findingByIdMap.get("F1")], [[], findings[0]]);
});

test("should take a question into the failure when they share a citation and leave the failure as it is", () => {
  // given
  const failure = createFinding("F1", PRICE_ID, { lines: [3] });
  const question = createFinding("F2", PRICE_ID, { state: "to consider", lines: [3] });

  // when
  const { joinedFindings, findingByIdMap } = join([failure, question]);

  // then
  assert.deepEqual([joinedFindings, findingByIdMap.get("F1"), findingByIdMap.get("F2").joinedInto], [[], failure, "F1"]);
});

test("should join the questions that share a citation when no failure shares it", () => {
  // given
  const findings = [createFinding("F1", PRICE_ID, { state: "to consider", lines: [3] }), createFinding("F2", PRICE_ID, { state: "to consider", lines: [3] })];

  // when
  const { joinedFindings } = join(findings);

  // then
  assert.deepEqual(joinedFindings.map(({ state, claim }) => [state, claim]), [["to consider", "claim of F1"]]);
});

test("should change no finding of a join but for the id of the finding that took it in", () => {
  // given
  const findings = [createFinding("F1", PRICE_ID, { keeper: LIST_ID, lines: [3] }), createFinding("F2", BANNER_ID, { keeper: LIST_ID, lines: [5] })];

  // when
  const { findingByIdMap } = join(findings);

  // then
  assert.deepEqual(findingByIdMap.get("F1"), findings[0].createFindingWithItsJoin("F3"));
});

test("should report a lone finding under the first piece of data when the file holds no abstraction for the keeper", () => {
  // when
  const { joinedFindings } = join([createFinding("F1", PRICE_ID, { keeper: "design:/store" }), createFinding("F2", BANNER_ID, { keeper: "design:/store" })]);

  // then
  assert.deepEqual(joinedFindings.map(({ reportedAt, joinedRecordIds }) => [reportedAt.recordId, joinedRecordIds]), [[PRICE_ID, [BANNER_ID]]]);
});

test("should put a finding that was joined by keeper before a later finding of its record", () => {
  // given
  const keeper = "design:/store";
  const findings = [createFinding("F1", PRICE_ID, { keeper }), createFinding("F2", PRICE_ID), createFinding("F3", BANNER_ID, { keeper })];

  // when
  const standingIds = listStandingIds(findings);

  // then
  assert.deepEqual(standingIds, ["F4", "F2"]);
});

test("should put a finding that was joined by a citation after an earlier finding of its record", () => {
  // given
  const findings = [createFinding("F1", PRICE_ID, { lines: [1] }), createFinding("F2", PRICE_ID, { lines: [5] }), createFinding("F3", PRICE_ID, { lines: [1] })];

  // when
  const standingIds = listStandingIds(findings);

  // then
  assert.deepEqual(standingIds, ["F2", "F4"]);
});

test("should join a chain that a fourth finding closes and take the first member in the order of the findings", () => {
  // given
  const findings = [
    createFindingThatCites("F1", BANNER_ID, [[BANNER_ID, 2]]),
    createFindingThatCites("F2", PRICE_ID, [[PRICE_ID, 1]]),
    createFindingThatCites("F3", NOTE_ID, [[BANNER_ID, 2], [NOTE_ID, 3]]),
    createFindingThatCites("F4", NOTE_ID, [[PRICE_ID, 1], [NOTE_ID, 3]]),
  ];

  // when
  const joined = join(findings);

  // then
  assert.deepEqual(listJoinedInto(joined), { F1: "F5", F2: "F5", F3: "F5", F4: "F5", F5: undefined });
  assert.deepEqual(joined.joinedFindings[0].target.ids, [BANNER_ID]);
});

for (const [condition, choices] of [
  ["is given as context", { indexedFile: createFileWithARecordThatIsNotJudged({ contextId: LIST_ID }) }],
  ["is removed", { indexedFile: createFileWithARecordThatIsNotJudged({ removedId: LIST_ID }) }],
  ["is narrowed for the check", { unsent: [{ checkId: OTHER_CHECK_ID, target: new TargetAbstractionIds([LIST_ID]), notCheckedReason: { cause: "narrowed by the project" } }] }],
]) {
  test(`should report a finding that was joined by keeper under its first member when the keeper ${condition}`, () => {
    // given
    const findings = [createFinding("F1", PRICE_ID, { checkId: OTHER_CHECK_ID, keeper: LIST_ID }), createFinding("F2", BANNER_ID, { checkId: OTHER_CHECK_ID, keeper: LIST_ID })];

    // when
    const joined = join(findings, choices);

    // then
    assert.deepEqual(listPlaces(joined), [[PRICE_ID, [BANNER_ID]]]);
  });
}

test("should report a finding that was joined by a citation under the first cited record that is judged when the record cited first is removed", () => {
  // given
  const findings = [createFindingThatCites("F1", PRICE_ID, [[BANNER_ID, 1], [NOTE_ID, 2]]), createFindingThatCites("F2", PRICE_ID, [[BANNER_ID, 1]])];

  // when
  const joined = join(findings, { indexedFile: createFileWithARecordThatIsNotJudged({ removedId: BANNER_ID }) });

  // then
  assert.deepEqual(listPlaces(joined), [[NOTE_ID, [BANNER_ID, PRICE_ID]]]);
  assert.deepEqual(joined.joinedFindings[0].citations.map(({ recordId }) => recordId), [BANNER_ID, NOTE_ID]);
});

test("should report a finding under its own record when no cited record is judged", () => {
  // given
  const findings = [createFindingThatCites("F1", PRICE_ID, [[BANNER_ID, 1]]), createFindingThatCites("F2", PRICE_ID, [[BANNER_ID, 1]])];

  // when
  const joined = join(findings, { indexedFile: createFileWithARecordThatIsNotJudged({ contextId: BANNER_ID }) });

  // then
  assert.deepEqual(listPlaces(joined), [[PRICE_ID, [BANNER_ID]]]);
});
