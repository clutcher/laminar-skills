import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const graphModule = file => import(path.join(scripts, "code/graph", file));

const { Scale } = await graphModule("abstractions/Scale.mjs");
const { Place } = await graphModule("abstractions/Place.mjs");
const { Signature } = await graphModule("abstractions/Signature.mjs");
const { Abstraction, formatAbstractionId } = await graphModule("abstractions/Abstraction.mjs");
const { Evidence, EVIDENCE_KINDS } = await graphModule("Evidence.mjs");
const { Relation, RELATION_KINDS } = await graphModule("relations/Relation.mjs");
const { Reference } = await graphModule("relations/Reference.mjs");
const { Role, ROLE_KINDS } = await graphModule("abstractions/Role.mjs");
const { AbstractionChange, ABSTRACTION_CHANGE_KINDS } = await import(path.join(scripts, "code/inputs/change/AbstractionChange.mjs"));
const { Chain, ChainBreak, CHAIN_END_REASONS, WALK_DIRECTIONS } = await graphModule("chains/Chain.mjs");
const { ChainWalker } = await graphModule("chains/ChainWalker.mjs");
const { CodeGraph } = await graphModule("CodeGraph.mjs");

const SHOP = "shop/src/main/java/com/example/shop";

class ShopGraph {
  constructor() {
    this.graph = new CodeGraph();
    this.referenceCount = 0;
  }

  application(name) {
    return this.graph.add(new Abstraction({ id: formatAbstractionId(Scale.APPLICATION, null, name), scale: Scale.APPLICATION, name }));
  }

  module(application, folder) {
    return this.graph.add(new Abstraction({ id: formatAbstractionId(Scale.MODULE, null, folder), scale: Scale.MODULE, name: folder, onParentBoundary: false }), application);
  }

  type(module, name, { exposed = true, signature } = {}) {
    const file = `${module.name}/${name}.java`;
    return this.graph.add(new Abstraction({ id: formatAbstractionId(Scale.CLASS, file, name), scale: Scale.CLASS, name, place: new Place({ file, startLine: 1, endLine: 80 }), signature, onParentBoundary: exposed }), module);
  }

  method(type, name, { exposed = true, signature } = {}) {
    const qualifiedName = `${type.name}#${name}`;
    return this.graph.add(new Abstraction({ id: formatAbstractionId(Scale.METHOD, type.place.file, qualifiedName), scale: Scale.METHOD, name, qualifiedName, signature, onParentBoundary: exposed }), type);
  }

  calls(from, targets, evidenceKind = EVIDENCE_KINDS.RESOLVED, argumentCount = null) {
    const reference = this.graph.recordReference(new Reference({ id: `R${++this.referenceCount}`, kind: RELATION_KINDS.CALLS, from, name: targets[0].name, foundBy: "CallGraphBuilder", argumentCount }));
    return targets.map(to => this.graph.relate(new Relation({ kind: RELATION_KINDS.CALLS, from, to, evidence: new Evidence({ kind: evidenceKind, foundBy: "CallGraphBuilder" }), reference })));
  }

  callsOutside(from, name) {
    const reference = this.graph.recordReference(new Reference({ id: `R${++this.referenceCount}`, kind: RELATION_KINDS.CALLS, from, name, receiver: "jdbcTemplate", foundBy: "CallGraphBuilder", resolution: "type outside the repository" }));
    return this.graph.leaveUnresolved(reference);
  }
}

const roleOf = (kind, of) => new Role({ kind, of, evidence: new Evidence({ kind: EVIDENCE_KINDS.DECLARED, foundBy: "JvmSpringClassRoleFinder" }) });

const namesOf = abstractions => abstractions.map(abstraction => abstraction.qualifiedName);

const placeOrderReturning = (...parameters) => new Signature({ returnType: "OrderConfirmation", parameters: parameters.map(([name, type]) => ({ name, type })) });

