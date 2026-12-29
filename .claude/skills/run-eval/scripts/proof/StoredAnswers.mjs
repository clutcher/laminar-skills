import fs from "node:fs";
import path from "node:path";
import { listFiles } from "../stored-runs/RunComparison.mjs";

const createCallKey = ({ agentType, message }) => JSON.stringify([agentType, message]);

const listAnswerFiles = folder => listFiles(folder).filter(file => file.endsWith(".json") && !file.includes("/")).map(file => path.join(folder, file));

// The hash of a call holds its schema, and a stored schema can hold a description that its question no longer has, so the agent and the message find the answer.
export function createAnswerFinder(answerFolder) {
  const answerByKeyMap = new Map(listAnswerFiles(answerFolder).map(file => JSON.parse(fs.readFileSync(file, "utf8"))).map(({ call, answer }) => [createCallKey(call), answer]));
  return call => answerByKeyMap.get(createCallKey(call));
}
