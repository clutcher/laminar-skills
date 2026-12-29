import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ABSTRACTIONS_SCRIPTS_FOLDER, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { createAbstractionsFileFromJson } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/AbstractionsFileReading.mjs"));
const { readEnrichmentsBeside } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/declarations/SourceEnrichments.mjs"));

const MODEL_FILE = path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../../abstraction-model.md");

const listExamples = () => [...fs.readFileSync(MODEL_FILE, "utf8").matchAll(/```json\n([\s\S]*?)```/g)].map(([, example]) => example);

function checkTheEnrichmentsExample(example) {
  const folder = createTemporaryFolder("model-example-");
  const abstractionsPath = path.join(folder, "abstractions.json");
  fs.writeFileSync(abstractionsPath, "{}");
  fs.writeFileSync(path.join(folder, "enrichments.json"), example);
  readEnrichmentsBeside(abstractionsPath);
}

const checkTheExample = example => (Object.hasOwn(JSON.parse(example), "enrichments") ? checkTheEnrichmentsExample(example) : createAbstractionsFileFromJson(JSON.parse(example)));

test("should hold an example of each of the 2 files", () => {
  // when
  const examples = listExamples();

  // then
  assert.equal(examples.length, 2);
});

listExamples().forEach((example, index) => {
  test(`should pass the form check when example ${index + 1} of the model is read`, () => {
    // when
    const check = () => checkTheExample(example);

    // then
    assert.doesNotThrow(check);
  });
});
