import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const extract = await import(path.join(scripts, "code/index.mjs"));
const { closeTheBlocksEndedAtIndent, joinLinesAsFileText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { findIndexWhereTheParenthesesBalance, NOT_BALANCED, walkParenthesesBalances } = await import(path.join(scripts, "code/inputs/source/text/Brackets.mjs"));
const { isATopLevelVariable } = await import(path.join(scripts, "code/inputs/source/declarations/SourceHeads.mjs"));
const { findTypeHolding, isATypeHoldingTheLine } = await import(path.join(scripts, "code/inputs/source/declarations/TypeHolding.mjs"));
const { doesSomeTypeLeaveMemory } = await import(path.join(scripts, "code/extract/abstractions/method/generic/calls/InMemoryCalls.mjs"));
const { createArgumentCountField, CALL_VIEW_FACT_NAMES, collectCallGraphFacts } = await import(path.join(scripts, "code/graph/relations/Reference.mjs"));
const { collectIdentifierKeys } = await import(path.join(scripts, "review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs"));
const { formatCountedWord, formatFileHeadLine, formatListFileLine } = await import(path.join(scripts, "review/prepare/formats/ListFileText.mjs"));
const { buildDraftLinesText } = await import(path.join(scripts, "review/merge/draft/DraftLinesText.mjs"));
const { Abstraction } = await import(path.join(scripts, "code/graph/abstractions/Abstraction.mjs"));
const { Scale } = await import(path.join(scripts, "code/graph/abstractions/Scale.mjs"));

const ORDER_SERVICE_ROOTS = ["services/orders/pom.xml", "services/billing/pom.xml"];

test("should place an invoice file of billing in another application than the order service", () => {
  // given
  const orderService = "services/orders/src/OrderService.java";
  const invoice = "services/billing/src/Invoice.java";

  // when
  const elsewhere = extract.liesInAnotherApplication(orderService, invoice, ORDER_SERVICE_ROOTS);

  // then
  assert.equal(elsewhere, true);
});

test("should keep an order line beside the order service in the same application", () => {
  // given
  const orderService = "services/orders/src/OrderService.java";
  const orderLine = "services/orders/src/OrderLine.java";

  // when
  const elsewhere = extract.liesInAnotherApplication(orderService, orderLine, ORDER_SERVICE_ROOTS);

  // then
  assert.equal(elsewhere, false);
});

test("should end a signature that opens over two lines on the line its parentheses close", () => {
  // given
  const lines = ["public Invoice invoiceFor(Order order,", "    Customer customer) {", "  return billing.invoice(order);"];

  // when
  const balancedAt = findIndexWhereTheParenthesesBalance(lines);

  // then
  assert.equal(balancedAt, 1);
});

test("should not find a balance when the parentheses of an order call stay open", () => {
  // given
  const lines = ["orders.place(order,", "    customer,"];

  // when
  const balancedAt = findIndexWhereTheParenthesesBalance(lines);

  // then
  assert.equal(balancedAt, NOT_BALANCED);
});

test("should report the running parentheses balance after each line of an invoice head", () => {
  // given
  const lines = ["Invoice invoiceFor(", "  Order order", ") {"];

  // when
  const balances = [...walkParenthesesBalances(lines)].map(step => step.balance);

  // then
  assert.deepEqual(balances, [1, 1, 0]);
});

test("should close the open blocks of an order class a line at their indent ends", () => {
  // given
  const openBlocks = [{ name: "OrderService", indent: 0 }, { name: "placeOrder", indent: 2 }];

  // when
  closeTheBlocksEndedAtIndent(openBlocks, 2);

  // then
  assert.deepEqual(openBlocks.map(block => block.name), ["OrderService"]);
});

test("should write the lines of an order file as text with a newline after each line", () => {
  // given
  const lines = ["class Order {", "}"];

  // when
  const text = joinLinesAsFileText(lines);

  // then
  assert.equal(text, "class Order {\n}\n");
});

test("should read a value declared at no indent as a top level variable", () => {
  // given
  const declaration = { scale: "VARIABLE", indent: 0, name: "MAX_ORDER_LINES" };

  // when
  const topLevel = isATopLevelVariable(declaration);

  // then
  assert.equal(topLevel, true);
});

test("should not read an indented order field as a top level variable", () => {
  // given
  const declaration = { scale: "VARIABLE", indent: 2, name: "orderLines" };

  // when
  const topLevel = isATopLevelVariable(declaration);

  // then
  assert.equal(topLevel, false);
});

test("should find the order type holding a line of its body but not its own head line", () => {
  // given
  const order = { scale: "CLASS", name: "Order", line: 3, span: { from: 3, to: 20 } };
  const total = { scale: "METHOD", name: "total", line: 5, span: { from: 5, to: 8 } };

  // when
  const holdsTheBody = isATypeHoldingTheLine(order, 6);
  const typeHoldingTheHead = findTypeHolding([order, total], 3);
  const typeHoldingTheBody = findTypeHolding([order, total], 6);

  // then
  assert.equal(holdsTheBody, true);
  assert.equal(typeHoldingTheHead, null);
  assert.equal(typeHoldingTheBody, order);
});

test("should tell that a list of invoices holds an element that leaves memory", () => {
  // given
  const typeArguments = ["String", "Invoice"];

  // when
  const leaves = doesSomeTypeLeaveMemory(typeArguments, "java");

  // then
  assert.equal(leaves, true);
});

test("should tell that a list of names holds only elements that stay in memory", () => {
  // given
  const typeArguments = ["String"];

  // when
  const leaves = doesSomeTypeLeaveMemory(typeArguments, "java");

  // then
  assert.equal(leaves, false);
});

test("should name the call facts of an order call by the field names of the call view", () => {
  // given
  const reference = { argumentCount: 2, loop: { head: 4, form: "for" }, once: false, end: true, outsideNames: ["PaymentClient"] };

  // when
  const fields = { ...createArgumentCountField(reference, CALL_VIEW_FACT_NAMES), ...collectCallGraphFacts(reference, CALL_VIEW_FACT_NAMES) };

  // then
  assert.deepEqual(fields, { args: 2, loop: { head: 4, form: "for" }, end: true, on: ["PaymentClient"] });
});

test("should leave out an unknown argument count of an order call", () => {
  // given
  const reference = { argumentCount: null };

  // when
  const field = createArgumentCountField(reference);

  // then
  assert.deepEqual(field, {});
});

test("should keep only the identifiers among the keys of added order lines", () => {
  // given
  const addedLines = ["if (order.status == \"PAID\") shipOrder(order);"];

  // when
  const kinds = new Set(collectIdentifierKeys(addedLines).map(found => found.kind));

  // then
  assert.deepEqual([...kinds], ["IDENTIFIER"]);
});

test("should count one invoice line and two pages in words", () => {
  // given
  const lines = 1;
  const pages = 2;

  // when
  const words = [formatCountedWord(lines, "line", "lines"), formatCountedWord(pages, "page", "pages")];

  // then
  assert.deepEqual(words, ["1 line", "2 pages"]);
});

test("should write the head line of a list file and of the draft lines file in one form", () => {
  // given
  const draftText = "1. Method `placeOrder`\n";

  // when
  const listLine = formatListFileLine("Place list", "/run/orders.txt", 120);
  const draftLine = buildDraftLinesText({ mode: "PATCH", target: "" }, { draftText, draftLinesFile: "/run/draft-lines.md" }).split("\n")[0];

  // then
  assert.equal(listLine, "Place list: /run/orders.txt · 120 lines · 3 pages");
  assert.equal(draftLine, formatFileHeadLine("Draft lines", "/run/draft-lines.md", 6, 1));
});

test("should tell that two order classes under one application share it", () => {
  // given
  const application = new Abstraction({ id: "APPLICATION:orders", scale: Scale.APPLICATION, name: "orders" });
  const billing = new Abstraction({ id: "APPLICATION:billing", scale: Scale.APPLICATION, name: "billing" });
  const order = application.add(new Abstraction({ id: "CLASS:Order", scale: Scale.CLASS, name: "Order" }));
  const orderLine = application.add(new Abstraction({ id: "CLASS:OrderLine", scale: Scale.CLASS, name: "OrderLine" }));
  const invoice = billing.add(new Abstraction({ id: "CLASS:Invoice", scale: Scale.CLASS, name: "Invoice" }));

  // when
  const together = order.isInTheSameApplicationAs(orderLine);
  const apart = order.isInTheSameApplicationAs(invoice);

  // then
  assert.equal(together, true);
  assert.equal(apart, false);
});

test("should read an assignment of an order total by the one assigning equals sign", () => {
  // given
  const assignment = new RegExp(`total\\s*${extract.ASSIGNING_EQUALS_SIGN_PATTERN_SOURCE}`);

  // when
  const assigns = assignment.test("total = order.sum()");
  const compares = assignment.test("total == order.sum()");

  // then
  assert.equal(assigns, true);
  assert.equal(compares, false);
});

const { graphOfFiles, referencePlacesOfFiles } = await import("./scratch-change.mjs");

const ORDER_FILES = {
  "src/orders/Order.java": ["class Order {", "  int total() {", "    return 0;", "  }", "}"],
  "src/orders/OrderService.java": ["class OrderService {", "  Order place(Order order) {", "    return order;", "  }", "}"],
  "src/orders/OrderServiceTest.java": ["class OrderServiceTest {", "  void places() {", "    Order order = new Order();", "  }", "}"],
};

test("should find every abstraction an order file declares at one line", () => {
  // given
  const graph = graphOfFiles(ORDER_FILES);

  // when
  const declared = graph.findAbstractionsDeclaredAt("src/orders/Order.java", 2).map(abstraction => abstraction.name);

  // then
  assert.deepEqual(declared, ["total"]);
});

test("should keep only the production files that name the order type", () => {
  // given
  const references = referencePlacesOfFiles(ORDER_FILES);
  const testCode = { isTestPlace: place => place.path.endsWith("Test.java") };

  // when
  const paths = [...references.collectProductionPathsNaming("Order", extract.readLanguageFamily("src/orders/Order.java"), testCode)];

  // then
  assert.deepEqual(paths.sort(), ["src/orders/Order.java", "src/orders/OrderService.java"]);
});

const { appendTo, groupBy } = await import(path.join(scripts, "collections/groupedLists.mjs"));
const { getOrReadAndRemember, getOrReadGuardingReentry } = await import(path.join(scripts, "collections/memos.mjs"));

test("should group invoices by their customer in the order they come", () => {
  // given
  const invoices = [{ id: 1, customer: "acme" }, { id: 2, customer: "globex" }, { id: 3, customer: "acme" }];

  // when
  const byCustomer = groupBy(invoices, invoice => invoice.customer);

  // then
  assert.deepEqual([...byCustomer.entries()].map(([customer, customerInvoices]) => [customer, customerInvoices.map(invoice => invoice.id)]), [["acme", [1, 3]], ["globex", [2]]]);
});

test("should append an order line to the list of its order", () => {
  // given
  const linesByOrder = new Map([["order-7", ["line-1"]]]);

  // when
  appendTo(linesByOrder, "order-7", "line-2");
  appendTo(linesByOrder, "order-8", "line-1");

  // then
  assert.deepEqual(Object.fromEntries(linesByOrder), { "order-7": ["line-1", "line-2"], "order-8": ["line-1"] });
});

test("should read the price of an order once and remember it", () => {
  // given
  const memo = new Map();
  let reads = 0;
  const readPrice = () => { reads++; return 120; };

  // when
  const first = getOrReadAndRemember(memo, "order-7", readPrice);
  const second = getOrReadAndRemember(memo, "order-7", readPrice);

  // then
  assert.deepEqual([first, second, reads], [120, 120, 1]);
});

test("should answer the placeholder when the reading of an order type asks for itself again", () => {
  // given
  const memo = new Map();
  const readType = () => `Order of ${getOrReadGuardingReentry(memo, "order", "unknown", readType)}`;

  // when
  const typed = getOrReadGuardingReentry(memo, "order", "unknown", readType);

  // then
  assert.equal(typed, "Order of unknown");
  assert.equal(memo.get("order"), "Order of unknown");
});

const { readPackageScope } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));

