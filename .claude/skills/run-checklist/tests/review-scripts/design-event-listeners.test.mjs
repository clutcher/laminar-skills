import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findEventListenerDefects } = await import(path.join(scripts, "check/EventListeners.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const SHOP = "src/main/java/org/example/shop";

const createAClass = (folder, name, extra = {}) => ({ file: `${SHOP}/${folder}/${name}.java`, kindWord: "class", name, exposed: true, fields: [], methods: [], ...extra });

const createTheModel = (classes, decisions = {}) => {
  const folders = [...new Set(classes.map(theClass => path.dirname(theClass.file)))].map(folder => ({
    path: folder, kind: "created", innerAbstractions: classes.filter(theClass => path.dirname(theClass.file) === folder).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })),
  }));
  return createDesignModel({ version: 1, folders, classes, decisions: { owners: [], scriptCases: [], ...decisions } });
};

const ORDER_SHIPPED_EVENT = createAClass("shipping", "OrderShippedEvent", { kindWord: "record", fields: [{ name: "orderId", type: "String" }] });

const SHIPMENT_SERVICE = createAClass("shipping", "ShipmentService", {
  methods: [
    { visibility: "public", name: "shipOrder", parameters: [{ name: "order", type: "Order" }], returns: "void", body: "events.publishEvent(new OrderShippedEvent(order.id()));" },
    { visibility: "private", name: "publishShipped", parameters: [{ name: "event", type: "OrderShippedEvent" }], returns: "void", body: "events.publishEvent(event);" },
  ],
});

const createAListener = (folder, name, methodName) => createAClass(folder, name, { methods: [{ visibility: "public", name: methodName, parameters: [{ name: "event", type: "OrderShippedEvent" }], returns: "void" }] });

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when exactly 1 other class takes a created event, leaving out the method that publishes it", () => {
  // given
  const model = createTheModel([ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE, createAListener("mail", "ShippingMailSender", "mailShippingNotice")]);

  // when
  const defects = findEventListenerDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["event-with-one-listener true"]);
  assert.equal(defects[0].sentence, "OrderShippedEvent is a created event that only ShippingMailSender hears, in ShippingMailSender#mailShippingNotice; the book: \"So events earn their place only when their benefit outweighs that cost: many classes react, and each belongs to a different part of the system.\" (The Principles at Every Scale, Open-Closed Principle); shape 1, the event: ShipmentService publishes OrderShippedEvent and ShippingMailSender#mailShippingNotice hears it; shape 2, the direct call: ShipmentService calls ShippingMailSender#mailShippingNotice through the way out it already has; take shape 2, or keep shape 1 with a question of the model whose 2 options are these 2 shapes and answer under scriptCases with the id of that question; recommend shape 1 only where the input states a reason for the event, such as a second listener it names or a consumer on the roadmap");
});

