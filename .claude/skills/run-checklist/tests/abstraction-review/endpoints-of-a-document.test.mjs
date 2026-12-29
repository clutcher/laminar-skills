import test from "node:test";
import assert from "node:assert/strict";
import { readDocument } from "./readDocumentFixture.mjs";
import { listPairsThatArePossiblyTheSame } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/PossiblyTheSame.mjs";

const listEndpoints = ({ abstractionsFile }) => abstractionsFile.abstractions.filter(({ name }) => name.startsWith("POST "));

const DIAGRAM_AND_CONTRACT = ["# Shop", "", "```mermaid", "sequenceDiagram", "Cart->>Orders: POST /orders", "```", "", "```yaml", "/orders:", "  post:", "    summary: Places an order", "```"];

test("should join the endpoint of an arrow with the endpoint of the contract", () => {
  // when
  const documentAbstractions = readDocument(DIAGRAM_AND_CONTRACT);

  // then
  const endpoints = listEndpoints(documentAbstractions);
  assert.deepEqual(endpoints.map(({ name, visiblePart }) => [name, visiblePart.text]), [["POST /orders", "Places an order"]]);
  assert.deepEqual(documentAbstractions.failedSpans, []);
});

test("should mark an endpoint as listed by a template", () => {
  // when
  const [endpoint] = listEndpoints(readDocument(DIAGRAM_AND_CONTRACT));

  // then
  assert.equal(endpoint.body.hasTheListOfATemplate, true);
});

test("should leave the mark out and set the parts beside the body apart when the fields of a body stand in the endpoint", () => {
  // when
  const documentAbstractions = readDocument(["# Shop", "", "```http", "POST /orders?dryRun=true", "", "{ \"cheese\": \"gouda\" }", "```"]);

  // then
  const [endpoint] = listEndpoints(documentAbstractions);
  const marks = Object.fromEntries(documentAbstractions.abstractionsFile.abstractions.filter(({ enclosingAbstractionId }) => enclosingAbstractionId === endpoint.id).map(({ name, mention }) => [name, mention]));
  assert.equal(endpoint.body?.hasTheListOfATemplate, undefined);
  assert.deepEqual(marks, { dryRun: "not as a part", cheese: undefined });
});

test("should list 2 endpoints whose paths differ only by a prefix as a possible pair", () => {
  // when
  const documentAbstractions = readDocument([...DIAGRAM_AND_CONTRACT, "", "```http", "POST /v1/orders", "```"]);

  // then
  assert.equal(listEndpoints(documentAbstractions).length, 2);
  assert.deepEqual(listPairsThatArePossiblyTheSame(documentAbstractions.enrichments).map(({ reason }) => reason), ["1 path is the end of the other"]);
});

test("should put the answer of a diagram beside the relations in the abstractions file", () => {
  // when
  const { abstractionsFile } = readDocument(["# Shop", "", "```mermaid", "sequenceDiagram", "Cart->>Orders: place", "Orders-->>Cart: order placed", "```"]);

  // then
  assert.deepEqual(abstractionsFile.relations.map(({ kind, statement: { text, place } }) => [kind, text, place.fromLine]), [["calls", "place", 5], ["returns", "order placed", 6]]);
});

test("should put the text of a loop around the call in the abstractions file", () => {
  // when
  const { abstractionsFile } = readDocument(["# Shop", "", "```mermaid", "sequenceDiagram", "loop each order", "Cart->>Orders: check", "end", "```"]);

  // then
  assert.deepEqual(abstractionsFile.relations.map(({ surroundingBlocks }) => surroundingBlocks), [[{ word: "loop", text: "each order" }]]);
});

test("should keep the status in the id of each response of an endpoint", () => {
  // when
  const { abstractionsFile } = readDocument(["# Shop", "", "```yaml", "/orders:", "  post:", "    responses:", "      \"200\":", "        description: placed", "      \"404\":", "        description: no cart", "      4XX:", "        description: refused", "```"]);

  // then
  const statuses = abstractionsFile.abstractions.filter(({ name }) => ["200", "404", "4XX"].includes(name));
  assert.deepEqual(statuses.map(({ id }) => id.split("/").at(-1)), ["200", "404", "4xx"]);
});

const CONTRACT_WITH_A_REQUEST_BODY = [
  "```yaml", "/orders/{orderId}:", "  put:", "    parameters:", "      - name: dryRun", "        in: query", "    requestBody:", "      content:", "        application/json:",
  "          schema:", "            properties:", "              amount:", "                type: integer", "    responses:", "      \"200\":", "        description: placed", "      default:", "        description: refused", "```",
];

for (const [source, blockLines, expectedNames] of [
  ["an OpenAPI contract", CONTRACT_WITH_A_REQUEST_BODY, ["requestBody", "200", "default"]],
  ["an HTTP example", ["```http", "GET /orders?page=2", "X-Shop: garden", "", "HTTP/1.1 404 Not Found", "```"], ["404"]],
  ["a JSON body below its endpoint", ["`POST /orders` answers with 201:", "", "```json", "{ \"orderId\": 7 }", "```"], ["201"]],
]) {
  test(`should mark only the names of the standard when ${source} is read`, () => {
    // when
    const { abstractionsFile } = readDocument(["# Shop", "", ...blockLines]);

    // then
    const markedNames = abstractionsFile.abstractions.filter(({ naming }) => naming?.isGivenByAStandard).map(({ name }) => name);
    assert.deepEqual(markedNames.toSorted(), expectedNames.toSorted());
  });
}

test("should list a URL as not opened", () => {
  // when
  const { found } = readDocument(["# Shop", "", "The rules stand at https://shop.example/rules."]);

  // then
  assert.match(found, /a URL is not opened/);
});
