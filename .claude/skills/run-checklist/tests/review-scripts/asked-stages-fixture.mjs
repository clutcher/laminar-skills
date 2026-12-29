import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { readCallsOfTheStage, runReviewCommand } from "./answered-review-fixture.mjs";
import { scripts } from "./scratch-change.mjs";

const { readResultLine } = await import(path.join(scripts, "cli/ResultLine.mjs"));

// Runs 1 command that must end well, and gives its result.
export async function runCommand(words, repository) {
  const { exitCode, lines, errorLines } = await runReviewCommand(words, repository);
  assert.equal(exitCode, 0, errorLines.join("\n"));
  return readResultLine(lines.join("\n"));
}

// The least that the schema of a call allows.
export function createLeastValue({ type, enum: values, properties = {}, required = [], items, minItems = 0 }) {
  if (values !== undefined) return values[0];
  if (type === "array") return Array.from({ length: minItems }, () => createLeastValue(items));
  if (type === "object") return Object.fromEntries(required.map(key => [key, createLeastValue(properties[key])]));
  if (type === "boolean") return false;
  return type === "string" ? "a text" : 0;
}

// Runs the stages of a planned review to their end and gives every call that was sent. createAnswer gives null for a call that dies.
export async function askEveryStage(run, repository, createAnswer) {
  const sent = [];
  let next = await runCommand(["next", "--run", run, "--approved"], repository);
  while (!next.done) {
    const calls = readCallsOfTheStage(next);
    sent.push(...calls);
    const returnFile = path.join(run, "return.json");
    fs.writeFileSync(returnFile, JSON.stringify({ answers: calls.map(call => ({ callHash: call.callHash, answer: createAnswer(call) })) }));
    next = await runCommand(["next", "--run", run, "--return", returnFile], repository);
  }
  return sent;
}