test("should report no case when 2 classes in 2 parts of the system hear the event", () => {
  // given
  const model = createTheModel([ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE, createAListener("mail", "ShippingMailSender", "mailShippingNotice"), createAListener("loyalty", "LoyaltyPointsAwarder", "awardPoints")]);

  // when
  const defects = findEventListenerDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when no class hears the event", () => {
  // when
  const defects = findEventListenerDefects(createTheModel([ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case on a type whose name does not end in Event", () => {
  // given
  const notice = createAClass("shipping", "ShippingNotice", { kindWord: "record" });
  const sender = createAClass("mail", "ShippingMailSender", { methods: [{ visibility: "public", name: "mailNotice", parameters: [{ name: "notice", type: "ShippingNotice" }], returns: "void" }] });

  // when
  const defects = findEventListenerDefects(createTheModel([notice, sender]));

  // then
  assert.deepEqual(defects, []);
});

test("should close the recheck case only by a script case that names a question of the model", () => {
  // given
  const classes = [ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE, createAListener("mail", "ShippingMailSender", "mailShippingNotice")];
  const sentence = findEventListenerDefects(createTheModel(classes))[0].sentence;
  const question = { id: "shipped-event", fact: "listeners of a shipped order", options: [{ name: "event", shape: "OrderShippedEvent" }, { name: "direct call", shape: "ShipmentService calls ShippingMailSender" }], recommendation: "event, the input names the loyalty points as a second listener on the roadmap", autonomous: "default" };
  const answeredBy = reason => checkDesignModel(createTheModel(classes, { questions: [question], scriptCases: [{ code: "event-with-one-listener", name: "OrderShippedEvent", text: sentence, reason }] }));

  // when
  const byTheQuestion = answeredBy("the question shipped-event holds both shapes");
  const byAnotherReason = answeredBy("the input asks for an event");

  // then
  const lineOf = result => result.defects.find(defect => defect.code === "event-with-one-listener");
  assert.equal(lineOf(byTheQuestion).foundWrong, true);
  assert.equal(lineOf(byAnotherReason).foundWrong, false);
});

test("should report no case when the only class that takes the event maps it into a value or hands it on", () => {
  // given
  const mapper = createAClass("out/kafka", "OrderShippedRecordMapper", { methods: [{ visibility: "public", name: "toRecord", parameters: [{ name: "event", type: "OrderShippedEvent" }], returns: "ProducerRecord" }] });
  const notifier = createAClass("out/mail", "ShippingNotifier", { methods: [{ visibility: "public", name: "notifyAll", parameters: [{ name: "event", type: "OrderShippedEvent" }], returns: "void" }] });

  // when
  const withAMapper = findEventListenerDefects(createTheModel([ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE, mapper]));
  const withANotifier = findEventListenerDefects(createTheModel([ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE, notifier]));

  // then
  assert.deepEqual(withAMapper, []);
  assert.deepEqual(withANotifier, []);
});

test("should report the 1 listener when an outbox also appends the event", () => {
  // given
  const outbox = createAClass("out/outbox", "OrderOutbox", { methods: [{ visibility: "public", name: "appendEvent", parameters: [{ name: "event", type: "OrderShippedEvent" }], returns: "void" }] });

  // when
  const defects = findEventListenerDefects(createTheModel([ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE, outbox, createAListener("mail", "ShippingMailSender", "mailShippingNotice")]));

  // then
  assert.deepEqual(listCodes(defects), ["event-with-one-listener true"]);
});

test("should report no case on a class marked domain object whose name ends in Event", () => {
  // given
  const concert = createAClass("tickets", "ConcertEvent", { kindWord: "record", represents: "domain object", madeWhen: "an organizer plans a concert" });
  const ticketService = createAClass("tickets", "TicketService", { methods: [{ visibility: "public", name: "sellTickets", parameters: [{ name: "concert", type: "ConcertEvent" }, { name: "count", type: "int" }], returns: "void" }] });

  // when
  const defects = findEventListenerDefects(createTheModel([concert, ticketService]));

  // then
  assert.deepEqual(defects, []);
});

test("should keep the recheck case open when the script case names a question that does not name the event", () => {
  // given
  const classes = [ORDER_SHIPPED_EVENT, SHIPMENT_SERVICE, createAListener("mail", "ShippingMailSender", "mailShippingNotice")];
  const sentence = findEventListenerDefects(createTheModel(classes))[0].sentence;
  const currency = { id: "q-currency", fact: "currency of the prices", options: [{ name: "EUR", shape: "Money in EUR" }, { name: "USD", shape: "Money in USD" }], recommendation: "EUR, the shop sells in Europe", autonomous: "default" };

  // when
  const result = checkDesignModel(createTheModel(classes, { questions: [currency], scriptCases: [{ code: "event-with-one-listener", name: "OrderShippedEvent", text: sentence, reason: "the question q-currency answers it" }] }));

  // then
  assert.equal(result.defects.find(defect => defect.code === "event-with-one-listener").foundWrong, false);
});
