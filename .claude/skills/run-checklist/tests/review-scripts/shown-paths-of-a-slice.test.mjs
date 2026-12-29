import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";
import { listLinesOfTheWholeSlice } from "./slices-of-the-judges.mjs";

const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { JudgedAbstraction } = await import(path.join(scripts, "review/judges/JudgedAbstraction.mjs"));
const { createEnrichmentsOfTheSlice } = await import(path.join(scripts, "review/prepare/abstractions/slices/SliceEnrichment.mjs"));

const OWN_FILE = "shop/src/orders/order.py";

const showTheSection = (section, line) => {
  const abstractionsFile = new AbstractionsFile({ sources: [], relations: [], decisions: [], changes: [], abstractions: [{ id: "A1", scale: "class", name: "Order", places: [{ source: OWN_FILE, fromLine: 1, toLine: 9 }] }] });
  const enrichments = new EnrichmentsFile();
  createEnrichmentsOfTheSlice({ id: "A1", path: OWN_FILE, slice: { sections: [{ section, lines: [line] }] } }, { mode: "REPOSITORY" }).forEach(enrichment => enrichments.addEnrichment(enrichment));
  const judged = new JudgedAbstraction(new TargetAbstractionIds(["A1"]), { abstractionsFile, enrichments, runFacts: { judgedOrder: [{ id: "A1" }] } });
  return listLinesOfTheWholeSlice(judged, section);
};

const SECTIONS_WITH_THE_PATH = ["references", "sameWordTypes", "existingTypeHeads", "shapeTypeHeads", "shapeCalledBodies", "shapeOwnConstantValues", "shapeConstantValues", "shapeConstantsWithNoValue", "shapeConstantsNotRead"];

for (const section of SECTIONS_WITH_THE_PATH) {
  test(`should show the path of a line of the own file when the section is ${section}`, () => {
    assert.deepEqual(showTheSection(section, `${OWN_FILE}:4: class PaidOrder:`), [`${OWN_FILE}:4: class PaidOrder:`]);
  });
}

const SECTIONS_WITH_THE_NUMBER = ["ownLines", "typeHeads", "calledBodies", "callersInFile", "callingMethods", "sameName"];

for (const section of SECTIONS_WITH_THE_NUMBER) {
  test(`should show only the number of a line of the own file when the section is ${section}`, () => {
    assert.deepEqual(showTheSection(section, "4: class PaidOrder:"), ["4: class PaidOrder:"]);
  });
}
