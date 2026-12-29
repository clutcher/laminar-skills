import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SLOT_NAMES_OF_A_FAILURE } from "../checks/Slots.mjs";
import { getOrReadAndRemember } from "../collections/memos.mjs";
import { AskStop } from "./AskStop.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

export const SHIPPED_CHECKS_FOLDER = path.resolve(here, "../../analyse-abstractions");

export const SHIPPED_NAME_PREFIX = "abstraction-review-";

export const PLUGIN_AGENTS_FOLDER = path.resolve(here, "../../../../agents");

const PLUGIN_AGENT_TYPE_PREFIX = "laminar:";

const AGENT_FILE_EXTENSION = ".md";

const QUESTION_HEADING = "## The question\n\n";

const SHIPPED_AGENT_SET = Object.freeze({
  agentsFolder: PLUGIN_AGENTS_FOLDER,
  filePrefix: "",
  agentTypePrefix: `${PLUGIN_AGENT_TYPE_PREFIX}${SHIPPED_NAME_PREFIX}`,
  repairStep: "install the plugin laminar again, and start a new session",
});

function getQuestionAgentSet(checksFolder, sessionAgentsFolder) {
  if (path.resolve(checksFolder) === SHIPPED_CHECKS_FOLDER) return SHIPPED_AGENT_SET;

  const namePrefix = `ab-arm-${path.basename(checksFolder)}-`;
  return Object.freeze({
    agentsFolder: sessionAgentsFolder,
    filePrefix: namePrefix,
    agentTypePrefix: namePrefix,
    repairStep: `write the agents of the checks folder ${checksFolder} into ${sessionAgentsFolder} first, and then start a new session`,
  });
}

export function listAgentFiles(agentsFolder) {
  if (!fs.existsSync(agentsFolder)) return [];
  return fs.readdirSync(agentsFolder, { recursive: true })
    .filter(filePath => filePath.endsWith(AGENT_FILE_EXTENSION))
    .map(filePath => path.join(agentsFolder, filePath))
    .sort();
}

export function getQuestionText(agentText) {
  const headingAt = agentText.indexOf(QUESTION_HEADING);
  return headingAt === -1 ? undefined : agentText.slice(headingAt + QUESTION_HEADING.length);
}

function findAgentFile(ask, { agentsFolder, filePrefix, repairStep }, agentFiles) {
  const fileName = `${filePrefix}${ask}${AGENT_FILE_EXTENSION}`;
  const [agentFile, secondAgentFile] = agentFiles.filter(filePath => path.basename(filePath) === fileName);
  if (agentFile === undefined) throw new AskStop(`there is no agent file ${fileName} of the question ${ask} under ${agentsFolder}; ${repairStep}`);
  if (secondAgentFile !== undefined) throw new AskStop(`the agent file name ${fileName} stands 2 times, as ${agentFile} and ${secondAgentFile}; give the question 1 agent file`);
  return agentFile;
}

const AGENT_NAME_LINE = /^name:\s*(\S+)\s*$/m;

const pluginAgentByNameMemo = new Map();

function readPluginAgentFromItsFile(agentName) {
  const [agentFile] = listAgentFiles(PLUGIN_AGENTS_FOLDER).filter(filePath => fs.readFileSync(filePath, "utf8").match(AGENT_NAME_LINE)?.[1] === agentName);
  if (agentFile === undefined) throw new AskStop(`there is no agent with the name ${agentName} under ${PLUGIN_AGENTS_FOLDER}; a step names an agent of the plugin laminar in "agent"`);
  return { agentType: `${PLUGIN_AGENT_TYPE_PREFIX}${agentName}`, agentText: fs.readFileSync(agentFile, "utf8") };
}

// A step may name an agent of the plugin with its own wording, such as a judge of the code review.
const readNamedPluginAgent = agentName => getOrReadAndRemember(pluginAgentByNameMemo, agentName, () => readPluginAgentFromItsFile(agentName));

function readAgentOfTheStep({ ask, agent }, questionSet, agentFiles) {
  if (agent !== undefined) return readNamedPluginAgent(agent);

  const agentFile = findAgentFile(ask, questionSet, agentFiles);
  const agentText = fs.readFileSync(agentFile, "utf8");
  const questionText = getQuestionText(agentText);
  if (questionText === undefined) throw new AskStop(`the agent file ${agentFile} holds no heading "${QUESTION_HEADING.trim()}" before its question; ${questionSet.repairStep}`);
  return { agentType: `${questionSet.agentTypePrefix}${ask.toLowerCase()}`, agentText, questionText };
}

function addAgentsToTheSteps(steps, questionSet, agentFiles) {
  const stepsWithTheirAgents = Object.entries(steps).map(([stepName, step]) => [stepName, Object.freeze({ ...step, ...readAgentOfTheStep(step, questionSet, agentFiles) })]);
  return Object.freeze(Object.fromEntries(stepsWithTheirAgents));
}

function addAgentsToTheSlots(slots, questionSet, agentFiles) {
  const slotsWithTheirAgents = Object.entries(slots).map(([slotName, slot]) => [slotName, slot === null ? null : Object.freeze({ ...slot, ...readAgentOfTheStep(slot, questionSet, agentFiles) })]);
  return Object.freeze(Object.fromEntries(slotsWithTheirAgents));
}

const pickSlotsOfTheFailure = check => Object.fromEntries(SLOT_NAMES_OF_A_FAILURE.map(slotName => [slotName, check[slotName]]));

export function addShippedQuestionAgents(steps) {
  return addAgentsToTheSteps(steps, SHIPPED_AGENT_SET, listAgentFiles(PLUGIN_AGENTS_FOLDER));
}

export function addQuestionAgents(checks, checksFolder, sessionAgentsFolder) {
  const questionSet = getQuestionAgentSet(checksFolder, sessionAgentsFolder);
  const agentFiles = listAgentFiles(questionSet.agentsFolder);
  return checks.map(check => Object.freeze({
    ...check,
    ...addAgentsToTheSlots(pickSlotsOfTheFailure(check), questionSet, agentFiles),
    steps: addAgentsToTheSteps(check.steps, questionSet, agentFiles),
  }));
}

export function addAgentsToTheRunSlots({ prepare, ...slots }, checksFolder, sessionAgentsFolder) {
  const questionSet = getQuestionAgentSet(checksFolder, sessionAgentsFolder);
  const agentFiles = listAgentFiles(questionSet.agentsFolder);
  const preparation = prepare === null ? null : Object.freeze({ ...prepare, steps: addAgentsToTheSteps(prepare.steps, questionSet, agentFiles) });
  return Object.freeze({ ...addAgentsToTheSlots(slots, questionSet, agentFiles), prepare: preparation });
}
