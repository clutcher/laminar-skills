import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { addMeantIdsOfTheCode, isAskedLine, listLinesOfTheCodeCase, QUESTION_CHECK_IDS } from "../../../../../plugins/laminar/evals/code-case-lines.mjs";
import { ABSTRACTIONS_FILE, ReviewScope } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { RUN_PLAN_FILE } from "../../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";
import { setAsideTheFailedPreparation } from "./FailedPreparation.mjs";
import { saveLostAnswers } from "./LostAnswers.mjs";
import { PLUGIN_FOLDER } from "./FrozenVersion.mjs";
import { PLANNED_MARKER } from "./HeadlessRun.mjs";
import { planTheFilesOfTheRun } from "./PlanOfTheFiles.mjs";
import { findReviewScript, runNode, runReviewCommand, RunFailure } from "./ReviewCommands.mjs";
import { DONE_FILE, readJsonOfTheFile, writeJsonToTheFile } from "./Round.mjs";

const CASE_BUILDER = fileURLToPath(new URL("../../../../../plugins/laminar/evals/grade.mjs", import.meta.url));

const PATCH_ENDING = ".diff";

function keepOnlyTheAbstractionsOfTheLines(caseFolder, abstractionsPath) {
  const abstractionsFile = readJsonOfTheFile(abstractionsPath);
  const caseLines = listLinesOfTheCodeCase(caseFolder).filter(isAskedLine);
  const askedIds = new Set(caseLines.flatMap(caseLine => addMeantIdsOfTheCode(caseLine, abstractionsFile).meantIdsOfEachName.flat()));
  const keepTheAskedOnesJudged = record => (record.id === undefined || askedIds.has(record.id) ? record : { ...record, reviewScope: ReviewScope.CONTEXT_ONLY });
  const abstractions = abstractionsFile.abstractions.map(keepTheAskedOnesJudged);
  const decisions = abstractionsFile.decisions.map(keepTheAskedOnesJudged);
  writeJsonToTheFile(abstractionsPath, { ...abstractionsFile, abstractions, decisions });
}

export class CodeCaseRun {
  constructor({ run, runRoot, versionFolder, checks, asksWholeCases, temporaryFolder }) {
    this.temporaryFolder = temporaryFolder;
    this.run = run;
    this.folder = path.join(runRoot, run.folder);
    this.reviewFolder = path.join(this.folder, "run");
    this.script = findReviewScript(versionFolder);
    this.versionFolder = versionFolder;
    this.checks = checks?.split(",") ?? QUESTION_CHECK_IDS;
    this.asksWholeCases = asksWholeCases;
  }

  async prepare() {
    if (fs.existsSync(path.join(this.folder, PLANNED_MARKER))) return;

    if (fs.existsSync(this.reviewFolder)) setAsideTheFailedPreparation(this.folder, "an earlier preparation did not end");
    try {
      await this.#planTheQuestions();
    } catch (error) {
      if (!(error instanceof RunFailure)) throw error;
      throw new RunFailure(setAsideTheFailedPreparation(this.folder, error.message));
    }
  }

  readPlan() {
    return readJsonOfTheFile(path.join(this.reviewFolder, RUN_PLAN_FILE));
  }

  async openTheFirstStage() {
    await saveLostAnswers({ runFolder: this.reviewFolder, temporaryFolder: this.temporaryFolder, script: this.script, workingFolder: this.folder });
    return this.#command(["next", "--run", this.reviewFolder, "--approved"]);
  }

  async finish() {
    const left = await this.#command(["next", "--run", this.reviewFolder]);
    if (!left.done) throw new RunFailure(`the session ended with stage ${left.stage} still open`);

    await this.#command(["results", "--run", this.reviewFolder]);
    writeJsonToTheFile(path.join(this.folder, DONE_FILE), { repeat: this.run.repeat });
  }

  async #planTheQuestions() {
    const repository = path.join(this.folder, "repo");
    fs.mkdirSync(this.folder, { recursive: true });
    const built = (await runNode(CASE_BUILDER, ["--build", repository, this.run.caseFolder], this.folder)).trim();
    const source = built.endsWith(PATCH_ENDING) ? ["--diff", built] : ["--repo", repository, "--range", built];
    await this.#command(["extract", "--by-failure", "--run", this.reviewFolder, ...source]);
    await this.#command(["plan", "--run", this.reviewFolder, "--checks", this.checks.join(",")]);
    if (!this.asksWholeCases) await this.#planOnlyTheAbstractionsOfTheLines();
    writeJsonToTheFile(path.join(this.folder, PLANNED_MARKER), {});
  }

  async #planOnlyTheAbstractionsOfTheLines() {
    keepOnlyTheAbstractionsOfTheLines(this.run.caseFolder, path.join(this.reviewFolder, ABSTRACTIONS_FILE));
    await planTheFilesOfTheRun(path.join(this.versionFolder, PLUGIN_FOLDER), this.reviewFolder, { options: { checks: this.checks }, workingFolder: this.folder });
  }

  #command(commandArguments) {
    return runReviewCommand(this.script, commandArguments, this.folder);
  }
}
