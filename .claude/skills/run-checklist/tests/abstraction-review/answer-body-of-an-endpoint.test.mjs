import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readDocument } from "./readDocumentFixture.mjs";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { listAnswerStatuses } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "AnswerStatus.mjs"));

function listFieldIds(textAboveTheBody) {
  const { abstractionsFile } = readDocument(["# Shop", "", "`GET /bills/{number}` gives a bill.", "", textAboveTheBody, "", "```json", "{ \"total\": 3 }", "```"]);
  return abstractionsFile.abstractions.filter(({ name }) => name === "total").map(({ id }) => id);
}

for (const textAboveTheBody of ["`GET /bills/{number}` answers:", "`GET /bills/{number}` returns", "It must answer within 200 ms with:", "It answers 200 when it is found and 404 when it is not:"]) {
  test(`should put the fields into the endpoint when the text above says "${textAboveTheBody}"`, () => {
    assert.deepEqual(listFieldIds(textAboveTheBody), ["design:/get-bills-number/total"]);
  });
}

for (const [textAboveTheBody, partId] of [["`GET /bills/{number}` answers 200 with:", "200"], ["`404 Not Found`:", "404"], ["Response:", "response"], ["Answer:", "answer"]]) {
  test(`should put the fields under ${partId} when the text above says "${textAboveTheBody}"`, () => {
    assert.deepEqual(listFieldIds(textAboveTheBody), [`design:/get-bills-number/${partId}/total`]);
  });
}

for (const [text, statuses] of [
  ["It returns 201 with the order.", ["201"]],
  ["The status is `409`.", ["409"]],
  ["It answers with a 404 response.", ["404"]],
  ["HTTP/1.1 503 Service Unavailable", ["503"]],
  ["The caller waits at most 500 ms.", []],
  ["It returns 300 orders at most.", []],
  ["It answers in 200 ms.", []],
  ["The bill is above 200, and the page shows 404 of them.", []],
  ["It answers 200 % faster.", []],
]) {
  test(`should read ${statuses.length === 0 ? "no status" : statuses.join(", ")} from "${text}"`, () => {
    assert.deepEqual(listAnswerStatuses(text), statuses);
  });
}
