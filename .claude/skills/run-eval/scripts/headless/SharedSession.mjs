import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAXIMUM_CALLS_OF_A_STAGE } from "../../../../../plugins/laminar/skills/review/scripts/ask/CostPlan.mjs";
import { PLUGIN_FOLDER } from "./FrozenVersion.mjs";
import { findReviewScript } from "./ReviewCommands.mjs";
import { finishEachRun, SharedStage } from "./SharedStage.mjs";
import { WorkflowSession } from "./WorkflowSession.mjs";

const NEXT_SCRIPT = fileURLToPath(new URL("../next-of-shared-runs.mjs", import.meta.url));

const FOLDER_NUMBER_DIGITS = 3;

const SHARED_FOLDER_NAME = /^session-(\d+)$/;

const addCallCounts = (left, right) => Array.from({ length: Math.max(left.length, right.length) }, (_, index) => (left[index] ?? 0) + (right[index] ?? 0));

const isWithinTheLimit = callCounts => callCounts.every(calls => calls <= MAXIMUM_CALLS_OF_A_STAGE);

// The runs of 1 group are asked in the same workflows, so no stage of them together passes the limit of 1 workflow.
export function groupByTheirCalls(runs, readPlan) {
  const groups = [];
  for (const run of runs) {
    const callCountsOfTheRun = readPlan(run).stageCosts.map(({ calls }) => calls);
    const callCounts = addCallCounts(groups.at(-1)?.callCounts ?? [], callCountsOfTheRun);
    if (groups.length > 0 && isWithinTheLimit(callCounts)) Object.assign(groups.at(-1), { runs: [...groups.at(-1).runs, run], callCounts });
    else groups.push({ runs: [run], callCounts: callCountsOfTheRun });
  }
  return groups.map(group => group.runs);
}

export const groupIntoSessions = codeCaseRuns => [...Map.groupBy(codeCaseRuns, ({ run }) => run.repeat).values()]
  .flatMap(runsOfTheRepeat => groupByTheirCalls(runsOfTheRepeat, codeCaseRun => codeCaseRun.readPlan()));

export function findNextSharedFolderNumber(runRoot) {
  const numbers = fs.readdirSync(runRoot).map(name => Number(SHARED_FOLDER_NAME.exec(name)?.[1] ?? 0));
  return Math.max(0, ...numbers) + 1;
}

export class SharedSession {
  constructor({ codeCaseRuns, number, runRoot, versionFolder, session, guard }) {
    this.codeCaseRuns = codeCaseRuns;
    this.script = findReviewScript(versionFolder);
    this.folder = path.join(runRoot, `session-${String(number).padStart(FOLDER_NUMBER_DIGITS, "0")}`);
    this.stageFolder = path.join(this.folder, "stage");
    this.startFolder = path.join(this.folder, "start");
    this.workflowSession = new WorkflowSession({
      folder: this.folder, readableFolder: this.stageFolder, startFolder: this.startFolder, pluginFolder: path.join(versionFolder, PLUGIN_FOLDER), session, guard,
    });
  }

  async finish() {
    fs.mkdirSync(this.startFolder, { recursive: true });
    for (const codeCaseRun of this.codeCaseRuns) await codeCaseRun.openTheFirstStage();
    const sharedStage = SharedStage.create(this.stageFolder, this.script, this.codeCaseRuns.map(({ reviewFolder }) => reviewFolder));
    const opened = sharedStage.open();
    if (!opened.done) await this.workflowSession.ask("ask", opened.workflowArgs, `node "${NEXT_SCRIPT}" --shared "${this.stageFolder}"`);
    await finishEachRun(this.codeCaseRuns, ({ run }) => run.folder, codeCaseRun => codeCaseRun.finish());
  }
}
