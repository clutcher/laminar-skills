import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createSessionAgentsFolder, readChecksByFailure, SHIPPED_CHECKS_FOLDER, writeArmOfTheShippedAgents } from "./planFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { addQuestionAgents, listAgentFiles } = await import(path.join(ASK_SCRIPTS_FOLDER, "QuestionAgents.mjs"));
const { AskStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "AskStop.mjs"));
const { TEXT_QUESTIONS, readTextQuestionsWithTheirAgents } = await import(path.join(ASK_SCRIPTS_FOLDER, "../document/abstractions/text/TextQuestions.mjs"));

const PLUGIN_FOLDER = path.join(ASK_SCRIPTS_FOLDER, "../../../..");

// The scripts stand beside the copy as beside the shipped folder, because a check of the code review imports them.
const createCopyOfTheShippedChecks = () => {
  const skillFolder = createTemporaryFolder("checks-");
  const checksFolder = path.join(skillFolder, "copy");
  fs.symlinkSync(path.join(ASK_SCRIPTS_FOLDER, ".."), path.join(skillFolder, "scripts"));
  fs.cpSync(SHIPPED_CHECKS_FOLDER, checksFolder, { recursive: true });
  return checksFolder;
};

const listAgents = checks => checks.flatMap(check => Object.values(check.steps).map(step => [step.ask, step.agentType]));

const isAStopThatNames = words => error => error instanceof AskStop && error.message.includes(words);

test("should give each step of the shipped folder the agent of the plugin for its question", async () => {
  // given
  const checks = await readChecksByFailure(SHIPPED_CHECKS_FOLDER);

  // when
  const checksWithTheirAgents = addQuestionAgents(checks, SHIPPED_CHECKS_FOLDER);

  // then
  assert.ok(listAgents(checksWithTheirAgents).every(([ask, agentType]) => agentType === `laminar:abstraction-review-${ask.toLowerCase()}`));
});

test("should give each question of the text the shipped agent that ends with its question", () => {
  // when
  const questions = Object.values(readTextQuestionsWithTheirAgents());

  // then
  assert.ok(questions.every(({ ask, agentType }) => agentType === `laminar:abstraction-review-${ask.toLowerCase()}`));
  assert.ok(questions.every(({ agentText, questionText }) => agentText.endsWith(questionText)));
});

test("should give each step of another folder the agent of the session folder", async () => {
  // given
  const checksFolder = createCopyOfTheShippedChecks();
  const sessionAgentsFolder = createSessionAgentsFolder();
  writeArmOfTheShippedAgents(checksFolder, sessionAgentsFolder);

  // when
  const checks = addQuestionAgents(await readChecksByFailure(checksFolder), checksFolder, sessionAgentsFolder);

  // then
  assert.ok(listAgents(checks).every(([ask, agentType]) => agentType === `ab-arm-copy-${ask.toLowerCase()}`));
});

test("should stop and say that the agents must be written when an agent file is missing", async () => {
  // given
  const checksFolder = createCopyOfTheShippedChecks();
  const checks = await readChecksByFailure(checksFolder);

  // when
  const addTheAgents = () => addQuestionAgents(checks, checksFolder, createSessionAgentsFolder());

  // then
  assert.throws(addTheAgents, isAStopThatNames(`write the agents of the checks folder ${checksFolder}`));
});

test("should stop when 1 agent file name stands 2 times under the session folder", async () => {
  // given
  const checksFolder = createCopyOfTheShippedChecks();
  const sessionAgentsFolder = createSessionAgentsFolder();
  writeArmOfTheShippedAgents(checksFolder, sessionAgentsFolder);
  writeArmOfTheShippedAgents(checksFolder, path.join(sessionAgentsFolder, "second"));
  const checks = await readChecksByFailure(checksFolder);

  // when
  const addTheAgents = () => addQuestionAgents(checks, checksFolder, sessionAgentsFolder);

  // then
  assert.throws(addTheAgents, isAStopThatNames("stands 2 times"));
});

test("should list exactly the agent files of the plugin in the plugin manifest", async () => {
  // given
  const { agents } = JSON.parse(fs.readFileSync(path.join(PLUGIN_FOLDER, ".claude-plugin/plugin.json"), "utf8"));
  const checks = await readChecksByFailure(SHIPPED_CHECKS_FOLDER);

  // when
  const listedFiles = agents.filter(listed => listed.includes("/abstraction-review/")).map(listed => path.join(PLUGIN_FOLDER, listed));

  // then
  const asks = [...checks.flatMap(check => Object.values(check.steps)), ...Object.values(TEXT_QUESTIONS)].map(step => step.ask);
  assert.deepEqual(listedFiles.sort(), listAgentFiles(path.join(PLUGIN_FOLDER, "agents/abstraction-review")));
  assert.deepEqual(listedFiles.map(file => path.basename(file, ".md")).sort(), [...new Set(asks)].sort());
});
