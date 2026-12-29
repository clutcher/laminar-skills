import fs from "node:fs";
import path from "node:path";

const FOLDER_WITH_LOGS = /^(?:run|session)-\d+$/;

const SESSION_LOG_NAME = /\.jsonl$/;

function readResultEvent(line) {
  try {
    const event = JSON.parse(line);
    return event.type === "result" ? event : undefined;
  } catch {
    return undefined;
  }
}

export function readCostOfTheSession(logFile) {
  return fs.readFileSync(logFile, "utf8").split("\n").map(readResultEvent).findLast(event => event !== undefined)?.total_cost_usd;
}

export function listSessionLogsOfTheRun(runFolder) {
  if (!fs.existsSync(runFolder)) return [];
  return fs.readdirSync(runFolder).filter(name => SESSION_LOG_NAME.test(name)).map(name => path.join(runFolder, name));
}

export function sumCostsOfTheRound(runRoot, dollarsOfALogWithNoCost) {
  const logs = fs.readdirSync(runRoot)
    .filter(name => FOLDER_WITH_LOGS.test(name))
    .flatMap(name => listSessionLogsOfTheRun(path.join(runRoot, name)));
  const costs = logs.map(readCostOfTheSession);
  return {
    sessions: logs.length,
    unmeasured: costs.filter(cost => cost === undefined).length,
    dollars: costs.reduce((sum, cost) => sum + (cost ?? dollarsOfALogWithNoCost), 0),
  };
}
