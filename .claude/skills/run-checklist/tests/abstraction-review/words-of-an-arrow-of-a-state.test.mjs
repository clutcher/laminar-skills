import test from "node:test";
import assert from "node:assert/strict";
import { readDocument } from "./readDocumentFixture.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

function readTheRepair(formWord, diagramLines) {
  const { abstractionsFile, enrichments } = readDocument(["# Bicycle repair", "", `\`\`\`${formWord}`, ...diagramLines, "```"]);
  const file = { ...abstractionsFile, enrichments };
  const readFieldsOfTheName = name => listAbstractionFields(file, file.abstractions.find(abstraction => abstraction.name === name).id);
  return {
    statementsOfTheState: readFieldsOfTheName("Repaired").statements.map(({ text }) => text),
    textsInTheDocument: readFieldsOfTheName("Bicycle repair").textsInside.map(({ text }) => text),
  };
}

for (const [formWord, diagramLines] of [
  ["mermaid", ["stateDiagram-v2", "Repaired : waits for its rider", "Repaired --> Sold : nobody comes for 1 year"]],
  ["plantuml", ["@startuml", "state Repaired", "Repaired : waits for its rider", "Repaired --> Sold : nobody comes for 1 year", "@enduml"]],
]) {
  test(`should not hold the words of an arrow against the state that it leaves when a ${formWord} diagram states them`, () => {
    // when
    const { statementsOfTheState } = readTheRepair(formWord, diagramLines);

    // then
    assert.deepEqual(statementsOfTheState, ["waits for its rider"]);
  });

  test(`should still show the words of an arrow among the texts of the document when a ${formWord} diagram states them`, () => {
    // when
    const { textsInTheDocument } = readTheRepair(formWord, diagramLines);

    // then
    assert.ok(textsInTheDocument.includes("Repaired | nobody comes for 1 year"));
  });
}
