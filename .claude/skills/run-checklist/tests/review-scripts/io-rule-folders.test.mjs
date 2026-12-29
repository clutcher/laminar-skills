import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { scripts } from "./planned-review-fixture.mjs";

const { CHECK_FILES_THE_RULES_REST_ON, FOLDERS_THE_RULES_REST_ON } = await import(`${scripts}/review/judges/io/IoRuleCache.mjs`);

const SCRIPTS_THAT_MAKE_THE_SUMMARY = ["review/prepare/abstractions/CodeGraphWalks.mjs", "review/judges/io/EndMethodsOfTheRun.mjs", "review/judges/io/IoSummary.mjs"];

const IMPORTED_FILE = /^(?:import|export)\b[^;]*?\bfrom "(\.[^"\n]+\.mjs)"/gm;

const listImportedFiles = (file, seenFiles = new Set()) => {
  if (seenFiles.has(file)) return seenFiles;
  seenFiles.add(file);
  for (const [, imported] of fs.readFileSync(file, "utf8").matchAll(IMPORTED_FILE)) listImportedFiles(path.resolve(path.dirname(file), imported), seenFiles);
  return seenFiles;
};

test("should hold every file that the end calls and their summary rest on in a folder or a check file that the saved I/O rules rest on", () => {
  const imported = SCRIPTS_THAT_MAKE_THE_SUMMARY.flatMap(file => [...listImportedFiles(path.join(scripts, file))]).map(file => path.relative(scripts, file));

  const isWatched = file => CHECK_FILES_THE_RULES_REST_ON.includes(file) || FOLDERS_THE_RULES_REST_ON.some(folder => file.startsWith(`${folder}/`));
  const outside = imported.filter(file => !isWatched(file));

  assert.ok(imported.length > 20);
  assert.deepEqual(outside, []);
});
