import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

// The files of a case that grade.mjs --build and runReview.mjs prepare read: the 2 diffs build the fixture, judges.txt sets the judges of the prepare, and shape.json is the model of a shape case.
export const CASE_INPUT_FILES = ["base.diff", "change.diff", "judges.txt", "shape.json"];

const ABSENT_FILE_MARK = "absent";

export function getHashOfCaseInputs(caseDir) {
  const hash = createHash("sha256");
  for (const fileName of CASE_INPUT_FILES) {
    const file = path.join(caseDir, fileName);
    hash.update(`${fileName}\u0000`);
    hash.update(fs.existsSync(file) ? fs.readFileSync(file) : ABSENT_FILE_MARK);
    hash.update("\u0000");
  }
  return hash.digest("hex");
}

export function isStoredHashCurrent(hashFile, currentHash) {
  if (!fs.existsSync(hashFile)) return false;

  return fs.readFileSync(hashFile, "utf8").trim() === currentHash;
}

export function removeOutputsOfCase(outputFolder, caseName, outputPaths) {
  if (!caseName || caseName.includes(path.sep) || caseName === "." || caseName === "..") throw new Error(`no outputs removed: "${caseName}" is no case name`);
  const outputRoot = `${path.resolve(outputFolder)}${path.sep}`;
  const outsideOutputs = outputPaths.filter(outputPath => !path.resolve(outputPath).startsWith(outputRoot) || !path.basename(outputPath).startsWith(caseName));
  if (outsideOutputs.length) throw new Error(`no outputs removed: ${outsideOutputs.join(", ")} is no output of ${caseName} under ${outputFolder}`);

  for (const outputPath of outputPaths) fs.rmSync(path.resolve(outputPath), { recursive: true, force: true });
}
