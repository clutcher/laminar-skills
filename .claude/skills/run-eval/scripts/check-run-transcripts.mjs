#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { listAgentFiles, PLUGIN_AGENTS_FOLDER } from "../../../../plugins/laminar/skills/review/scripts/ask/QuestionAgents.mjs";
import { ANSWER_FOLDER, AnswerOrigin, REFUSED_ANSWER_FOLDER } from "../../../../plugins/laminar/skills/review/scripts/ask/AnswerFolder.mjs";
import { STAGE_FOLDER } from "../../../../plugins/laminar/skills/review/scripts/ask/StageFiles.mjs";
import { EXTRACTION_FOLDER } from "../../../../plugins/laminar/skills/review/scripts/document/abstractions/text/TextStageStep.mjs";

const USAGE = [
  "usage: check-run-transcripts.mjs --run <run folder> [--run ...] --transcripts <workflow transcript folder> [--transcripts ...] [--agents-folder <folder> ...]",
  "proves from each agent-*.jsonl and its meta file that no conversation stood behind a call of a paid run; 1 failed agent voids the run",
  "--agents-folder takes the agent files of the version under test, by default those of the plugin in this repository",
].join("\n");

const STORED_CALL_FILE_ENDING = ".json";

const META_FILE_ENDING = ".meta.json";

const TRANSCRIPT_FILE_ENDING = ".jsonl";

const AGENT_FILE = /^(agent-.+?)(?:\.meta\.json|\.jsonl)$/;

const STAGE_CALL_LINE_START = "{\"callHash\":";

const AGENT_TYPE_PREFIX = "laminar:";

const QUESTION_AGENTS_FOLDER = path.join(PLUGIN_AGENTS_FOLDER, "abstraction-review");

const HEADLESS_ENTRYPOINT = "sdk-cli";

const HARNESS_FRAME_START = "[Workflow harness";

const HARNESS_TEXT_START = "The computed task text follows:\n";

const HARNESS_INDENT = /^ {2}/gm;

// The entries of a transcript are internal to Claude Code, so a new type fails the check until somebody has read what it holds.
const KNOWN_ATTACHMENT_TYPES = new Set([
  "auto_mode_rules", "budget_usd", "credential_org", "date", "environment", "model", "prompt_snapshot", "session_context", "structured_output", "total_tokens_reminder",
]);

const EXIT_CODE_OF_A_VOID_RUN = 1;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

class TranscriptStop extends Error {}

const createCallKey = (agentType, message) => `${agentType}\n${message.trimEnd()}`;

function listCallsOfTheStageFiles(runFolder) {
  const stageFolder = path.join(runFolder, STAGE_FOLDER);
  if (!fs.existsSync(stageFolder)) throw new TranscriptStop(`${stageFolder} is missing; give --run a run folder whose stages were written`);
  return fs.readdirSync(stageFolder)
    .flatMap(fileName => fs.readFileSync(path.join(stageFolder, fileName), "utf8").split("\n"))
    .filter(line => line.startsWith(STAGE_CALL_LINE_START))
    .map(line => JSON.parse(line.replace(/,$/, "")));
}

const listStoredCallFiles = folder =>
  fs.existsSync(folder) ? fs.readdirSync(folder).filter(fileName => fileName.endsWith(STORED_CALL_FILE_ENDING)).map(fileName => path.join(folder, fileName)) : [];

// A frozen answer was copied into the run, so the run never asked its call.
function listCallsStoredWithTheirAnswers(runFolder) {
  return [runFolder, path.join(runFolder, EXTRACTION_FOLDER)]
    .flatMap(answeredFolder => [ANSWER_FOLDER, REFUSED_ANSWER_FOLDER].map(folderName => path.join(answeredFolder, folderName)))
    .flatMap(listStoredCallFiles)
    .map(storedCallFile => JSON.parse(fs.readFileSync(storedCallFile, "utf8")))
    .filter(({ origin }) => origin !== AnswerOrigin.FROZEN)
    .map(({ call }) => call);
}

// A later ask overwrites the stage file of its stage, so only the stored answers still hold the earlier calls.
function listCallKeysOfTheRun(runFolder) {
  return [...listCallsOfTheStageFiles(runFolder), ...listCallsStoredWithTheirAnswers(runFolder)]
    .map(({ agentType, message }) => createCallKey(agentType, message));
}

function createBodyByAgentTypeMap(agentsFolders) {
  const bodies = agentsFolders.flatMap(listAgentFiles).map(agentFile => {
    const match = /^---\n[\s\S]*?^name:\s*(\S+)$[\s\S]*?^---$([\s\S]*)$/m.exec(fs.readFileSync(agentFile, "utf8"));
    return match === null ? undefined : [`${AGENT_TYPE_PREFIX}${match[1]}`, match[2].trim()];
  });
  return new Map(bodies.filter(body => body !== undefined));
}

function readTheMessage(content) {
  const text = typeof content === "string" ? content : content.map(block => block.text ?? "").join("");
  const textStart = text.indexOf(HARNESS_TEXT_START);
  if (!text.startsWith(HARNESS_FRAME_START) || textStart === -1) return text;
  return text.slice(textStart + HARNESS_TEXT_START.length).replace(HARNESS_INDENT, "");
}

const isAToolResult = ({ message }) => Array.isArray(message.content) && message.content.every(block => block.type === "tool_result");

