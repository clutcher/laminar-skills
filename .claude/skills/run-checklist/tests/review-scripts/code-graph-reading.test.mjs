import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { ExtractStep } = await import(path.join(scripts, "code/extract/ExtractStep.mjs"));
const { ExtractOutput } = await import(path.join(scripts, "code/extract/ExtractOutput.mjs"));
const { ChainWalker } = await import(path.join(scripts, "code/graph/chains/ChainWalker.mjs"));
const { Scale } = await import(path.join(scripts, "code/graph/abstractions/Scale.mjs"));
const { CodeGraph } = await import(path.join(scripts, "code/graph/CodeGraph.mjs"));

test.after(() => removeScratchRepositories());

const SHOP = "shop/src/main/java/com/example/shop";

const javaFile = (packageName, imports, lines) => [`package com.example.shop.${packageName};`, "", ...imports.map(imported => `import ${imported};`), "", ...lines];

const gatewayImplementation = name => javaFile("payments", [], [
  `public class ${name} implements PaymentGateway {`,
  "",
  "    public long charge(long cents) {",
  "        return cents;",
  "    }",
  "}",
]);

const orderService = chargedLine => javaFile("orders", ["com.example.shop.payments.PaymentGateway"], [
  "public class OrderService {",
  "",
  "    private final PaymentGateway paymentGateway;",
  "",
  "    public OrderService(PaymentGateway paymentGateway) {",
  "        this.paymentGateway = paymentGateway;",
  "    }",
  "",
  "    public long placeOrder(long cents) {",
  `        ${chargedLine}`,
  "    }",
  "}",
]);

const SHOP_BASE = {
  "shop/pom.xml": ["<project><artifactId>shop</artifactId></project>"],
  [`${SHOP}/payments/PaymentGateway.java`]: javaFile("payments", [], [
    "public interface PaymentGateway {",
    "",
    "    long charge(long cents);",
    "}",
  ]),
  [`${SHOP}/payments/CardPaymentGateway.java`]: gatewayImplementation("CardPaymentGateway"),
  [`${SHOP}/payments/WalletPaymentGateway.java`]: gatewayImplementation("WalletPaymentGateway"),
  [`${SHOP}/orders/OrderService.java`]: orderService("return cents;"),
};

const SHOP_CHANGE = { [`${SHOP}/orders/OrderService.java`]: orderService("return paymentGateway.charge(cents);") };

function graphOfTheChange() {
  const { repository } = scratchChange(SHOP_BASE, SHOP_CHANGE);
  const step = new ExtractStep(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { tree, graph: new ExtractOutput(step, tree).getOrBuildCodeGraph() };
}

const placeOrderOf = graph => graph.listAbstractionsAt(Scale.METHOD).find(method => method.qualifiedName === "OrderService#placeOrder");

test("should mark the changed checkout method of the order service with its review id and its change", () => {
  // given
  const { tree, graph } = graphOfTheChange();
  const reviewed = tree.listEveryAbstraction().find(abstraction => abstraction.displayName === "OrderService#placeOrder");

  // when
  const placeOrder = placeOrderOf(graph);

  // then
  assert.equal(placeOrder.reviewId, reviewed.id);
  assert.equal(placeOrder.change.kind, "BODY_CHANGED");
  assert.equal(placeOrder.findAncestorAt(Scale.APPLICATION).name, "shop");
});

test("should relate the checkout to both payment gateways that implement the interface it calls", () => {
  // given
  const { graph } = graphOfTheChange();
  const placeOrder = placeOrderOf(graph);

  // when
  const calls = graph.findRelationsFrom(placeOrder);
  const chains = graph.walk(new ChainWalker({ from: placeOrder }));

  // then
  assert.deepEqual(calls.map(relation => [relation.to.qualifiedName, relation.evidence.kind]).sort(), [
    ["CardPaymentGateway#charge", "DECLARED"],
    ["WalletPaymentGateway#charge", "DECLARED"],
  ]);
  assert.deepEqual(chains.map(chain => [chain.start, ...chain.relations.map(relation => relation.to)].map(abstraction => abstraction.qualifiedName).join(" > ")).sort(), [
    "OrderService#placeOrder > CardPaymentGateway#charge",
    "OrderService#placeOrder > WalletPaymentGateway#charge",
  ]);
});

test("should hold each payment gateway class inside the payments folder of the shop application", () => {
  // given
  const { graph } = graphOfTheChange();

  // when
  const card = graph.listAbstractionsAt(Scale.CLASS).find(abstraction => abstraction.name === "CardPaymentGateway");

  // then
  assert.equal(card.enclosingAbstraction.qualifiedName, `${SHOP}/payments`);
  assert.equal(card.enclosingAbstraction.kind, "FOLDER");
  assert.deepEqual(graph.findRelationsFrom(card).map(relation => [relation.kind, relation.to.name]), [["IMPLEMENTS", "PaymentGateway"], ["USES_TYPE", "PaymentGateway"]]);
});

test("should hold the checkout method once although both the change and the call graph read it", () => {
  // given
  const { graph } = graphOfTheChange();

  // when
  const checkouts = graph.listAbstractionsAt(Scale.METHOD).filter(method => method.qualifiedName === "OrderService#placeOrder");

  // then
  assert.equal(checkouts.length, 1);
  assert.deepEqual([checkouts[0].place.startLine, checkouts[0].place.endLine], [13, 15]);
});

test("should keep the charge declaration of the payment gateway on its interface and out of the targets of the checkout", () => {
  // given
  const { graph } = graphOfTheChange();

  // when
  const declaredCharge = graph.listAbstractionsAt(Scale.METHOD).find(method => method.qualifiedName === "PaymentGateway#charge");
  const targets = graph.findRelationsFrom(placeOrderOf(graph)).map(relation => relation.to);

  // then
  assert.equal(declaredCharge.enclosingAbstraction.name, "PaymentGateway");
  assert.equal(targets.includes(declaredCharge), false);
});

test("should record the charge call of the checkout once, as the walked reference the call graph resolves, and keep the charge declaration heads out of the calls", () => {
  // given
  const { graph } = graphOfTheChange();
  const saved = JSON.parse(JSON.stringify(graph.toJSON()));

  // when
  const charges = graph.findWalkedReferencesNamed("charge").filter(reference => reference.kind === "CALLS");
  const readCalls = charges.filter(reference => reference.isAReadCall());
  const reread = CodeGraph.createFromJSON(saved);
  const rereadCall = reread.findWalkedReferencesNamed("charge").find(reference => reference.isAReadCall());

  // then
  assert.equal(saved.references.some(reference => reference.kind === "CALLS"), false);
  assert.deepEqual(readCalls.map(reference => [reference.place.file.split("/").pop(), reference.place.startLine, reference.receiver]), [["OrderService.java", 14, "paymentGateway"]]);
  assert.deepEqual(graph.findRelationsWithReference(readCalls[0]).map(relation => relation.to.qualifiedName).sort(), ["CardPaymentGateway#charge", "WalletPaymentGateway#charge"]);
  assert.ok(charges.length > readCalls.length);
  assert.deepEqual(reread.findRelationsWithReference(rereadCall).map(relation => [relation.to.qualifiedName, relation.evidence.kind]).sort(), [
    ["CardPaymentGateway#charge", "DECLARED"],
    ["WalletPaymentGateway#charge", "DECLARED"],
  ]);
});