function orderServiceWith(methods) {
  const shop = new ShopGraph();
  const application = shop.application("shop");
  const orders = shop.module(application, `${SHOP}/orders`);
  const service = shop.type(orders, "OrderService");
  for (const { name, exposed, signature } of methods) shop.method(service, name, { exposed, signature });
  return service;
}

test("should keep the boundary of the order service equal when only a private helper is added", () => {
  // given
  const before = orderServiceWith([{ name: "placeOrder", signature: placeOrderReturning(["order", "Order"]) }]);
  const after = orderServiceWith([
    { name: "placeOrder", signature: placeOrderReturning(["order", "Order"]) },
    { name: "reserveStock", exposed: false },
  ]);

  // when
  const change = AbstractionChange.createBetween(before.boundary, after.boundary);

  // then
  assert.ok(before.boundary.equals(after.boundary));
  assert.equal(change.kind, ABSTRACTION_CHANGE_KINDS.BODY_CHANGED);
});

test("should move the boundary of the order service when its public operation gains a parameter", () => {
  // given
  const before = orderServiceWith([{ name: "placeOrder", signature: placeOrderReturning(["order", "Order"]) }]);
  const after = orderServiceWith([{ name: "placeOrder", signature: placeOrderReturning(["order", "Order"], ["coupon", "Coupon"]) }]);

  // when
  const change = AbstractionChange.createBetween(before.boundary, after.boundary);

  // then
  assert.equal(before.boundary.equals(after.boundary), false);
  assert.equal(change.kind, ABSTRACTION_CHANGE_KINDS.BOUNDARY_MOVED);
});

test("should move the boundary of the order service when a second public operation joins it", () => {
  // given
  const before = orderServiceWith([{ name: "placeOrder" }]);
  const after = orderServiceWith([{ name: "placeOrder" }, { name: "cancelOrder" }]);

  // when
  const change = AbstractionChange.createBetween(before.boundary, after.boundary);

  // then
  assert.equal(change.kind, ABSTRACTION_CHANGE_KINDS.BOUNDARY_MOVED);
});

test("should count an order service with no boundary before as added", () => {
  // given
  const after = orderServiceWith([{ name: "placeOrder" }]);

  // when
  const change = AbstractionChange.createBetween(null, after.boundary);

  // then
  assert.equal(change.kind, ABSTRACTION_CHANGE_KINDS.ADDED);
});

test("should hide the private helpers of the order service and show only its public operations", () => {
  // given
  const service = orderServiceWith([{ name: "placeOrder" }, { name: "reserveStock", exposed: false }, { name: "chargeCustomer", exposed: false }]);

  // when
  const hidden = service.hidden;
  const exposed = service.boundary.exposed;

  // then
  assert.deepEqual(namesOf(hidden), ["OrderService#reserveStock", "OrderService#chargeCustomer"]);
  assert.deepEqual(exposed.map(boundary => boundary.name), ["placeOrder"]);
});

test("should list only the direct children a module hides, never the methods inside its classes", () => {
  // given
  const shop = new ShopGraph();
  const orders = shop.module(shop.application("shop"), `${SHOP}/orders`);
  const service = shop.type(orders, "OrderService");
  const pricing = shop.type(orders, "OrderPricing", { exposed: false });
  shop.method(pricing, "priceOrder", { exposed: false });
  shop.method(service, "placeOrder");

  // when
  const hidden = orders.hidden;

  // then
  assert.deepEqual(namesOf(hidden), ["OrderPricing"]);
});

