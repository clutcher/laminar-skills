#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { SHARED_SETTINGS_PATH, findRepositoryRoot, readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { describeBranch } from "./status/BranchStatus.mjs";
import { describeChecklist } from "./status/ChecklistStatus.mjs";
import { describePendingRulings } from "./status/PendingRulings.mjs";
import { describeTickets } from "./status/TicketStatus.mjs";

const { values: options } = parseArgs({ options: { root: { type: "string" }, base: { type: "string", default: "origin/main" } } });
const repositoryRoot = options.root ? path.resolve(options.root) : findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
const settings = readSharedSettings(path.join(repositoryRoot, SHARED_SETTINGS_PATH));

const statusLines = [
  ...describeBranch(repositoryRoot, options.base),
  ...describeChecklist(repositoryRoot, settings),
  ...describePendingRulings(repositoryRoot),
  ...describeTickets(repositoryRoot),
];

process.stdout.write(`${statusLines.join("\n")}\n`);
