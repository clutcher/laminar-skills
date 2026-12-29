import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getHashOfPrepareSources, isPreparedRunCurrent, removePreparedRun, storeSourcesHashOfRun } from "../scripts/eval-integrity/prepared-runs.mjs";

const createSources = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "prepare-sources-"));
  fs.mkdirSync(path.join(root, "scripts", "seating"), { recursive: true });
  fs.writeFileSync(path.join(root, "scripts", "seating", "SeatPlan.mjs"), "export const SEAT_KEY = \"rows\";\n");
  return root;
};

const hashSources = root => getHashOfPrepareSources(root, [path.join(root, "scripts")]);

const createPreparedRun = sourcesHash => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), "prepare-output-"));
  const runFolder = path.join(output, "runs", "late-boarding");
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "run-facts.json"), "{}\n");
  if (sourcesHash) storeSourcesHashOfRun(runFolder, sourcesHash);
  return { output, runFolder };
};

test("should reuse the run when the same scripts prepared it", () => {
  const sourcesHash = hashSources(createSources());
  const { runFolder } = createPreparedRun(sourcesHash);

  assert.equal(isPreparedRunCurrent(runFolder, sourcesHash), true);
});

test("should prepare the run again when a script changed", () => {
  const root = createSources();
  const { runFolder } = createPreparedRun(hashSources(root));
  fs.writeFileSync(path.join(root, "scripts", "seating", "SeatPlan.mjs"), "export const SEAT_KEY = \"seatRows\";\n");

  assert.equal(isPreparedRunCurrent(runFolder, hashSources(root)), false);
});

test("should prepare the run again when a script moved to another name", () => {
  const root = createSources();
  const { runFolder } = createPreparedRun(hashSources(root));
  fs.renameSync(path.join(root, "scripts", "seating", "SeatPlan.mjs"), path.join(root, "scripts", "seating", "CabinPlan.mjs"));

  assert.equal(isPreparedRunCurrent(runFolder, hashSources(root)), false);
});

test("should prepare the run again when no hash of the scripts is stored", () => {
  const sourcesHash = hashSources(createSources());
  const { runFolder } = createPreparedRun("");

  assert.equal(isPreparedRunCurrent(runFolder, sourcesHash), false);
});

test("should prepare the run again when the plan did not finish", () => {
  const sourcesHash = hashSources(createSources());
  const { runFolder } = createPreparedRun(sourcesHash);
  fs.rmSync(path.join(runFolder, "run-facts.json"));

  assert.equal(isPreparedRunCurrent(runFolder, sourcesHash), false);
});

test("should remove the run and its hash and keep the other run", () => {
  const { output, runFolder } = createPreparedRun(hashSources(createSources()));
  const otherRunFolder = path.join(output, "runs", "gate-change");
  fs.mkdirSync(otherRunFolder);

  removePreparedRun(output, "late-boarding", runFolder);

  assert.deepEqual(fs.readdirSync(path.join(output, "runs")), ["gate-change"]);
});
