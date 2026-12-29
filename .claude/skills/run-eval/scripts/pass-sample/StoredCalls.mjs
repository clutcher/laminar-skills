import fs from "node:fs";
import path from "node:path";

const TASK_TEXT_START = "The computed task text follows:\n";
const TASK_TEXT_INDENT = /^ {2}/gm;
const ANSWER_TOOL = "StructuredOutput";

export const RUN_FOLDER_WORD = "<run>";

const listTranscripts = folder => fs.readdirSync(folder, { recursive: true }).filter(file => path.basename(file).startsWith("agent-") && file.endsWith(".jsonl")).map(file => path.join(folder, file));

const joinTexts = content => (typeof content === "string" ? content : content.map(({ text = "" }) => text).join(""));

function readTaskText(content) {
  const text = joinTexts(content);
  const start = text.indexOf(TASK_TEXT_START);
  return start < 0 ? text : text.slice(start + TASK_TEXT_START.length).replace(TASK_TEXT_INDENT, "");
}

const findAnswer = entries => entries.flatMap(({ message }) => (Array.isArray(message?.content) ? message.content : [])).findLast(({ type, name }) => type === "tool_use" && name === ANSWER_TOOL)?.input;

const readEntries = transcript => fs.readFileSync(transcript, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line));

// The calls of 1 suite run as its transcripts hold them. A call that was asked again stands 1 time, with the answer of the last attempt that gave one.
export function readCallsByCaseMap(transcriptsFolder, runsFolderName) {
  const callByMessageByCaseMap = new Map();
  const place = new RegExp(`^(\\S*/${runsFolderName}/([^/\\s]+))/(\\S+)`);
  for (const transcript of listTranscripts(transcriptsFolder)) {
    if (!fs.readFileSync(transcript, "utf8").includes(`/${runsFolderName}/`)) continue;
    const entries = readEntries(transcript);
    const firstMessage = entries.find(({ type }) => type === "user")?.message.content ?? "";
    const message = readTaskText(firstMessage).trimEnd();
    const [, runFolder, caseName, file] = place.exec(message) ?? [];
    if (runFolder === undefined) continue;

    if (!callByMessageByCaseMap.has(caseName)) callByMessageByCaseMap.set(caseName, new Map());
    const callByMessageMap = callByMessageByCaseMap.get(caseName);
    const shownMessage = message.replaceAll(runFolder, RUN_FOLDER_WORD);
    callByMessageMap.set(shownMessage, { file, message: shownMessage, answer: findAnswer(entries) ?? callByMessageMap.get(shownMessage)?.answer ?? null });
  }
  return new Map([...callByMessageByCaseMap].map(([caseName, callByMessageMap]) => [caseName, [...callByMessageMap.values()].sort((left, right) => left.message.localeCompare(right.message, "en", { numeric: true }))]));
}
