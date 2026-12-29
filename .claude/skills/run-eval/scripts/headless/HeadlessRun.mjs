import fs from "node:fs";
import path from "node:path";
import { ABSTRACTIONS_FILE } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { PLUGIN_FOLDER } from "./FrozenVersion.mjs";
import { saveLostAnswers } from "./LostAnswers.mjs";
import { findReviewScript, RunFailure, runReviewCommand } from "./ReviewCommands.mjs";
import { DONE_FILE, writeJsonToTheFile } from "./Round.mjs";
import { WorkflowSession } from "./WorkflowSession.mjs";

const OUTLINED_MARKER = "outlined.json";

export const PLANNED_MARKER = "planned.json";

export class HeadlessRun {
  constructor({ run, runRoot, versionFolder, checks, readableFolder, session, guard }) {
    this.run = run;
    this.folder = path.join(runRoot, run.folder);
    this.script = findReviewScript(versionFolder);
    this.reviewFolder = path.join(this.folder, "run");
    this.startFolder = path.join(this.folder, "start");
    this.checks = checks;
    this.temporaryFolder = session.environment?.TMPDIR;
    this.workflowSession = new WorkflowSession({
      folder: this.folder, readableFolder: readableFolder ?? this.reviewFolder, startFolder: this.startFolder, pluginFolder: path.join(versionFolder, PLUGIN_FOLDER), session, guard,
    });
  }

  // The outline asks no agent, and what it returns holds the calls of the text stages.
  async outline() {
    fs.mkdirSync(this.startFolder, { recursive: true });
    const marker = path.join(this.folder, OUTLINED_MARKER);
    if (!fs.existsSync(marker)) await this.#openTheTextStage();
    return JSON.parse(fs.readFileSync(marker, "utf8"));
  }

  async plan() {
    fs.mkdirSync(this.startFolder, { recursive: true });
    await this.#findTheAbstractions();
    await this.#planTheQuestions();
  }

  async finish() {
    await this.plan();
    await this.#askTheQuestions();
    await this.#command(["results", "--run", this.reviewFolder]);
    writeJsonToTheFile(path.join(this.folder, DONE_FILE), { repeat: this.run.repeat });
  }

  async #findTheAbstractions() {
    if (this.#holdsTheAbstractions()) return;
    if (this.run.abstractionsFile !== undefined) {
      await this.#command([...this.#textStageCommand(), "--abstractions", this.run.abstractionsFile], this.run.caseFolder);
      return;
    }
    const opened = await this.#openTheTextStage();
    if (opened.workflowArgs !== undefined) await this.#ask("find", opened.workflowArgs, this.#textStageCommand());
    if (!this.#holdsTheAbstractions()) throw new RunFailure("the session that finds the abstractions ended with no abstractions file");
  }

  #textStageCommand() {
    return ["extract", "--by-failure", "--run", this.reviewFolder];
  }

  #holdsTheAbstractions() {
    return fs.existsSync(path.join(this.reviewFolder, ABSTRACTIONS_FILE));
  }

  async #openTheTextStage() {
    const marker = path.join(this.folder, OUTLINED_MARKER);
    if (fs.existsSync(marker)) return this.#command(this.#textStageCommand());

    const source = path.join(this.folder, "source", "document.md");
    fs.mkdirSync(path.dirname(source), { recursive: true });
    fs.copyFileSync(this.run.document, source);
    const result = await this.#command([...this.#textStageCommand(), "--document", source]);
    writeJsonToTheFile(marker, result);
    return result;
  }

  async #planTheQuestions() {
    const marker = path.join(this.folder, PLANNED_MARKER);
    if (fs.existsSync(marker)) return;

    const checkOptions = this.checks === undefined ? [] : ["--checks", this.checks];
    await this.#command(["plan", "--run", this.reviewFolder, ...checkOptions]);
    writeJsonToTheFile(marker, {});
  }

  async #askTheQuestions() {
    const next = ["next", "--run", this.reviewFolder];
    await saveLostAnswers({ runFolder: this.reviewFolder, temporaryFolder: this.temporaryFolder, script: this.script, workingFolder: this.startFolder });
    const opened = await this.#command([...next, "--approved"]);
    if (opened.done) return;

    await this.#ask("ask", opened.workflowArgs, next);
    const left = await this.#command(next);
    if (!left.done) throw new RunFailure(`the session ended with stage ${left.stage} still open`);
  }

  #command(commandArguments, workingFolder = this.startFolder) {
    return runReviewCommand(this.script, commandArguments, workingFolder);
  }

  #ask(name, workflowArgs, returnArguments) {
    const returnCommand = `node "${this.script}" ${returnArguments.map(each => (each.startsWith("--") ? each : `"${each}"`)).join(" ")}`;
    return this.workflowSession.ask(name, workflowArgs, returnCommand);
  }
}
