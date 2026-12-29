import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./planned-review-fixture.mjs";

const { createCheckIdOfTheJudge, getAgentOfTheReview, JUDGES, listMarkersByCheckId } = await import(path.join(scripts, "review/judges/AgentsOfTheReview.mjs"));
const { CHECKS_BY_ID_MAP } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));
const { FAILURE_BY_MARKER_MAP } = await import(path.join(scripts, "checks/FailureMarkers.mjs"));
const { CHECKS_OF_THE_CODE_REVIEW } = await import(path.join(scripts, "../analyse-abstractions/ChecksOfTheCodeReview.mjs"));
const { JUDGE_TYPES } = await import(path.join(scripts, "review/prepare/ReviewFilter.mjs"));

const { listAgentFiles, PLUGIN_AGENTS_FOLDER } = await import(path.join(scripts, "ask/QuestionAgents.mjs"));

test("should hold a row for each of the 20 judges, whose agent file stands in the plugin", () => {
  // when
  const roles = JUDGES.map(({ role }) => role);

  // then
  assert.deepEqual([...roles].sort(), [...JUDGE_TYPES].sort());
  const agentNames = listAgentFiles(PLUGIN_AGENTS_FOLDER).map(filePath => fs.readFileSync(filePath, "utf8").match(/^name: (.+)$/m)?.[1]);
  assert.deepEqual(JUDGES.map(({ agent }) => agent).filter(agent => !agentNames.includes(agent)), []);
});

test("should name a known check and a known failure for each check of a judge", () => {
  // when
  const listed = JUDGES.flatMap(listMarkersByCheckId);

  // then
  for (const { checkId, marker } of listed) assert.ok(CHECKS_BY_ID_MAP[checkId] && FAILURE_BY_MARKER_MAP[marker], `${checkId} ${marker}`);
});

test("should list 1 check of the code review for each judge and failure, with the prevention checks before Leaked Details", () => {
  // given
  const { checkIds } = CHECKS_OF_THE_CODE_REVIEW;
  const owedIds = JUDGES.flatMap(judge => judge.markers.map(marker => createCheckIdOfTheJudge(marker, judge.role)));

  // when
  const position = checkId => checkIds.indexOf(checkId);

  // then
  assert.deepEqual(checkIds.slice(0, owedIds.length).sort(), [...owedIds].sort());
  assert.ok(position("HD/correctnessPrevention") < position("LD/designLeakedDetails"));
});

test("should list the checks that a script answers after those of the judges, each with a name that no judge has", () => {
  // when
  const { checkIds } = CHECKS_OF_THE_CODE_REVIEW;

  // then
  assert.deepEqual(checkIds.slice(-10), ["PF/exposedDomainTypes", "PF/appImportsInOut", "PF/spiImplementedInsideApp", "PF/testFileName", "PF/testNameWithNoShould", "PF/singleLetterName", "PF/methodNameWithARelatingWord", "UP/phaseCommentInProductionCode", "PF/noteOfWorkWithNoTicket", "IT/applicationRoot"]);
  assert.equal(new Set(checkIds).size, checkIds.length);
});

test("should give the verifier the model opus and stop on an agent that the review lacks", () => {
  // when
  const { model, effort } = getAgentOfTheReview("verifier");

  // then
  assert.deepEqual([model, effort], ["opus", "medium"]);
  assert.throws(() => getAgentOfTheReview("judge-shop"), /has no agent judge-shop/);
});
