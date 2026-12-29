import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { hashTheCodeGraph, stopOnAnExtractOfNoPlan } = await import(path.join(scripts, "run-files/CodeGraphHash.mjs"));

const createRunFolder = codeGraph => {
  const runFolder = createTemporaryFolder("code-graph-");
  fs.writeFileSync(path.join(runFolder, "code-graph.json"), JSON.stringify(codeGraph));
  return runFolder;
};

test("should let results go on where plan read the code graph of the run folder", () => {
  // given
  const runFolder = createRunFolder({ files: ["Berth.java"] });

  // when
  const check = () => stopOnAnExtractOfNoPlan(runFolder, { mode: "REPOSITORY", codeGraphHash: hashTheCodeGraph(runFolder) });

  // then
  assert.doesNotThrow(check);
});

for (const { words, codeGraphHash } of [{ words: "read another code graph", codeGraphHash: "the hash of the earlier graph" }, { words: "has not run since", codeGraphHash: undefined }]) {
  test(`should stop results and say to run plan where plan ${words}`, () => {
    // given
    const runFolder = createRunFolder({ files: ["Berth.java"] });

    // when
    const check = () => stopOnAnExtractOfNoPlan(runFolder, { mode: "PATCH", codeGraphHash });

    // then
    assert.throws(check, /again after the last plan; run plan/);
  });
}

test("should ask no code graph of a review of a document that a plan has read", () => {
  // when
  const check = () => stopOnAnExtractOfNoPlan(createTemporaryFolder("document-"), { mode: "DOCUMENT", judgeCalls: [] });

  // then
  assert.doesNotThrow(check);
});