test("should read a Java line that declares the order class as a class declaration and a call as none", () => {
  // given
  const driver = extract.findDriver("src/orders/Order.java");

  // when
  const declaresTheClass = driver.declaresAClass("public class Order {");
  const declaresACall = driver.declaresAClass("orders.place(order);");

  // then
  assert.equal(declaresTheClass, true);
  assert.equal(declaresACall, false);
});

test("should let the file level values of a Go order package be shared by its folder and not those of Java", () => {
  // given
  const go = readPackageScope("golang");
  const java = readPackageScope("java");

  // when
  const sharedInGo = go.fileLevelValuesShareTheFolder;
  const sharedInJava = java.fileLevelValuesShareTheFolder;

  // then
  assert.equal(sharedInGo, true);
  assert.equal(sharedInJava, false);
});

const { isAFolderNeverWalked } = await import(path.join(scripts, "code/inputs/repository/RepositoryFileKinds.mjs"));

test("should never walk the review worktrees folder nor the dependencies folder of an order service", () => {
  // given
  const folders = [".claude", "node_modules", "orders"];

  // when
  const neverWalked = folders.filter(isAFolderNeverWalked);

  // then
  assert.deepEqual(neverWalked, [".claude", "node_modules"]);
});

test("should list the types enclosing an order method below their heads, the nearest first", () => {
  // given
  const types = [
    { name: "Orders", path: "src/Orders.java", line: 1, to: 40 },
    { name: "Line", path: "src/Orders.java", line: 10, to: 30 },
    { name: "Total", path: "src/Orders.java", line: 12, to: 20 },
  ];

  // when
  const enclosing = extract.findTypesEnclosingTheSpanInnermostFirst(types, "src/Orders.java", { from: 12, to: 15 }).map(type => type.name);

  // then
  assert.deepEqual(enclosing, ["Line", "Orders"]);
});

