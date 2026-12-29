import fs from "node:fs";
import path from "node:path";
import { readPricesOfTheRequest } from "../skills/review/scripts/ask/TokenPrices.mjs";
import { listStagesOfTheCheck } from "../skills/review/scripts/checks/CheckFolder.mjs";
import { parseAsk } from "../skills/review/scripts/checks/QuestionId.mjs";
import { formatTextStageName, TEXT_QUESTIONS, TextStage } from "../skills/review/scripts/document/abstractions/text/TextQuestions.mjs";

const META_FILE_ENDING = ".meta.json";

const TRANSCRIPT_FILE_ENDING = ".jsonl";

const META_FILE = /^agent-.+\.meta\.json$/;

const LABEL_SEPARATOR = " ";

const TOKENS_PER_MILLION = 1_000_000;

const CHARACTERS_PER_TOKEN = 3.7;

const readQuestionId = ask => parseAsk(ask).questionId;

function createLastStageByQuestionIdMap(checks) {
  const stageByQuestionIdMap = new Map(Object.entries(TEXT_QUESTIONS).map(([ask, { stage }]) => [readQuestionId(ask), formatTextStageName(stage)]));
  for (const check of checks) {
    listStagesOfTheCheck(check).forEach((stepNames, index) => {
      for (const stepName of stepNames) {
        const questionId = readQuestionId(check.steps[stepName].ask);
        stageByQuestionIdMap.set(questionId, Math.max(stageByQuestionIdMap.get(questionId) ?? 1, index + 1));
      }
    });
  }
  return stageByQuestionIdMap;
}

function readStageOfTheAgent(meta, stageByQuestionIdMap) {
  const [questionId] = String(meta.description ?? "").split(LABEL_SEPARATOR);
  return stageByQuestionIdMap.get(questionId);
}

const countTokensOfTheText = characters => Math.round(characters / CHARACTERS_PER_TOKEN);

const countPromptTokens = usage => (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.input_tokens ?? 0);

const isACompletingUsage = usage => usage.iterations !== undefined || usage.output_tokens_details !== undefined;

const countToolUseCharacters = entry => (entry.message?.content ?? [])
  .filter(block => block.type === "tool_use")
  .reduce((sum, block) => sum + JSON.stringify(block.input ?? {}).length, 0);

const countToolResultCharacters = content => [].concat(content ?? [])
  .reduce((sum, block) => sum + (typeof block === "string" ? block.length : block.type === "tool_result" ? JSON.stringify(block.content ?? "").length : 0), 0);

const readEntriesOfTheTranscript = transcriptFile => fs.readFileSync(transcriptFile, "utf8")
  .split("\n")
  .filter(line => line.trim() !== "")
  .flatMap(line => {
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });

function recoverTheOutput(calls) {
  calls.forEach((call, position) => {
    if (call.complete) return;
    const nextCall = calls[position + 1];
    const outputByThePrompts = nextCall ? countPromptTokens(nextCall.usage) - countPromptTokens(call.usage) - countTokensOfTheText(call.toolResultCharacters) : 0;
    call.recoveredOutputTokens = Math.max(outputByThePrompts, countTokensOfTheText(call.toolUseCharacters), call.usage.output_tokens ?? 0);
  });
  return calls;
}

