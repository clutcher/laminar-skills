import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findPassedOnCallDefects } = await import(path.join(scripts, "check/PassedOnCalls.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const SHOP = "src/main/java/org/example/shop";

const createAClass = (folder, name, extra = {}) => ({ file: `${SHOP}/${folder}/${name}.java`, kindWord: "class", name, exposed: true, fields: [], methods: [], ...extra });

const createTheModel = (classes, scriptCases = []) => {
  const folders = [...new Set(classes.map(theClass => path.dirname(theClass.file)))].map(folder => ({
    path: folder, kind: "created", innerAbstractions: classes.filter(theClass => path.dirname(theClass.file) === folder).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })),
  }));
  return createDesignModel({ version: 1, folders, classes, decisions: { owners: [], scriptCases } });
};

const JSON_WRITER_FIELD = { name: "jsonWriter", type: "JsonWriter" };

const CONSTRUCTOR = { name: "OrderJsonWriter", parameters: [{ name: "jsonWriter", type: "JsonWriter" }], returns: "", body: "this.jsonWriter = jsonWriter;" };

const WRITE_ORDER = { visibility: "public", name: "writeOrder", parameters: [{ name: "order", type: "Order" }], returns: "String", body: "return jsonWriter.write(order);" };

const READ_ORDER = { visibility: "public", name: "readOrder", parameters: [{ name: "text", type: "String" }], returns: "Order", body: "public Order readOrder(String text) {\n    return this.jsonWriter.read(text, Order.class);\n}" };

const createTheWriter = extra => createAClass("out/json", "OrderJsonWriter", { fields: [JSON_WRITER_FIELD], methods: [CONSTRUCTOR, WRITE_ORDER, READ_ORDER], ...extra });

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when each public method of a created class only passes its call on to the same field", () => {
  // given
  const model = createTheModel([createTheWriter()]);

  // when
  const defects = findPassedOnCallDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["class-only-passes-the-call-on true"]);
  assert.equal(defects[0].sentence, "OrderJsonWriter only passes each public call on to its field jsonWriter of the type JsonWriter; a caller calls a part directly before a new class that only passes the call on (designing.md, section 7): let the callers use JsonWriter, built where the module is wired, or answer under scriptCases with the Type#method of OrderJsonWriter whose body holds the decision that the class hides");
});

test("should read the call of a method with no body from its 1 entry of calls", () => {
  // given
  const sendInvoice = { visibility: "public", name: "sendInvoice", parameters: [{ name: "invoice", type: "Invoice" }], returns: "void", calls: ["MailClient#send"] };
  const model = createTheModel([createAClass("billing", "InvoiceMailer", { fields: [{ name: "mailClient", type: "MailClient" }], methods: [sendInvoice] })]);

  // when
  const defects = findPassedOnCallDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["class-only-passes-the-call-on true"]);
});

