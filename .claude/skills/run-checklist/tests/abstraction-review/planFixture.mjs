import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

const repositoryRoot = path.resolve(here, "../../../../..");

const PLUGIN_FOLDER = path.join(repositoryRoot, "plugins/laminar");

const SKILL_FOLDER = path.join(PLUGIN_FOLDER, "skills/review");

export { ASK_SCRIPTS_FOLDER };

export const SHIPPED_CHECKS_FOLDER = path.join(SKILL_FOLDER, "analyse-abstractions");

export const ASK_WORKFLOW_FILE = path.join(PLUGIN_FOLDER, "workflows/abstraction-review-ask.js");

const { readChecksOfTheFolder } = await import(path.join(SKILL_FOLDER, "scripts/checks/CheckFolder.mjs"));

const { addQuestionAgents } = await import(path.join(SKILL_FOLDER, "scripts/ask/QuestionAgents.mjs"));

const { CHECKS_BY_FAILURE } = await import(path.join(SHIPPED_CHECKS_FOLDER, "ChecksByFailure.mjs"));

const { chooseChecksOfTheList } = await import(path.join(SKILL_FOLDER, "scripts/cli/AskedChecks.mjs"));

// The shipped folder, and each copy of it, holds the checks of the code review too, which ask no question agent.
export const readChecksByFailure = async checksFolder => chooseChecksOfTheList(await readChecksOfTheFolder(checksFolder), CHECKS_BY_FAILURE, checksFolder);

export const createSessionAgentsFolder = () => path.join(createTemporaryFolder("session-"), ".claude", "agents");

export const readShippedChecks = async () => addQuestionAgents(await readChecksByFailure(SHIPPED_CHECKS_FOLDER), SHIPPED_CHECKS_FOLDER);

export function writeArmOfTheShippedAgents(checksFolder, sessionAgentsFolder) {
  const shippedFolder = path.join(PLUGIN_FOLDER, "agents/abstraction-review/analyse-abstractions");
  fs.mkdirSync(sessionAgentsFolder, { recursive: true });
  for (const filePath of fs.readdirSync(shippedFolder, { recursive: true }).filter(eachPath => eachPath.endsWith(".md"))) {
    const armName = `ab-arm-${path.basename(checksFolder)}-${path.basename(filePath, ".md")}`;
    const agentText = fs.readFileSync(path.join(shippedFolder, filePath), "utf8");
    fs.writeFileSync(path.join(sessionAgentsFolder, `${armName}.md`), agentText.replace(/^name: .+$/m, `name: ${armName.toLowerCase()}`));
  }
}

export async function readChecksOfTheSetup(setupName) {
  const checksFolder = path.join(here, "fixtures", setupName);
  const sessionAgentsFolder = createSessionAgentsFolder();
  fs.cpSync(path.join(checksFolder, "agents"), sessionAgentsFolder, { recursive: true });
  return addQuestionAgents(await readChecksOfTheFolder(checksFolder), checksFolder, sessionAgentsFolder);
}

export const createPlanFilter = overrides => ({ checkIds: [], idPrefixes: [], ...overrides });

export function createAnswerBook() {
  const answerByCallHashMap = new Map();
  return {
    findAnswerByHash: callHash => answerByCallHashMap.get(callHash),
    answerTheCalls(calls, createAnswer) {
      for (const call of calls) {
        answerByCallHashMap.set(call.callHash, createAnswer(call));
      }
    },
  };
}