export function readCallsOfTheTranscript(transcriptFile) {
  const callsByRequestIdMap = new Map();
  let lastCall;
  for (const entry of readEntriesOfTheTranscript(transcriptFile)) {
    if (entry.type === "user") {
      if (lastCall) lastCall.toolResultCharacters += countToolResultCharacters(entry.message?.content);
      continue;
    }
    const usage = entry.message?.usage;
    if (entry.type !== "assistant" || !usage) continue;
    const heldCall = callsByRequestIdMap.get(entry.requestId);
    if (heldCall) {
      heldCall.usage.output_tokens = Math.max(heldCall.usage.output_tokens ?? 0, usage.output_tokens ?? 0);
      heldCall.complete = heldCall.complete || isACompletingUsage(usage);
      heldCall.toolUseCharacters = Math.max(heldCall.toolUseCharacters, countToolUseCharacters(entry));
      lastCall = heldCall;
      continue;
    }
    lastCall = { requestId: entry.requestId, model: entry.message.model ?? "", usage: { ...usage }, complete: isACompletingUsage(usage), toolUseCharacters: countToolUseCharacters(entry), toolResultCharacters: 0, recoveredOutputTokens: 0 };
    callsByRequestIdMap.set(entry.requestId, lastCall);
  }
  return recoverTheOutput([...callsByRequestIdMap.values()]);
}

const countOutputTokens = call => (call.complete ? (call.usage.output_tokens ?? 0) : call.recoveredOutputTokens);

const countNewTokens = call => (call.usage.cache_creation_input_tokens ?? 0) + (call.usage.input_tokens ?? 0) + countOutputTokens(call);

function computeDollarsOfTheCall(call) {
  if (countPromptTokens(call.usage) + countOutputTokens(call) === 0) return 0;
  const prices = readPricesOfTheRequest(call);
  const usage = call.usage;
  return ((usage.input_tokens ?? 0) * prices.input
    + (usage.cache_creation_input_tokens ?? 0) * prices.cacheWrite
    + (usage.cache_read_input_tokens ?? 0) * prices.cacheRead
    + countOutputTokens(call) * prices.output) / TOKENS_PER_MILLION;
}

const createEmptyStageCost = stage => ({ stage, agents: 0, dollars: 0, newTokens: 0, outputTokens: 0, cacheReadTokens: 0, unmeasuredTurns: 0 });

function addTheCallsOfAnAgent(stageCost, calls) {
  stageCost.agents += 1;
  for (const call of calls) {
    stageCost.dollars += computeDollarsOfTheCall(call);
    stageCost.newTokens += countNewTokens(call);
    stageCost.outputTokens += countOutputTokens(call);
    stageCost.cacheReadTokens += call.usage.cache_read_input_tokens ?? 0;
    if (!call.complete) stageCost.unmeasuredTurns += 1;
  }
}

const listTextStageNames = () => Object.values(TextStage).map(formatTextStageName);

function rankStage(stage) {
  const textStageNames = listTextStageNames();
  const textStageIndex = textStageNames.indexOf(stage);
  return textStageIndex === -1 ? stage : textStageIndex - textStageNames.length;
}

export function readStageCostsFromTheTranscripts(transcriptFolders, checks) {
  const stageByQuestionIdMap = createLastStageByQuestionIdMap(checks);
  const stageCostsByStageMap = new Map();
  const agentsOfNoStage = [];
  for (const transcriptFolder of transcriptFolders) {
    for (const metaFileName of fs.readdirSync(transcriptFolder).filter(fileName => META_FILE.test(fileName)).sort()) {
      const meta = JSON.parse(fs.readFileSync(path.join(transcriptFolder, metaFileName), "utf8"));
      const transcriptFile = path.join(transcriptFolder, `${metaFileName.slice(0, -META_FILE_ENDING.length)}${TRANSCRIPT_FILE_ENDING}`);
      const stage = readStageOfTheAgent(meta, stageByQuestionIdMap);
      if (stage === undefined || !fs.existsSync(transcriptFile)) {
        agentsOfNoStage.push(metaFileName);
        continue;
      }
      if (!stageCostsByStageMap.has(stage)) stageCostsByStageMap.set(stage, createEmptyStageCost(stage));
      addTheCallsOfAnAgent(stageCostsByStageMap.get(stage), readCallsOfTheTranscript(transcriptFile));
    }
  }
  const stageCosts = [...stageCostsByStageMap.values()].sort((left, right) => rankStage(left.stage) - rankStage(right.stage));
  return { stageCosts, agentsOfNoStage };
}