function findProblemsOfTheSession(meta, entries) {
  const isHeadless = meta.requestNonInteractive === true && entries.every(({ entrypoint }) => entrypoint === undefined || entrypoint === HEADLESS_ENTRYPOINT);
  const attachments = entries.filter(({ type }) => type === "attachment").map(({ attachment }) => attachment);
  const sessionContexts = attachments.filter(({ type }) => type === "session_context");
  const unknownTypes = [...new Set(attachments.map(({ type }) => type).filter(type => !KNOWN_ATTACHMENT_TYPES.has(type)))];
  return [
    ...(isHeadless ? [] : ["the session was not headless"]),
    ...(sessionContexts.length === 0 ? ["it holds no session context entry"] : []),
    ...(sessionContexts.some(({ context }) => context === undefined || Object.keys(context).length > 0) ? ["its session context is not empty"] : []),
    ...unknownTypes.map(type => `it holds an attachment of the unknown type "${type}"`),
  ];
}

function findProblemsOfTheMessage(meta, entries, callKeys) {
  const userEntries = entries.filter(entry => entry.type === "user" && !isAToolResult(entry));
  if (userEntries.length === 0) return ["it holds no user entry"];
  if (userEntries.length > 1) return [`it holds ${userEntries.length} user entries`];
  return callKeys.has(createCallKey(meta.agentType, readTheMessage(userEntries[0].message.content))) ? [] : ["its message is not that of a call of the run"];
}

function findProblemsOfTheSystemPrompt(meta, entries, bodyByAgentTypeMap) {
  const body = bodyByAgentTypeMap.get(meta.agentType);
  if (body === undefined) return [`there is no agent file of the type "${meta.agentType}"`];

  const snapshots = entries.filter(({ attachment }) => attachment?.type === "prompt_snapshot").map(({ attachment }) => attachment);
  if (snapshots.length === 0) return ["it holds no system prompt entry"];
  return snapshots.every(({ systemPrompt }) => systemPrompt?.[0]?.startsWith(body)) ? [] : ["its system prompt does not start with the agent body"];
}

function findProblemsOfTheAgent(transcriptFolder, agentName, { callKeys, bodyByAgentTypeMap }) {
  const metaFile = path.join(transcriptFolder, `${agentName}${META_FILE_ENDING}`);
  const transcriptFile = path.join(transcriptFolder, `${agentName}${TRANSCRIPT_FILE_ENDING}`);
  if (!fs.existsSync(metaFile)) return ["it has no meta file"];
  if (!fs.existsSync(transcriptFile)) return ["it has no transcript"];

  let meta;
  let entries;
  try {
    meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    entries = fs.readFileSync(transcriptFile, "utf8").split("\n").filter(line => line.trim() !== "").map(line => JSON.parse(line));
  } catch {
    return ["its meta file or a line of its transcript is not JSON"];
  }
  return [
    ...findProblemsOfTheSession(meta, entries),
    ...findProblemsOfTheMessage(meta, entries, callKeys),
    ...findProblemsOfTheSystemPrompt(meta, entries, bodyByAgentTypeMap),
  ];
}

function listAgentsOfTheFolder(transcriptFolder) {
  if (!fs.existsSync(transcriptFolder)) throw new TranscriptStop(`the transcript folder ${transcriptFolder} does not exist`);
  const agentNames = [...new Set(fs.readdirSync(transcriptFolder).map(fileName => AGENT_FILE.exec(fileName)?.[1]).filter(name => name !== undefined))].sort();
  if (agentNames.length === 0) throw new TranscriptStop(`the transcript folder ${transcriptFolder} holds no agent`);
  return agentNames.map(agentName => ({ transcriptFolder, agentName }));
}

function checkTheTranscripts(runFolders, transcriptFolders, agentsFolders) {
  const run = { callKeys: new Set(runFolders.flatMap(listCallKeysOfTheRun)), bodyByAgentTypeMap: createBodyByAgentTypeMap(agentsFolders) };
  const agents = transcriptFolders.flatMap(listAgentsOfTheFolder);
  const problems = agents.map(({ transcriptFolder, agentName }) => ({
    agent: path.join(path.basename(transcriptFolder), agentName),
    reasons: findProblemsOfTheAgent(transcriptFolder, agentName, run),
  }));
  return { agentCount: agents.length, failedAgents: problems.filter(({ reasons }) => reasons.length > 0) };
}

function checkTheGivenRun(argv) {
  let values;
  try {
    values = parseArgs({
      args: argv,
      options: { run: { type: "string", multiple: true }, transcripts: { type: "string", multiple: true }, "agents-folder": { type: "string", multiple: true }, help: { type: "boolean" } },
    }).values;
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (values.run === undefined || values.transcripts === undefined) {
    console.error(USAGE);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }

  try {
    const { agentCount, failedAgents } = checkTheTranscripts(values.run, values.transcripts, values["agents-folder"] ?? [QUESTION_AGENTS_FOLDER]);
    for (const { agent, reasons } of failedAgents) console.log(`FAIL  ${agent} — ${reasons.join("; ")}`);
    if (failedAgents.length === 0) {
      console.log(`CLEAN  ${agentCount} agent(s), no conversation behind any call`);
      return 0;
    }
    console.log(`VOID  ${failedAgents.length} of ${agentCount} agent(s) failed, so the run counts for nothing`);
    return EXIT_CODE_OF_A_VOID_RUN;
  } catch (error) {
    if (!(error instanceof TranscriptStop)) throw error;
    console.error(error.message);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
}

process.exitCode = checkTheGivenRun(process.argv.slice(2));
