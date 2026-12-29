import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const TICKETS_FOLDER = "_bmad-output";
const TICKETS_SCRIPT = "_bmad/method/scripts/tickets.py";
const CONTAINER_NAME = /^(?:program|initiative|epic)-/;
const TITLE_LINE = /^title:\s*"?(.*?)"?\s*$/m;
const TOTAL_KEY = "total";
const STATE_MEANINGS = {
  done: "marked done in their ticket",
  review: "built and waiting for a review, so not done",
  "in-progress": "being worked on or blocked",
  backlog: "not started",
  planned: "planned and not yet written as a ticket",
  dropped: "given up",
};

export function describeTickets(repositoryRoot) {
  const ticketsFolder = path.join(repositoryRoot, TICKETS_FOLDER);

  if (!fs.existsSync(ticketsFolder)) {
    return [`Tickets: ${TICKETS_FOLDER} does not exist`];
  }

  const containerLines = fs.readdirSync(ticketsFolder)
    .filter((name) => CONTAINER_NAME.test(name))
    .sort()
    .map((name) => `- ${readTitle(path.join(ticketsFolder, name, `${name}.md`)) ?? name}: ${countTicketsByState(repositoryRoot, name)}`);

  return ["Tickets (1 ticket is 1 piece of planned work) of each larger goal:", ...containerLines];
}

function readTitle(rootFile) {
  return fs.existsSync(rootFile) ? fs.readFileSync(rootFile, "utf8").match(TITLE_LINE)?.[1] : undefined;
}

function countTicketsByState(repositoryRoot, containerName) {
  const run = spawnSync("uv", ["run", TICKETS_SCRIPT, "status", `${TICKETS_FOLDER}/${containerName}`], { cwd: repositoryRoot, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

  if (run.status !== 0) {
    return `not read, run ${TICKETS_SCRIPT} status by hand`;
  }

  const { counts } = JSON.parse(run.stdout);
  const stateTexts = Object.entries(counts)
    .filter(([state]) => state !== TOTAL_KEY)
    .map(([state, count]) => `${count} ${STATE_MEANINGS[state] ?? state}`);

  return `${counts[TOTAL_KEY]} tickets: ${stateTexts.join("; ")}`;
}
