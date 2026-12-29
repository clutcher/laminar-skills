import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { Scale } = await import(path.join(scripts, "abstractions/Abstraction.mjs"));
const { isReadByTheJudge } = await import(path.join(scripts, "review/judges/messages/SectionsByJudge.mjs"));

const SECTIONS_OF_A_SHAPE_RUN = ["ownLines", "existingTypeHeads", "shapeTypeHeads"];

const listReadSections = (judgeType, checkIds, scale) => SECTIONS_OF_A_SHAPE_RUN.filter(section => isReadByTheJudge(section, { judgeType, checkIds }, { scale }));

test("should give the performance judge no type head of a shape run on a method", () => {
  assert.deepEqual(listReadSections("judge-performance-abstraction", ["P2", "P3", "P4"], Scale.METHOD), ["ownLines"]);
});

test("should give the performance judge the type heads of a shape run on a class", () => {
  assert.deepEqual(listReadSections("judge-performance-abstraction", ["P2", "P3", "P4"], Scale.CLASS), SECTIONS_OF_A_SHAPE_RUN);
});

test("should keep the type heads of a shape run for the method judge on a method", () => {
  assert.deepEqual(listReadSections("judge-simplicity-method", ["S2", "S4", "S5", "S6"], Scale.METHOD), SECTIONS_OF_A_SHAPE_RUN);
});
