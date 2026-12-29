import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAPatch, planTheReviewOfTheDocuments } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { ChangeKind } = await import(path.join(scripts, "abstractions/AbstractionChange.mjs"));
const { CHANGE_MODES, PublicChangeKinds } = await import(path.join(scripts, "code/index.mjs"));
const { ChangeKindsOfTheReport } = await import(path.join(scripts, "review/render/reports/ChangeKindsOfTheReport.mjs"));

test.after(removeScratchRepositories);

const CLASS_JUDGE = "judge-simplicity-class";

const TEXT_BY_DOCUMENT_MAP = new Map([
  ["orders.md", "# Orders\n\n## Items in stock\n\nThe shelf holds the stock and the price of each item.\n"],
  ["returns.md", "# Returns\n\n## Rollout\n\nReturns start 1 month later.\n"],
]);

function planTheReviewOfAFolderOfDocuments() {
  const documents = createTemporaryFolder("documents-of-a-shop-");
  for (const [name, text] of TEXT_BY_DOCUMENT_MAP) fs.writeFileSync(path.join(documents, name), text);
  return planTheReviewOfTheDocuments({ documents });
}

const createFinding = ({ id }, file, line) => ({ judgeCallId: id, check: "S5", confidence: "high", summary: "A detail stands among the steps.", evidence: [{ file, lines: [line] }] });

test("should call a folder of documents created in the file of each judge of a module, as every section of it", () => {
  // when
  const planned = planTheReviewOfAFolderOfDocuments();

  // then
  const changeLines = planned.judgeCalls.filter(({ judgeType }) => judgeType.startsWith("judge-simplicity-module")).map(({ text }) => /^Change: (\w+)/m.exec(text)[1]);
  assert.deepEqual(changeLines, ["CREATED", "CREATED"]);
});

test("should call the place of a finding in a document created in the SARIF report", async () => {
  // given
  const planned = planTheReviewOfAFolderOfDocuments();

  // when
  const { sarifResults } = await answerTheReview(planned, { findings: [createFinding(planned.findJudgeCall(CLASS_JUDGE, "Items in stock"), "orders.md", 5)] });

  // then
  assert.deepEqual(sarifResults.map(({ properties }) => properties.changeKind), ["created"]);
});

const PLACEMENT = "orders/src/main/java/com/example/orders/OrderPlacement.java";

const BOOKING = "orders/src/main/java/com/example/orders/OrderBooking.java";

const createOrders = (className, bodyOfTheFind) => [
  "package com.example.orders;", "", `public class ${className} {`, "    private final OrderRepository repository;", "", `    public ${className}(OrderRepository repository) {`, "        this.repository = repository;", "    }", "",
  "    public void cancelOrder(String id) {", "        Order order = repository.findById(id);", "        order.cancel();", "        repository.save(order);", "    }", "",
  "    public void payOrder(String id, int cents) {", "        Order order = repository.findById(id);", "        order.pay(cents);", "        repository.save(order);", "    }", "",
  "    public Order findOrder(String id) {", "        Order order = repository.findById(id);", ...bodyOfTheFind, "    }", "}",
];

test("should name a renamed class of a test plan by the word that the plan has for it", () => {
  // given
  const { diff } = scratchChange(
    { [PLACEMENT]: createOrders("OrderPlacement", ["        return order == null ? null : order;"]) },
    { [PLACEMENT]: null, [BOOKING]: createOrders("OrderBooking", ["        if (order == null) { return null; }", "        return order;"]) },
  );

  // when
  const planned = planTheReviewOfAPatch(diff);

  // then
  const [{ text }] = planned.listJudgeCalls("judge-correctness-test-plan");
  assert.match(text, /class `OrderBooking` · RENAMED$/m);
});

const LENDING = "src/main/kotlin/org/library/lending";

test("should call a changed class of a shape modified, also where its finding names a line of a file that the shape leaves as it is", () => {
  // given
  const shapeWithAChangedLoan = { findChange: id => (id === "A2" ? { abstractionId: "A2", kind: ChangeKind.BOUNDARY_MODIFIED } : undefined) };
  const changeKinds = new ChangeKindsOfTheReport(new PublicChangeKinds({ files: [{ path: `${LENDING}/Loan.kt`, kind: "modified", declarations: [] }] }), shapeWithAChangedLoan, CHANGE_MODES.SHAPE);

  // when
  const kind = changeKinds.readKindOfTheFinding({ recordId: "A2", scale: "class", file: `${LENDING}/LoanStore.kt`, line: 4 });

  // then
  assert.equal(kind, "modified");
});
