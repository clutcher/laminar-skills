import path from "node:path";
import { listAgentFiles } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionAgents.mjs";

export const AGENTS_FOLDER_PATH = "plugins/laminar/agents/abstraction-review";

export function listQuestionAgentPaths(repositoryRoot) {
  return listAgentFiles(path.join(repositoryRoot, AGENTS_FOLDER_PATH))
    .map((agentFile) => path.relative(repositoryRoot, agentFile).split(path.sep).join("/"));
}
