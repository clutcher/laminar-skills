import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { importFromThePlugin, planTheFilesOfTheRun } from "../headless/PlanOfTheFiles.mjs";
import { writeJsonFile } from "../../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";

const RESULT_LINE = /^RESULT (\{.*)$/m;

export class ReplayStop extends Error {}

const isWithoutAnAnswer = answer => answer === undefined || answer === null;

const readCallsOfAStageFile = stageFile => fs.readFileSync(stageFile, "utf8").split("\n").filter(line => line.startsWith("{")).map(line => JSON.parse(line.replace(/,$/, "")));

// Runs the commands of 1 review as a user runs them, with a stored answer in the place of each agent.
class CommandReplay {
  constructor(runCommandLine, { runFolder, workingFolder = runFolder }) {
    this.runCommandLine = runCommandLine;
    this.runFolder = runFolder;
    this.workingFolder = workingFolder;
    this.sentCalls = [];
    this.returnCount = 0;
    this.refusedCount = 0;
  }

  async run(words, standardInput = "") {
    const lines = [];
    const errorLines = [];
    const exitCode = await this.runCommandLine(words, this.workingFolder, () => standardInput, line => lines.push(line), line => errorLines.push(line));
    if (exitCode !== 0) throw new ReplayStop(`${words[0]} stopped: ${errorLines.join(" ").slice(0, 600)}`);
    return JSON.parse(RESULT_LINE.exec(lines.join("\n"))[1]);
  }

  async askEachStage(findAnswer) {
    let stage = await this.run(["next", "--run", this.runFolder, "--approved"]);
    while (!stage.done) {
      const calls = this.readCallsOfTheStage(stage);
      this.sentCalls.push(...calls);
      stage = await this.run(["next", "--run", this.runFolder, "--return", this.writeReturn(calls, findAnswer)]);
      this.refusedCount += stage.answers.refused;
    }
  }

  // command is the words of the command that saves the answers of a text stage and opens the next one.
  async askEachTextStage(firstStage, command, findAnswer) {
    let stage = firstStage;
    while (stage.workflowArgs !== undefined) stage = await this.run([...command, "--run", this.runFolder, "--return", this.writeReturn(this.readCallsOfTheStage(stage), findAnswer)]);
  }

  readCallsOfTheStage({ workflowArgs: { stageFiles } }) {
    return stageFiles.flatMap(readCallsOfAStageFile);
  }

  writeReturn(calls, findAnswer) {
    this.returnCount += 1;
    const returnFile = path.join(this.runFolder, "returns-of-the-proof", `${this.returnCount}.json`);
    fs.mkdirSync(path.dirname(returnFile), { recursive: true });
    writeJsonFile(returnFile, { answers: calls.map(call => ({ callHash: call.callHash, answer: findAnswer(call) })).filter(({ answer }) => !isWithoutAnAnswer(answer)) });
    return returnFile;
  }
}

export class ReviewReplay extends CommandReplay {
  static async create(plugin, folders) {
    const { runReviewCommandLine } = await importFromThePlugin(plugin, "cli/commands/ReviewCommandLine.mjs");
    return new ReviewReplay(runReviewCommandLine, folders, plugin);
  }

  constructor(runCommandLine, folders, plugin) {
    super(runCommandLine, folders);
    this.plugin = plugin;
  }

  planFromTheFilesOfTheRun() {
    return planTheFilesOfTheRun(this.plugin, this.runFolder, { workingFolder: this.workingFolder });
  }
}

// The former skill abstraction-review as it stood before the move, in the copy of that state.
export async function createReplayOfTheFormerSkill(present, folders) {
  const { runCommandLine } = await import(pathToFileURL(path.join(present, "plugins/laminar/skills/abstraction-review/scripts/cli/CommandRunner.mjs")).href);
  return new CommandReplay(runCommandLine, folders);
}
