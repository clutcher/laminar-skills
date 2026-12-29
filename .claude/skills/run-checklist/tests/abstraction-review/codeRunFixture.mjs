import fs from "node:fs";
import path from "node:path";
import { ABSTRACTIONS_SCRIPTS_FOLDER, listRecords } from "./abstractionsFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { scratchChange, scripts } from "../review-scripts/scratch-change.mjs";

export const CODE_RUN_SCRIPTS_FOLDER = path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../review/prepare/abstractions/statements");

const { readAbstractionsAskedByFailure } = await import(path.join(scripts, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { writeCoverageOfTheCode } = await import(path.join(scripts, "review/prepare/CoverageOfTheCode.mjs"));
const { extractTheCode } = await import(path.join(scripts, "cli/commands/ExtractOfTheReview.mjs"));
const { buildFilesOfThePlan, writeFilesOfThePlan } = await import(path.join(scripts, "review/prepare/FilesOfThePlan.mjs"));

const readJson = (folder, fileName) => JSON.parse(fs.readFileSync(path.join(folder, fileName), "utf8"));

// The change as `extract --by-failure` reads it and `plan` writes it, before any question is chosen.
export function createCodeRunFolder(base, change, { paths } = {}) {
  const { repository } = scratchChange(base, change);
  const folder = createTemporaryFolder("code-run-");
  const { result: { runFolder } } = extractTheCode({ run: path.join(folder, "run"), repository, revisions: "main...change", isAskedByFailure: true }, folder);
  writeFilesOfThePlan(runFolder, buildFilesOfThePlan(runFolder, { options: { paths }, workingFolder: folder }));
  writeCoverageOfTheCode(runFolder);
  return { runFolder, repository };
}

export function convertChange(base, change, options) {
  const { runFolder } = createCodeRunFolder(base, change, options);
  const abstractionsFile = readAbstractionsAskedByFailure(runFolder).createAbstractionsFile();
  return {
    runFolder,
    abstractionsFile,
    coverageJson: readJson(runFolder, "coverage.json"),
    findNamed: name => listRecords(abstractionsFile).find(abstraction => abstraction.name === name),
    findMethod: name => listRecords(abstractionsFile).find(abstraction => abstraction.name === name && abstraction.scale === "method"),
    listInnerNames: name => {
      const indexedFile = new AbstractionsFile(abstractionsFile);
      const { id } = listRecords(abstractionsFile).find(abstraction => abstraction.name === name);
      return indexedFile.listInnerAbstractionsAndDecisions(id).map(inner => inner.name);
    },
  };
}
