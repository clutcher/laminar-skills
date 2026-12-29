import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { runFakeWorkflow } from "../../../run-checklist/scripts/fake-run/workflow-runtime.mjs";
import { JUDGES, getAgentOfTheReview } from "../../../../../plugins/laminar/skills/review/scripts/review/judges/AgentsOfTheReview.mjs";
import { RUN_FOLDER_WORD } from "./StoredCalls.mjs";

const AGENT_TYPES = new Set([...JUDGES, ...["screen-presence", "screen-io", "answer-finder", "refuter", "verifier"].map(getAgentOfTheReview)].map(({ agent }) => `laminar:${agent}`));

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

// The review as it stood before the packages of the move onto the new engine replaced it. What it writes for a planted run is the expected side of that run.
export class PresentReview {
  constructor(repository, cacheFolder) {
    this.plugin = path.join(repository, "plugins", "laminar");
    this.runEval = path.join(repository, ".claude", "skills", "run-eval", "scripts");
    this.cacheFolder = cacheFolder;
  }

  run(command, runFolder, options) {
    const { status, stderr } = spawnSync("node", [path.join(this.plugin, "skills", "review", "scripts", "runReview.mjs"), command, "--run", runFolder, ...options], { encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, XDG_CACHE_HOME: this.cacheFolder } });
    if (status !== 0) throw new Error(`${command} of the present review stopped in ${runFolder}: ${stderr}`);
  }

  async convertTheStoredFile(runFolder) {
    const { convertStoredCodeReviewFile } = await import(pathToFileURL(path.join(this.runEval, "version-5", "convert-stored-run.mjs")).href);
    convertStoredCodeReviewFile(runFolder);
  }

  async readStatedTextsOfTheCode(runFolder) {
    const { readAbstractionsOfTheCodeRun } = await import(pathToFileURL(path.join(this.plugin, "skills", "review", "scripts", "review", "prepare", "abstractions", "statements", "CodeRunStep.mjs")).href);
    return readAbstractionsOfTheCodeRun(runFolder);
  }

  async askTheWorkflow(name, runFolder, args, answerTheCall) {
    const calls = [];
    const answerAndKeep = (message, { agentType, model, effort }) => {
      const answer = answerTheCall(message.replaceAll(path.resolve(runFolder), RUN_FOLDER_WORD), agentType, path.resolve(runFolder)) ?? null;
      const shownMessage = message.replaceAll(path.resolve(runFolder), RUN_FOLDER_WORD).trimEnd();
      if (!calls.some(call => call.message === shownMessage)) calls.push({ file: shownMessage.split("\n")[0].replace(`${RUN_FOLDER_WORD}/`, ""), message: shownMessage, agentType, model, effort, answer });
      return answer;
    };
    const { returned } = await runFakeWorkflow(path.join(this.plugin, "workflows", `${name}.js`), { runFolder: path.resolve(runFolder), ...args }, { agentTypes: AGENT_TYPES, answerTheCall: answerAndKeep });
    return { returned, calls };
  }

  // The merge reads the possible findings and the render the verdicts, as the skill runs them.
  takeTheReturn(runFolder, name, returned, optionsOfTheReport = []) {
    const file = path.join(runFolder, "returns", `${name}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(returned, null, 2));
    if (name === "possible-findings") this.run("merge", runFolder, ["--findings", file]);
    else this.run("render", runFolder, ["--verdicts", file, ...optionsOfTheReport]);
  }

  askTheJudges(runFolder, answerTheCall) {
    return this.askTheWorkflow("review-judge", runFolder, { prepared: readJson(path.join(runFolder, "prepare-return.json")) }, answerTheCall);
  }

  askTheSecondLook(runFolder, answerTheCall) {
    return this.askTheWorkflow("review-verify", runFolder, { merged: readJson(path.join(runFolder, "merge-return.json")) }, answerTheCall);
  }
}