test("should end the head of an order method on the line the parentheses opened on it close", () => {
  // given
  const lines = ["@Get(\"orders\") Order find(String id,", "    Customer customer) {", "  return null;"];

  // when
  const closing = extract.findClosingParenthesisAcrossLines(lines, { line: 0, column: lines[0].indexOf("(", lines[0].indexOf("find")) });

  // then
  assert.deepEqual(closing, { line: 1, column: 21 });
});

const { findCallQualifierBefore, findValueQualifierBefore } = await import(path.join(scripts, "code/inputs/source/text/QualifierText.mjs"));

test("should read the type that qualifies an order status value and nothing before an implicit member", () => {
  // given
  const qualified = "if (status == OrderStatus.PAID)";
  const implicit = "case .paid:";

  // when
  const qualifier = findValueQualifierBefore(qualified, qualified.indexOf("PAID"));
  const none = findValueQualifierBefore(implicit, implicit.indexOf("paid"));

  // then
  assert.equal(qualifier, "OrderStatus");
  assert.equal(none, "");
});

test("should read an expression as the qualifier of a call on the result of another call", () => {
  // given
  const code = "orders.find(id).items.size()";

  // when
  const qualifier = findCallQualifierBefore(code, code.indexOf("items"), /(\.)\s*$/);

  // then
  assert.equal(qualifier, ")");
});

const { readParameterNames, readParameterName } = await import(path.join(scripts, "code/extract/abstractions/method/generic/signatures/ParameterLists.mjs"));

test("should read the name of an order parameter with or without a default value", () => {
  // given
  const parameterTexts = ["Order order", "quantity = 1", "boolean express"];

  // when
  const names = parameterTexts.map(readParameterName);
  const fromAHead = readParameterNames("def ship(order, quantity = 1)");

  // then
  assert.deepEqual(names, ["order", "quantity", "express"]);
  assert.deepEqual(fromAHead, ["order", "quantity"]);
});

test("should end the head of an order class at its brace and not at its type arguments", () => {
  // given
  const lines = ["public class OrderService<T>", "    extends Service<T> {", "  private final Orders orders;"];

  // when
  const ends = lines.map(extract.endsADeclarationHead);

  // then
  assert.deepEqual(ends, [false, true, true]);
});
