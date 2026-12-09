#!/usr/bin/env node
// Lists each member that the stored runs of a compare flag or change in opposite
// directions: an extract and an inline or merge, a rename and a rename back or to a
// third name, a member made private and then public again, and a finding of the
// plugin's review against a finding of the client's own review. It reads stored
// files only and starts no agent, so it costs $0.
//
// Usage: node .claude/skills/check-consistency/scripts/find-churn.mjs --design <results folder> [--design ...] [--review <review run folder> ...] --out <folder outside this repository, or under .workspace/projects/>
//
// The rows name the members of the reviewed code, so the output may hold client names
// and is written only outside this repository.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROJECTS_FOLDER_PATH, findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { formatChurnReport } from "./churn/ChurnReport.mjs";
import { findChurnRows } from "./churn/ChurnSearch.mjs";

const EXIT_USAGE = 2;
const repositoryRoot = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
const projectsFolder = path.join(repositoryRoot, PROJECTS_FOLDER_PATH);

const options = readOptions(process.argv.slice(2));

if (!options) {
  process.stderr.write("Usage: find-churn.mjs --design <results folder> [--design ...] [--review <review run folder> ...] --out <folder outside this repository, or under .workspace/projects/>\n");
  process.exit(EXIT_USAGE);
}

if (isInsideTheRepository(options.out)) {
  process.stderr.write(`The output names members of reviewed code and may hold client names, so it is never written inside ${repositoryRoot}, except under ${projectsFolder}, which git ignores.\n`);
  process.exit(EXIT_USAGE);
}

const rows = findChurnRows(options);
fs.mkdirSync(options.out, { recursive: true });
fs.writeFileSync(path.join(options.out, "churn.json"), `${JSON.stringify(rows, null, 1)}\n`);
fs.writeFileSync(path.join(options.out, "churn.md"), formatChurnReport(rows, options));
process.stdout.write(`${rows.length} churn rows written to ${path.join(options.out, "churn.md")} and churn.json\n`);

function readOptions(argumentList) {
  const read = { designs: [], reviews: [], out: "" };

  for (let at = 0; at < argumentList.length; at += 2) {
    const [name, value] = [argumentList[at], argumentList[at + 1]];
    if (!value) return null;
    if (name === "--design") read.designs.push(path.resolve(value));
    else if (name === "--review") read.reviews.push(path.resolve(value));
    else if (name === "--out") read.out = path.resolve(value);
    else return null;
  }

  return read.out && (read.designs.length > 0 || read.reviews.length > 0) ? read : null;
}

function isInsideTheRepository(folder) {
  return isUnder(repositoryRoot, folder) && !isUnder(projectsFolder, folder);
}

function isUnder(parentFolder, folder) {
  const relative = path.relative(parentFolder, folder);
  return !relative.startsWith("..") && !path.isAbsolute(relative);
}
