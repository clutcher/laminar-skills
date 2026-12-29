import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { RunFailure } from "./ReviewCommands.mjs";
import { listSessionLogsOfTheRun, readCostOfTheSession } from "./SessionLogs.mjs";

const MILLISECONDS_PER_MINUTE = 60_000;

export const DEFAULT_SESSION_MINUTES = "60";

// claude -p stops a workflow that still runs 10 minutes after the last turn and discards its answers, so the session waits, up to its own limit.
const SESSION_WAITS_FOR_ITS_WORKFLOW = Object.freeze({ CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: "0" });

export class RoundStopReached extends Error {}

const createPrompt = (workflowArgs, returnCommand) => [
  "I ask you explicitly to run a workflow. Repeat these 2 moves, and do nothing else. Start no agent and write no file of your own.",
  `1. Start the Workflow tool with name "laminar:abstraction-review-ask" and args ${JSON.stringify(workflowArgs)}. Wait until it ends.`,
  `2. Run in Bash: ${returnCommand} --return <the output file of the workflow task>`,
  `Where the RESULT line of move 2 holds "workflow", go back to move 1 with its "workflowArgs" as args. Where it holds no "workflow", stop and print that RESULT line. Where a command or the workflow fails, print the error and stop.`,
  "",
].join("\n");

export class SpendingGuard {
  constructor({ sessionDollars, roundDollars, spentDollars }) {
    this.sessionDollars = sessionDollars;
    this.roundDollars = roundDollars;
    this.spentDollars = spentDollars;
  }

  stopWherePassed() {
    if (this.spentDollars >= this.roundDollars) throw new RoundStopReached(`the round spent $${this.spentDollars.toFixed(2)}, which reaches its stop of $${this.roundDollars.toFixed(2)}`);
  }

  // What the sessions of 1 run root can cost: a session that runs when the round reaches its stop still ends.
  static formatBound({ sessionDollars, roundDollars, atOnce }) {
    return `the sessions cost at most $${(roundDollars + atOnce * sessionDollars).toFixed(2)}: the round stop $${roundDollars.toFixed(2)} and ${atOnce} session(s) at once at $${sessionDollars.toFixed(2)} each`;
  }

  addCostOfTheSession(logFile) {
    this.spentDollars += readCostOfTheSession(logFile) ?? this.sessionDollars;
  }
}

export class WorkflowSession {
  constructor({ folder, readableFolder, startFolder, pluginFolder, session, guard }) {
    Object.assign(this, { folder, readableFolder, startFolder, pluginFolder, session, guard });
  }

  async ask(name, workflowArgs, returnCommand) {
    this.guard.stopWherePassed();
    const attempt = listSessionLogsOfTheRun(this.folder).length + 1;
    const logFile = path.join(this.folder, `${name}-${attempt}.jsonl`);
    const prompt = createPrompt(workflowArgs, returnCommand);
    fs.writeFileSync(path.join(this.folder, `${name}-${attempt}.prompt.txt`), prompt);
    await this.#start(prompt, logFile);
    this.guard.addCostOfTheSession(logFile);
  }

  #start(prompt, logFile) {
    const { claude, model, minutes, environment, extraArguments } = this.session;
    const sessionArguments = [
      "-p", "--plugin-dir", this.pluginFolder, "--strict-mcp-config", "--model", model,
      "--max-budget-usd", String(this.guard.sessionDollars),
      "--allowedTools", "Bash(node:*)", "Read", "Workflow",
      "--disallowedTools", "Agent", "Monitor",
      "--add-dir", this.readableFolder, "--output-format", "stream-json", "--verbose", ...extraArguments,
    ];
    const log = fs.openSync(logFile, "w");
    const errors = fs.openSync(logFile.replace(/\.jsonl$/, ".err"), "w");
    return new Promise((resolve, reject) => {
      const startedSession = spawn(claude, sessionArguments, { cwd: this.startFolder, env: { ...environment, ...SESSION_WAITS_FOR_ITS_WORKFLOW }, stdio: ["pipe", log, errors], timeout: minutes * MILLISECONDS_PER_MINUTE });
      startedSession.on("error", error => reject(new RunFailure(`the session did not start: ${error.message}`)));
      startedSession.on("close", resolve);
      startedSession.stdin.on("error", () => {});
      startedSession.stdin.end(prompt);
    }).finally(() => {
      fs.closeSync(log);
      fs.closeSync(errors);
    });
  }
}
