import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runFakeWorkflow } from "../../../run-checklist/scripts/fake-run/workflow-runtime.mjs";
import { createSmallestValue, isAScreenOfThePresence } from "../../scripts/pass-sample/PlantedAnswers.mjs";

const SUITE_SCRIPTS = fileURLToPath(new URL("../../scripts/suite/", import.meta.url));

const PLUGIN = fileURLToPath(new URL("../../../../../plugins/laminar/", import.meta.url));

const RESULT_PREFIX = "RESULT ";

const MAXIMUM_STAGES = 40;

const readAgentType = listedFile => `laminar:${/^name: (\S+)$/m.exec(fs.readFileSync(path.join(PLUGIN, listedFile), "utf8"))[1]}`;

const AGENT_TYPES = new Set(JSON.parse(fs.readFileSync(path.join(PLUGIN, ".claude-plugin/plugin.json"), "utf8")).agents.map(readAgentType));

export const runSuiteScript = (name, suite, suitesFolder, options = []) =>
  spawnSync("node", [path.join(SUITE_SCRIPTS, name), "--suite", suite, "--suites-folder", suitesFolder, ...options], { encoding: "utf8" });

// The screen sees each sign in each abstraction, so every judge behind it is asked too.
function answerTheScreen(message, { schema }) {
  const { abstractions } = JSON.parse(fs.readFileSync(message.split("\n")[0].trim(), "utf8"));
  const signs = Object.entries(schema.properties.answers.items.properties).filter(([, { type }]) => type === "boolean").map(([sign]) => [sign, true]);
  return { answers: abstractions.map(({ abstractionId }) => ({ ...Object.fromEntries(signs), abstractionId })) };
}

export const answerWithNoFinding = (message, options) => (isAScreenOfThePresence(options.agentType) ? answerTheScreen(message, options) : createSmallestValue(options.schema));

const readResultOf = stdout => JSON.parse(stdout.split("\n").find(line => line.startsWith(RESULT_PREFIX)).slice(RESULT_PREFIX.length));

function openTheNextStage(batch, { suite, suitesFolder }, returnOptions = []) {
  const next = runSuiteScript("suite-next.mjs", suite, suitesFolder, ["--batch", String(batch), ...returnOptions]);
  if (next.status !== 0) throw new Error(`suite-next stopped: ${next.stderr}`);
  return readResultOf(next.stdout);
}

export async function finishTheBatch(batch, folders, answerTheCall = answerWithNoFinding) {
  const askedLabels = [];
  let opened = openTheNextStage(batch, folders);
  for (let stage = 1; !opened.done; stage += 1) {
    if (stage > MAXIMUM_STAGES) throw new Error(`the batch ${batch} is open after ${MAXIMUM_STAGES} stages`);

    const { returned, agentCalls } = await runFakeWorkflow(path.join(PLUGIN, "workflows/abstraction-review-ask.js"), opened.workflowArgs, { agentTypes: AGENT_TYPES, answerTheCall });
    askedLabels.push(...agentCalls.map(({ options }) => options.label));
    const returnFile = path.join(folders.suite, `return-${batch}-${stage}.json`);
    fs.writeFileSync(returnFile, JSON.stringify({ result: returned }));
    opened = openTheNextStage(batch, folders, ["--return", returnFile]);
  }
  return askedLabels;
}
