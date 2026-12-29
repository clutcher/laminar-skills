#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listWorkingTreeChanges } from "./files/RepositoryFiles.mjs";
import { writeChecklistDigest } from "./report/ChecklistDigest.mjs";
import { findRepositoryRoot } from "./settings/MaintainerSettings.mjs";

const [outputFile] = process.argv.slice(2);

if (!outputFile) {
  process.stderr.write("usage: node digest-output.mjs <file with the output of checklist.mjs>\n");
  process.exit(2);
}

const repositoryRoot = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
process.stdout.write(writeChecklistDigest(fs.readFileSync(outputFile, "utf8"), listWorkingTreeChanges(repositoryRoot)));