test("should expose a public method of a public class up to its module and no further", () => {
  // given
  const shop = new ShopGraph();
  const orders = shop.module(shop.application("shop"), `${SHOP}/orders`);
  const service = shop.type(orders, "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const reserveStock = shop.method(service, "reserveStock", { exposed: false });

  // when
  const placeOrderReach = placeOrder.exposedUpTo;
  const reserveStockReach = reserveStock.exposedUpTo;

  // then
  assert.equal(placeOrderReach, orders);
  assert.equal(reserveStockReach, reserveStock);
});

test("should expose an endpoint of an order controller up to the application", () => {
  // given
  const shop = new ShopGraph();
  const application = shop.application("shop");
  const web = shop.module(application, `${SHOP}/orders/web`);
  const controller = shop.type(web, "OrderController");
  controller.addRole(roleOf(ROLE_KINDS.ENTRY_BOUNDARY, controller));
  const submitOrder = shop.method(controller, "submitOrder");

  // when
  const reach = submitOrder.exposedUpTo;

  // then
  assert.equal(reach, application);
  assert.deepEqual(application.boundary.entryBoundaries.map(role => role.of.name), ["OrderController"]);
});

test("should refuse a chain whose second relation does not start where the first one ended", () => {
  // given
  const shop = new ShopGraph();
  const service = shop.type(shop.module(shop.application("shop"), `${SHOP}/orders`), "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const priceOrder = shop.method(service, "priceOrder");
  const reserveStock = shop.method(service, "reserveStock");
  const [toPrice] = shop.calls(placeOrder, [priceOrder]);
  const [toStock] = shop.calls(placeOrder, [reserveStock]);

  // when
  const building = () => new Chain({ start: placeOrder, relations: [toPrice, toStock] });

  // then
  assert.throws(building, ChainBreak);
});

test("should derive the abstractions of a chain from its relations alone", () => {
  // given
  const shop = new ShopGraph();
  const service = shop.type(shop.module(shop.application("shop"), `${SHOP}/orders`), "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const priceOrder = shop.method(service, "priceOrder");
  const applyDiscount = shop.method(service, "applyDiscount");
  const [toPrice] = shop.calls(placeOrder, [priceOrder]);
  const [toDiscount] = shop.calls(priceOrder, [applyDiscount]);

  // when
  const chain = new Chain({ start: placeOrder, relations: [toPrice, toDiscount] });

  // then
  assert.deepEqual(namesOf(chain.listAbstractions()), ["OrderService#placeOrder", "OrderService#priceOrder", "OrderService#applyDiscount"]);
});

function checkoutGraph() {
  const shop = new ShopGraph();
  const application = shop.application("shop");
  const orders = shop.module(application, `${SHOP}/orders`);
  const payments = shop.module(application, `${SHOP}/payments`);
  const persistence = shop.module(application, `${SHOP}/orders/persistence`);
  const service = shop.type(orders, "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const chargeOrder = shop.method(service, "chargeOrder", { exposed: false });
  const gateway = shop.type(payments, "PaymentGateway");
  const card = shop.type(payments, "CardPaymentGateway");
  const wallet = shop.type(payments, "WalletPaymentGateway");
  const chargeByCard = shop.method(card, "charge");
  const chargeByWallet = shop.method(wallet, "charge");
  const repository = shop.type(persistence, "OrderRepository");
  const save = shop.method(repository, "save");
  save.addRole(roleOf(ROLE_KINDS.EXIT_BOUNDARY, save));
  shop.calls(placeOrder, [chargeOrder]);
  shop.calls(chargeOrder, [chargeByCard, chargeByWallet], EVIDENCE_KINDS.DECLARED);
  shop.calls(placeOrder, [save]);
  return { shop, application, placeOrder, chargeOrder, gateway, chargeByCard, chargeByWallet, save };
}

const endsOf = chains => chains.map(chain => [namesOf(chain.listAbstractions()).join(" > "), chain.end ? chain.end.reason : "LEAF"]);

test("should follow an interface call of the checkout on to every payment gateway that implements it", () => {
  // given
  const { shop, placeOrder } = checkoutGraph();

  // when
  const chains = shop.graph.walk(new ChainWalker({ from: placeOrder, stopAt: [ROLE_KINDS.EXIT_BOUNDARY] }));

  // then
  assert.deepEqual(endsOf(chains), [
    ["OrderService#placeOrder > OrderService#chargeOrder > CardPaymentGateway#charge", "LEAF"],
    ["OrderService#placeOrder > OrderService#chargeOrder > WalletPaymentGateway#charge", "LEAF"],
    ["OrderService#placeOrder > OrderRepository#save", CHAIN_END_REASONS.EXIT_BOUNDARY],
  ]);
});

test("should end a chain as ambiguous when a call only matches two notifiers by name", () => {
  // given
  const shop = new ShopGraph();
  const notifications = shop.module(shop.application("shop"), `${SHOP}/notifications`);
  const service = shop.type(shop.module(shop.graph.findAbstractionAt("APPLICATION:shop"), `${SHOP}/orders`), "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const byEmail = shop.method(shop.type(notifications, "EmailNotifier"), "notify");
  const bySms = shop.method(shop.type(notifications, "SmsNotifier"), "notify");
  shop.calls(placeOrder, [byEmail, bySms], EVIDENCE_KINDS.NAME_MATCHED);

  // when
  const [chain] = shop.graph.walk(new ChainWalker({ from: placeOrder }));

  // then
  assert.equal(chain.end.reason, CHAIN_END_REASONS.AMBIGUOUS);
  assert.deepEqual(namesOf(chain.end.possibleTargets), ["EmailNotifier#notify", "SmsNotifier#notify"]);
  assert.deepEqual(namesOf(chain.listAbstractions()), ["OrderService#placeOrder"]);
});

function notifyingGraph() {
  const shop = new ShopGraph();
  const notifications = shop.module(shop.application("shop"), `${SHOP}/notifications`);
  const service = shop.type(shop.module(shop.graph.findAbstractionAt("APPLICATION:shop"), `${SHOP}/orders`), "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const byEmail = shop.method(shop.type(notifications, "EmailNotifier"), "notify");
  const bySms = shop.method(shop.type(notifications, "SmsNotifier"), "notify");
  const byPush = shop.method(shop.type(notifications, "PushNotifier"), "notify");
  shop.calls(placeOrder, [byEmail, bySms, byPush], EVIDENCE_KINDS.NAME_MATCHED);
  return { shop, placeOrder };
}

test("should follow every notifier a call matches by name when the walk allows that many name-matched targets", () => {
  // given
  const { shop, placeOrder } = notifyingGraph();

  // when
  const chains = shop.graph.walk(new ChainWalker({ from: placeOrder, nameMatchedTargets: 4 }));

  // then
  assert.deepEqual(endsOf(chains), [
    ["OrderService#placeOrder > EmailNotifier#notify", "LEAF"],
    ["OrderService#placeOrder > SmsNotifier#notify", "LEAF"],
    ["OrderService#placeOrder > PushNotifier#notify", "LEAF"],
  ]);
});

test("should end a chain as ambiguous when a call matches more notifiers by name than the walk allows", () => {
  // given
  const { shop, placeOrder } = notifyingGraph();

  // when
  const [chain] = shop.graph.walk(new ChainWalker({ from: placeOrder, nameMatchedTargets: 2 }));

  // then
  assert.equal(chain.end.reason, CHAIN_END_REASONS.AMBIGUOUS);
  assert.deepEqual(namesOf(chain.end.possibleTargets), ["EmailNotifier#notify", "SmsNotifier#notify", "PushNotifier#notify"]);
});

test("should end a chain as unresolved where the order is saved through a type outside the repository", () => {
  // given
  const shop = new ShopGraph();
  const repository = shop.type(shop.module(shop.application("shop"), `${SHOP}/orders/persistence`), "JdbcOrderRepository");
  const save = shop.method(repository, "save");
  shop.callsOutside(save, "update");

  // when
  const [chain] = shop.graph.walk(new ChainWalker({ from: save }));

  // then
  assert.equal(chain.end.reason, CHAIN_END_REASONS.UNRESOLVED);
  assert.equal(chain.end.reference.name, "update");
  assert.equal(chain.end.reference.resolution, "type outside the repository");
});

test("should end a chain as a cycle where a payment retry calls back into the order service", () => {
  // given
  const shop = new ShopGraph();
  const application = shop.application("shop");
  const service = shop.type(shop.module(application, `${SHOP}/orders`), "OrderService");
  const payments = shop.type(shop.module(application, `${SHOP}/payments`), "PaymentService");
  const retryPayment = shop.method(service, "retryPayment");
  const charge = shop.method(payments, "charge");
  shop.calls(retryPayment, [charge]);
  shop.calls(charge, [retryPayment]);

  // when
  const [chain] = shop.graph.walk(new ChainWalker({ from: retryPayment }));

  // then
  assert.equal(chain.end.reason, CHAIN_END_REASONS.CYCLE);
  assert.equal(chain.end.at, retryPayment);
  assert.deepEqual(namesOf(chain.listAbstractions()), ["OrderService#retryPayment", "PaymentService#charge", "OrderService#retryPayment"]);
});

test("should end a long pricing chain at the depth limit", () => {
  // given
  const shop = new ShopGraph();
  const service = shop.type(shop.module(shop.application("shop"), `${SHOP}/orders`), "OrderService");
  const steps = ["placeOrder", "priceOrder", "applyDiscount", "roundTotal"].map(name => shop.method(service, name));
  steps.slice(1).forEach((step, index) => shop.calls(steps[index], [step]));

  // when
  const [chain] = shop.graph.walk(new ChainWalker({ from: steps[0], maxDepth: 2 }));

  // then
  assert.equal(chain.end.reason, CHAIN_END_REASONS.DEPTH_LIMIT);
  assert.equal(chain.end.at, steps[2]);
});

test("should stop at the billing application unless the walk may cross applications", () => {
  // given
  const shop = new ShopGraph();
  const service = shop.type(shop.module(shop.application("shop"), `${SHOP}/orders`), "OrderService");
  const invoices = shop.type(shop.module(shop.application("billing"), "billing/src/main/java/com/example/billing"), "InvoiceService");
  const placeOrder = shop.method(service, "placeOrder");
  const issueInvoice = shop.method(invoices, "issueInvoice");
  const recordRevenue = shop.method(invoices, "recordRevenue");
  shop.calls(placeOrder, [issueInvoice]);
  shop.calls(issueInvoice, [recordRevenue]);

  // when
  const inside = shop.graph.walk(new ChainWalker({ from: placeOrder }));
  const across = shop.graph.walk(new ChainWalker({ from: placeOrder, crossApplications: true }));

  // then
  assert.deepEqual(endsOf(inside), [["OrderService#placeOrder > InvoiceService#issueInvoice", CHAIN_END_REASONS.LEAVES_APPLICATION]]);
  assert.deepEqual(endsOf(across), [["OrderService#placeOrder > InvoiceService#issueInvoice > InvoiceService#recordRevenue", "LEAF"]]);
});

test("should walk up from the order repository to the controller endpoint that reaches it", () => {
  // given
  const shop = new ShopGraph();
  const application = shop.application("shop");
  const controller = shop.type(shop.module(application, `${SHOP}/orders/web`), "OrderController");
  controller.addRole(roleOf(ROLE_KINDS.ENTRY_BOUNDARY, controller));
  const submitOrder = shop.method(controller, "submitOrder");
  submitOrder.addRole(roleOf(ROLE_KINDS.ENTRY_BOUNDARY, submitOrder));
  const placeOrder = shop.method(shop.type(shop.module(application, `${SHOP}/orders`), "OrderService"), "placeOrder");
  const save = shop.method(shop.type(shop.module(application, `${SHOP}/orders/persistence`), "OrderRepository"), "save");
  shop.calls(submitOrder, [placeOrder]);
  shop.calls(placeOrder, [save]);

  // when
  const [chain] = shop.graph.walk(new ChainWalker({ from: save, direction: WALK_DIRECTIONS.UP, stopAt: [ROLE_KINDS.ENTRY_BOUNDARY] }));

  // then
  assert.equal(chain.end.reason, CHAIN_END_REASONS.ENTRY_BOUNDARY);
  assert.deepEqual(namesOf(chain.listAbstractions()), ["OrderRepository#save", "OrderService#placeOrder", "OrderController#submitOrder"]);
});

test("should lift the calls between order and payment methods to one relation between their classes", () => {
  // given
  const shop = new ShopGraph();
  const application = shop.application("shop");
  const service = shop.type(shop.module(application, `${SHOP}/orders`), "OrderService");
  const payments = shop.type(shop.module(application, `${SHOP}/payments`), "PaymentService");
  const placeOrder = shop.method(service, "placeOrder");
  const refundOrder = shop.method(service, "refundOrder");
  const priceOrder = shop.method(service, "priceOrder");
  shop.calls(placeOrder, [shop.method(payments, "charge")]);
  shop.calls(refundOrder, [shop.method(payments, "refund")]);
  shop.calls(placeOrder, [priceOrder]);

  // when
  const classCalls = shop.graph.listLifted(Scale.CLASS);
  const moduleCalls = shop.graph.listLifted(Scale.MODULE);

  // then
  assert.equal(classCalls.length, 1);
  assert.equal(classCalls[0].from, service);
  assert.equal(classCalls[0].to, payments);
  assert.equal(classCalls[0].evidence.kind, EVIDENCE_KINDS.LIFTED);
  assert.deepEqual(classCalls[0].liftedFrom.map(relation => relation.to.name), ["charge", "refund"]);
  assert.deepEqual(moduleCalls.map(relation => [relation.from.name, relation.to.name]), [[`${SHOP}/orders`, `${SHOP}/payments`]]);
});

test("should write the order graph as data whose relations name abstractions the graph holds", () => {
  // given
  const { shop } = checkoutGraph();

  // when
  const written = JSON.parse(JSON.stringify(shop.graph.toJSON()));

  // then
  const ids = new Set(written.abstractions.map(abstraction => abstraction.id));
  assert.equal(ids.size, written.abstractions.length);
  assert.ok(written.relations.every(relation => ids.has(relation.from) && ids.has(relation.to)));
  assert.ok(written.abstractions.every(abstraction => !abstraction.parent || ids.has(abstraction.parent)));
});

test("should rank the scales from a variable up to the system", () => {
  // given
  const ordered = Scale.ALL;

  // when
  const eachAboveTheOneBefore = ordered.slice(1).every((scale, index) => scale.isAbove(ordered[index]));

  // then
  assert.ok(eachAboveTheOneBefore);
  assert.ok(Scale.METHOD.isBelow(Scale.CLASS));
  assert.equal(Scale.findNamed("MODULE"), Scale.MODULE);
});

const reachedOf = (walker, graph) => {
  const reached = [];
  for (const step of walker.walkBreadthFirst(graph)) {
    if (step.ambiguous) reached.push(`ambiguous after ${namesOf([step.at])[0]}: ${namesOf(step.possibleTargets).join(", ")}`);
    else if (step.relation && step.first) reached.push(`${namesOf(step.relations.map(relation => relation.to)).join(" > ")}`);
  }
  return reached;
};

test("should reach each pricing step once, breadth first, by its shortest chain, and stop at a call it may not follow by name", () => {
  // given
  const { shop, placeOrder } = notifyingGraph();
  const service = placeOrder.parent;
  const priceOrder = shop.method(service, "priceOrder");
  const roundTotal = shop.method(service, "roundTotal");
  shop.calls(placeOrder, [priceOrder]);
  shop.calls(priceOrder, [roundTotal]);
  shop.calls(placeOrder, [roundTotal]);
  const walker = new ChainWalker({ from: placeOrder, nameMatchedTargets: 2 });

  // when
  const reached = reachedOf(walker, shop.graph);

  // then
  assert.deepEqual(reached, [
    "ambiguous after OrderService#placeOrder: EmailNotifier#notify, SmsNotifier#notify, PushNotifier#notify",
    "OrderService#priceOrder",
    "OrderService#roundTotal",
  ]);
});

test("should follow only the overload of 1 type that takes as many arguments as the call passes, and every overload where none takes them", () => {
  // given
  const shop = new ShopGraph();
  const service = shop.type(shop.module(shop.application("shop"), `${SHOP}/orders`), "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const reorder = shop.method(service, "reorder");
  const prices = shop.type(shop.module(shop.graph.findAbstractionAt("APPLICATION:shop"), `${SHOP}/pricing`), "PriceList");
  const ofOrder = shop.method(prices, "priceOf").applyMeasures({ parameterCount: { least: 1, most: 1 } });
  const ofOrderLine = shop.graph.add(new Abstraction({ id: `${ofOrder.id}~2`, scale: Scale.METHOD, name: "priceOf", qualifiedName: "PriceList#priceOf", measures: { parameterCount: { least: 2, most: 2 } } }), prices);
  shop.calls(placeOrder, [ofOrder, ofOrderLine], EVIDENCE_KINDS.NAME_MATCHED, 2);
  shop.calls(reorder, [ofOrder, ofOrderLine], EVIDENCE_KINDS.NAME_MATCHED, 3);

  // when
  const fromThePlacedOrder = shop.graph.walk(new ChainWalker({ from: placeOrder }));
  const fromTheReorder = shop.graph.walk(new ChainWalker({ from: reorder }));

  // then
  assert.deepEqual(fromThePlacedOrder.map(chain => chain.relations.map(relation => relation.to.id)), [[ofOrderLine.id]]);
  assert.deepEqual(fromTheReorder.map(chain => chain.relations.map(relation => relation.to.id)), [[ofOrder.id], [ofOrderLine.id]]);
});

test("should follow the overloads of 1 type as 1 candidate and end as ambiguous where the name matches methods of 2 types", () => {
  // given
  const shop = new ShopGraph();
  const service = shop.type(shop.module(shop.application("shop"), `${SHOP}/orders`), "OrderService");
  const placeOrder = shop.method(service, "placeOrder");
  const prices = shop.type(shop.module(shop.graph.findAbstractionAt("APPLICATION:shop"), `${SHOP}/pricing`), "PriceList");
  const ofOrder = shop.method(prices, "priceOf");
  const ofLine = shop.graph.add(new Abstraction({ id: `${ofOrder.id}~2`, scale: Scale.METHOD, name: "priceOf", qualifiedName: "PriceList#priceOf" }), prices);
  const discounts = shop.type(shop.module(shop.graph.findAbstractionAt("APPLICATION:shop"), `${SHOP}/discounts`), "DiscountTable");
  shop.calls(placeOrder, [ofOrder, ofLine], EVIDENCE_KINDS.NAME_MATCHED);
  shop.calls(placeOrder, [shop.method(discounts, "rateOf"), shop.method(prices, "rateOf")], EVIDENCE_KINDS.NAME_MATCHED);

  // when
  const chains = shop.graph.walk(new ChainWalker({ from: placeOrder }));

  // then
  assert.deepEqual(endsOf(chains), [
    ["OrderService#placeOrder > PriceList#priceOf", "LEAF"],
    ["OrderService#placeOrder > PriceList#priceOf", "LEAF"],
    ["OrderService#placeOrder", CHAIN_END_REASONS.AMBIGUOUS],
  ]);
});