test("should report no case when a public method does more than 1 call of the field", () => {
  // given
  const writeOrder = { ...WRITE_ORDER, body: "String text = jsonWriter.write(order);\nreturn text.trim();" };

  // when
  const defects = findPassedOnCallDefects(createTheModel([createTheWriter({ methods: [CONSTRUCTOR, writeOrder, READ_ORDER] })]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the public methods pass their calls on to 2 different fields", () => {
  // given
  const readOrder = { ...READ_ORDER, body: "return orderReader.read(text);" };
  const writer = createTheWriter({ fields: [JSON_WRITER_FIELD, { name: "orderReader", type: "OrderReader" }], methods: [CONSTRUCTOR, WRITE_ORDER, readOrder] });

  // when
  const defects = findPassedOnCallDefects(createTheModel([writer]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the field that takes the calls is a collection", () => {
  // given
  const lookup = { visibility: "public", name: "getCarrier", parameters: [{ name: "code", type: "String" }], returns: "Carrier", body: "return carrierByCodeMap.get(code);" };
  const model = createTheModel([createAClass("shipping", "CarrierDirectory", { fields: [{ name: "carrierByCodeMap", type: "Map<String, Carrier>" }], methods: [lookup] })]);

  // when
  const defects = findPassedOnCallDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the class implements an spi interface of the model", () => {
  // given
  const store = createAClass("app/spi", "OrderStore", { kindWord: "interface" });

  // when
  const defects = findPassedOnCallDefects(createTheModel([store, createTheWriter({ implements: ["OrderStore"] })]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the field that takes the calls is an api interface of the model", () => {
  // given
  const api = createAClass("app/api", "ApiForCheckout", { kindWord: "interface" });
  const placeOrder = { visibility: "public", name: "onCartSubmitted", parameters: [{ name: "cart", type: "Cart" }], returns: "void", body: "apiForCheckout.placeOrder(cart);" };
  const listener = createAClass("in/events", "CartSubmittedListener", { fields: [{ name: "apiForCheckout", type: "ApiForCheckout" }], methods: [placeOrder] });

  // when
  const defects = findPassedOnCallDefects(createTheModel([api, listener]));

  // then
  assert.deepEqual(defects, []);
});

test("should close the recheck case when a script case names the private method that holds the hidden decision", () => {
  // given
  const constructor = { ...CONSTRUCTOR, uses: ["roundPrices"], body: "this.jsonWriter = jsonWriter.withPriceRounding(this::roundPrices);" };
  const roundPrices = { visibility: "private", name: "roundPrices", parameters: [{ name: "price", type: "BigDecimal" }], returns: "BigDecimal", body: "return price.setScale(2, RoundingMode.HALF_EVEN);" };
  const writer = createTheWriter({ methods: [constructor, WRITE_ORDER, READ_ORDER, roundPrices] });
  const sentence = findPassedOnCallDefects(createTheModel([writer]))[0].sentence;
  const answeredBy = reason => checkDesignModel(createTheModel([writer], [{ code: "class-only-passes-the-call-on", name: "OrderJsonWriter", text: sentence, reason }]));

  // when
  const byTheHiddenDecision = answeredBy("OrderJsonWriter#roundPrices rounds each price before the library writes it");
  const byAPassingMethod = answeredBy("OrderJsonWriter#writeOrder writes the order");

  // then
  const lineOf = result => result.defects.find(defect => defect.code === "class-only-passes-the-call-on");
  assert.equal(lineOf(byTheHiddenDecision).foundWrong, true);
  assert.equal(lineOf(byAPassingMethod).foundWrong, false);
  assert.equal(byAPassingMethod.unmatchedScriptCases.length, 1);
});

test("should report no case when the class is 1 of 2 implementations of a contract of the model", () => {
  // given
  const shippingMethod = createAClass("shipping", "ShippingMethod", { kindWord: "interface" });
  const pickup = createAClass("shipping", "PickupShipping", { implements: ["ShippingMethod"], methods: [{ visibility: "public", name: "quote", parameters: [{ name: "order", type: "Order" }], returns: "Money", body: "return Money.ZERO;" }] });
  const express = createAClass("shipping", "ExpressShipping", { implements: ["ShippingMethod"], fields: [{ name: "carrier", type: "ExpressCarrier" }], methods: [{ visibility: "public", name: "quote", parameters: [{ name: "order", type: "Order" }], returns: "Money", body: "return carrier.quote(order);" }] });

  // when
  const defects = findPassedOnCallDefects(createTheModel([shippingMethod, pickup, express]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a field has no type and the call names no type", () => {
  // given
  const sender = createAClass("billing", "InvoiceSender", { fields: [{ name: "mailer" }], methods: [{ visibility: "public", name: "sendInvoice", parameters: [], returns: "void", calls: ["send"] }] });

  // when
  const defects = findPassedOnCallDefects(createTheModel([sender]));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a statement follows the call on the next line, as in Python", () => {
  // given
  const saveOrder = { visibility: "public", name: "save_order", parameters: [{ name: "order", type: "Order" }], returns: "None", body: "self.inner.save(order)\nself.count += (1)" };
  const store = { ...createAClass("orders", "CountingOrderStore", { fields: [{ name: "inner", type: "OrderStore" }], methods: [saveOrder] }), file: "shop/orders/counting_order_store.py" };

  // when
  const defects = findPassedOnCallDefects(createTheModel([store]));

  // then
  assert.deepEqual(defects, []);
});

test("should keep the recheck case open when a script case names a private method that nothing in the class reaches", () => {
  // given
  const noop = { visibility: "private", name: "noop", parameters: [], returns: "void", body: "return;" };
  const writer = createTheWriter({ methods: [CONSTRUCTOR, WRITE_ORDER, READ_ORDER, noop] });
  const sentence = findPassedOnCallDefects(createTheModel([writer]))[0].sentence;

  // when
  const result = checkDesignModel(createTheModel([writer], [{ code: "class-only-passes-the-call-on", name: "OrderJsonWriter", text: sentence, reason: "OrderJsonWriter#noop holds the decision" }]));

  // then
  assert.equal(result.defects.find(defect => defect.code === "class-only-passes-the-call-on").foundWrong, false);
});

test("should close the recheck case when a script case names a constructor that picks what it builds, and not a constructor that only assigns", () => {
  // given
  const picking = { ...CONSTRUCTOR, parameters: [{ name: "compact", type: "boolean" }], body: "this.jsonWriter = compact ? JsonWriter.compact() : JsonWriter.pretty();" };
  const answeredBy = constructor => {
    const writer = createTheWriter({ methods: [constructor, WRITE_ORDER, READ_ORDER] });
    const sentence = findPassedOnCallDefects(createTheModel([writer]))[0].sentence;
    return checkDesignModel(createTheModel([writer], [{ code: "class-only-passes-the-call-on", name: "OrderJsonWriter", text: sentence, reason: "OrderJsonWriter#OrderJsonWriter picks the writer" }]));
  };

  // when
  const byAPickingConstructor = answeredBy(picking);
  const byAnAssigningConstructor = answeredBy(CONSTRUCTOR);

  // then
  const lineOf = result => result.defects.find(defect => defect.code === "class-only-passes-the-call-on");
  assert.equal(lineOf(byAPickingConstructor).foundWrong, true);
  assert.equal(lineOf(byAnAssigningConstructor).foundWrong, false);
});
