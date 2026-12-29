import fs from "node:fs";
import path from "node:path";

// A judge call reads its unit from the path that its first message names, such as <runs>/rep-1/case-01/given-files/<hash>.md.
const UNIT_PATH_PATTERN = /\/[^\s`'"]*\/given-files\/[0-9a-f]+\.md/;
const UNIT_FOLDER = "given-files";
const ANSWER_FOLDER = "answers";
const TRANSCRIPT_FILE_PATTERN = /^agent-.+\.jsonl$/;
const READ_TOOL = "Read";
const RETURN_TOOL = "StructuredOutput";
const RETURN_ATTACHMENT = "structured_output";

function getMessageText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";

  return content.filter(block => block && block.type === "text").map(block => block.text || "").join("\n");
}

function parseTranscriptLines(transcriptText) {
  const entries = [];
  for (const line of transcriptText.split("\n")) {
    if (!line.trim()) continue;
    try {
      entries.push(JSON.parse(line));
    } catch {
      // A line cut by a crash names no read and no return, so the call is judged by the lines that remain.
    }
  }

  return entries;
}

const getContentBlocks = entry => (entry.message && Array.isArray(entry.message.content) ? entry.message.content : []);

// The unit path of the first message, the Read calls of the transcript with whether each failed, and whether the call returned.
export function readJudgeCall(transcriptText) {
  const entries = parseTranscriptLines(transcriptText);
  const firstMessage = entries.find(entry => entry.type === "user");
  const messageText = firstMessage ? getMessageText(firstMessage.message && firstMessage.message.content) : "";
  const unitPathFound = UNIT_PATH_PATTERN.exec(messageText);
  const readPathsById = new Map();
  const failedReadIds = new Set();
  let hasReturned = false;
  for (const entry of entries) {
    if (entry.type === "attachment" && entry.attachment && entry.attachment.type === RETURN_ATTACHMENT) hasReturned = true;
    for (const block of getContentBlocks(entry)) {
      if (entry.type === "assistant" && block.type === "tool_use" && block.name === READ_TOOL) readPathsById.set(block.id, String((block.input && block.input.file_path) || ""));
      if (entry.type === "assistant" && block.type === "tool_use" && block.name === RETURN_TOOL) hasReturned = true;
      if (entry.type === "user" && block.type === "tool_result" && block.is_error) failedReadIds.add(block.tool_use_id);
    }
  }

  const reads = [...readPathsById].map(([id, filePath]) => ({ filePath, failed: failedReadIds.has(id) }));
  return { messageText, unitPath: unitPathFound ? unitPathFound[0] : "", reads, hasReturned };
}

// A unit is not read where no Read of its exact path succeeded, also where the call read only a path of its own making, and the call still returned.
export function isUnitUnread(judgeCall) {
  const hasReadUnit = judgeCall.reads.some(read => !read.failed && path.resolve(read.filePath) === path.resolve(judgeCall.unitPath));
  return judgeCall.hasReturned && !hasReadUnit;
}

// The case folder and the run folder of a unit path under the runs folder of the suite, or null for a path of another suite.
function getUnitPlace(runsRoot, unitPath) {
  const relative = path.relative(runsRoot, unitPath).split(path.sep);
  const [repetition, caseFolder, unitFolder] = relative;
  if (relative.length !== 4 || repetition.startsWith("..") || unitFolder !== UNIT_FOLDER) return null;

  return { caseFolder, runFolder: path.join(runsRoot, repetition, caseFolder) };
}

function listSavedCalls(runFolder) {
  const answerFolder = path.join(runFolder, ANSWER_FOLDER);
  if (!fs.existsSync(answerFolder)) return [];

  return fs.readdirSync(answerFolder).filter(name => name.endsWith(".json")).map(name => {
    const answerFile = path.join(answerFolder, name);
    return { ...JSON.parse(fs.readFileSync(answerFile, "utf8")).call, answerFile };
  });
}

// 2 judges can read the same unit file, so the whole message says which call it was.
const findSavedCall = (runFolder, messageText) => listSavedCalls(runFolder).find(({ message }) => messageText.includes(message));

// Reads every judge transcript of 1 workflow folder, and returns the count of unit calls of the suite and the calls whose unit was not read.
export function findUnreadUnitCalls(transcriptFolder, runsRoot) {
  const workflowId = path.basename(transcriptFolder);
  const transcriptFiles = fs.readdirSync(transcriptFolder).filter(name => TRANSCRIPT_FILE_PATTERN.test(name)).sort();
  let unitCallCount = 0;
  const unreadCalls = [];
  for (const transcriptFile of transcriptFiles) {
    const judgeCall = readJudgeCall(fs.readFileSync(path.join(transcriptFolder, transcriptFile), "utf8"));
    const unitPlace = judgeCall.unitPath ? getUnitPlace(runsRoot, judgeCall.unitPath) : null;
    if (!unitPlace) continue;

    unitCallCount += 1;
    if (!isUnitUnread(judgeCall)) continue;

    const savedCall = findSavedCall(unitPlace.runFolder, judgeCall.messageText);
    const agentId = transcriptFile.slice("agent-".length, -".jsonl".length);
    unreadCalls.push({ caseFolder: unitPlace.caseFolder, unit: savedCall?.label ?? path.basename(judgeCall.unitPath), judge: savedCall?.agentType ?? "", answerFile: savedCall?.answerFile, unitPath: judgeCall.unitPath, readPaths: judgeCall.reads.map(read => read.filePath), workflowId, agentId });
  }

  return { unitCallCount, unreadCalls };
}
