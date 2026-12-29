import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "../../../run-checklist/tests/review-scripts/temporary-folders.mjs";

const UNION_WRITER = fileURLToPath(new URL("../../scripts/one-shot/write-union-review.mjs", import.meta.url));

const PLUGIN_ROOT = fileURLToPath(new URL("../../../../../plugins/laminar", import.meta.url));

const createReviewFolder = furtherFiles => {
  const folder = createTemporaryFolder("write-union-review-");
  const files = { "review.md": "**Run** · repository mode\n\n## Limits\n", "review-evidence.md": "", "review.sarif": '{"runs":[{"results":[]}]}', ...furtherFiles };
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(folder, name), text);
  return folder;
};

const writeTheUnion = (firstFolder, secondFolder) => {
  const inputFolder = path.join(createTemporaryFolder("write-union-review-input-"), "input");
  const finished = spawnSync(process.execPath, [UNION_WRITER, PLUGIN_ROOT, firstFolder, secondFolder, inputFolder], { encoding: "utf8" });
  assert.equal(finished.status, 0, finished.stderr);
  return { printed: finished.stdout, reviewFolder: path.join(inputFolder, "review") };
};

const PLAN_OF_AN_EARLIER_VERSION = Object.freeze({ "prepare.json": '{"codeUnderReview":[]}' });

test("should copy the plan of review 1 when a review of an earlier version is joined", () => {
  // given
  const folder = createReviewFolder(PLAN_OF_AN_EARLIER_VERSION);

  // when
  const { reviewFolder } = writeTheUnion(folder, folder);

  // then
  assert.equal(fs.readFileSync(path.join(reviewFolder, "prepare.json"), "utf8"), PLAN_OF_AN_EARLIER_VERSION["prepare.json"]);
});

test("should warn when the 2 reviews hold other abstractions", () => {
  // given
  const [firstFolder, secondFolder] = ["Cart", "Shelf"].map(name => createReviewFolder({ ...PLAN_OF_AN_EARLIER_VERSION, "abstractions.json": JSON.stringify({ abstractions: [{ id: "A1", name }] }) }));

  // when
  const { printed, reviewFolder } = writeTheUnion(firstFolder, secondFolder);

  // then
  assert.match(printed, /^warning: abstractions\.json differs between the 2 reviews/m);
  assert.match(fs.readFileSync(path.join(reviewFolder, "abstractions.json"), "utf8"), /Cart/);
});
