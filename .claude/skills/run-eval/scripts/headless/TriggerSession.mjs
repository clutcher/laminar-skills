import { spawn } from "node:child_process";
import fs from "node:fs";
import { readCostOfTheSession } from "./SessionLogs.mjs";

const PLUGIN_PREFIX = "laminar:";

const TURNS_UNTIL_A_SKILL_STARTS = 4;

const SESSION_MILLISECONDS = 5 * 60_000;

export const Verdict = Object.freeze({
  PASSED: "passed",
  MISSED: "missed",
  WRONG_START: "wrong start",
  NOT_RUN: "not run",
});

function readStartedSkillsOfThePlugin(logFile) {
  const skillNames = fs.readFileSync(logFile, "utf8").split("\n")
    .filter(line => line.startsWith("{"))
    .map(line => JSON.parse(line))
    .filter(event => event.type === "assistant")
    .flatMap(event => event.message.content)
    .filter(block => block.type === "tool_use" && block.name === "Skill")
    .map(block => block.input.skill)
    .filter(name => name.startsWith(PLUGIN_PREFIX))
    .map(name => name.slice(PLUGIN_PREFIX.length));
  return [...new Set(skillNames)];
}

function judgeStart(expectedSkill, startedSkill) {
  if (startedSkill === expectedSkill) return Verdict.PASSED;
  return startedSkill === null ? Verdict.MISSED : Verdict.WRONG_START;
}

export class TriggerSession {
  constructor({ claude, model, pluginFolder, sessionDollars, startFolder, guard, triggerCase, logFile }) {
    Object.assign(this, { claude, model, pluginFolder, sessionDollars, startFolder, guard, triggerCase, logFile });
  }

  async finish() {
    if (this.#hasFinished()) return;
    this.guard.stopWherePassed();
    await this.#start();
    this.guard.addCostOfTheSession(this.logFile);
  }

  readResult() {
    const [started = null, ...startedLater] = readStartedSkillsOfThePlugin(this.logFile);
    return { verdict: this.#hasFinished() ? judgeStart(this.triggerCase.skill, started) : Verdict.NOT_RUN, started, startedLater };
  }

  #hasFinished() {
    return fs.existsSync(this.logFile) && readCostOfTheSession(this.logFile) !== undefined;
  }

  #start() {
    const sessionArguments = [
      "-p", "--plugin-dir", this.pluginFolder, "--setting-sources", "project", "--strict-mcp-config", "--model", this.model,
      "--max-turns", String(TURNS_UNTIL_A_SKILL_STARTS), "--max-budget-usd", String(this.sessionDollars),
      "--allowedTools", "Skill", "Read", "Glob", "Grep", "--disallowedTools", "Agent", "Workflow", "Bash", "Write", "Edit",
      "--output-format", "stream-json", "--verbose",
    ];
    const log = fs.openSync(this.logFile, "w");
    const errors = fs.openSync(`${this.logFile}.err`, "w");
    return new Promise((resolve, reject) => {
      const startedSession = spawn(this.claude, sessionArguments, { cwd: this.startFolder, stdio: ["pipe", log, errors], timeout: SESSION_MILLISECONDS });
      startedSession.on("error", reject);
      startedSession.on("close", resolve);
      startedSession.stdin.on("error", () => {});
      startedSession.stdin.end(this.triggerCase.request);
    }).finally(() => {
      fs.closeSync(log);
      fs.closeSync(errors);
    });
  }
}
