import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { scripts } from "./scratch-change.mjs";

const run = promisify(execFile);

const PARALLEL_LOADS = 16;

const scriptFilesUnder = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(child => {
  const childPath = path.join(folder, child.name);
  if (child.isDirectory()) return scriptFilesUnder(childPath);
  return child.name.endsWith(".mjs") ? [childPath] : [];
});

async function failedLoadOf(file) {
  try {
    await run(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(file)});`]);
    return null;
  } catch (error) {
    const reason = String(error.stderr || error.message).split("\n").find(line => /Error/.test(line)) || "failed";
    return `${path.relative(scripts, file)}: ${reason}`;
  }
}

test("should load every file of the code folder as the first module of a fresh process, so no strategy is used before its class exists", async () => {
  // given
  const files = scriptFilesUnder(path.join(scripts, "code"));

  // when
  const failed = [];
  for (let at = 0; at < files.length; at += PARALLEL_LOADS) {
    failed.push(...(await Promise.all(files.slice(at, at + PARALLEL_LOADS).map(failedLoadOf))).filter(Boolean));
  }

  // then
  assert.deepEqual(failed, []);
});
