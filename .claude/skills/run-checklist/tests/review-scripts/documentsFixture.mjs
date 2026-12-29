import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const REVIEW_SCRIPTS_FOLDER = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

export function createFolder(context, filesByPathMap = {}) {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "documents-")));
  context.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  writeFiles(folder, filesByPathMap);
  return folder;
}

export function writeFiles(folder, filesByPathMap) {
  for (const [filePath, text] of Object.entries(filesByPathMap)) {
    fs.mkdirSync(path.dirname(path.join(folder, filePath)), { recursive: true });
    fs.writeFileSync(path.join(folder, filePath), text);
  }
}

export const runReviewStep = (step, runFolder, given = [], input = "") => execFileSync(
  "node",
  [path.join(REVIEW_SCRIPTS_FOLDER, "runReview.mjs"), step, "--run", runFolder, ...given],
  { encoding: "utf8", input, stdio: ["pipe", "pipe", "pipe"] },
);

export const readRunJson = (runFolder, file) => JSON.parse(fs.readFileSync(path.join(runFolder, file), "utf8"));

export const listCodeUnderReviewTexts = runFolder => fs.readdirSync(path.join(runFolder, "code-under-review"))
  .sort((left, right) => Number(left.match(/\d+/)[0]) - Number(right.match(/\d+/)[0]))
  .map(file => fs.readFileSync(path.join(runFolder, "code-under-review", file), "utf8"));
