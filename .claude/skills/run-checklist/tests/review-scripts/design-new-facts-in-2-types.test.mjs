import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { findNewFactInTwoTypesDefects } = await import(path.join(scripts, "check/NewFactsInTwoTypes.mjs"));

const SHOP = "src/main/java/com/example/shop";

const SHIPMENT_FILE = `${SHOP}/shipping/Shipment.java`;

const CONSIGNMENT_FILE = `${SHOP}/packing/Consignment.java`;

const CURRENT_TEXT_BY_FILE = {
  [SHIPMENT_FILE]: "package com.example.shop.shipping;\n\npublic record Shipment(String id, String orderId, String address, ShipmentStatus status) {\n}\n",
  [CONSIGNMENT_FILE]: "package com.example.shop.packing;\n\npublic record Consignment(String shipmentId, String orderId, String address, int weightGrams) {\n}\n",
};

const DELIVERY_WINDOW = { name: "deliveryWindow", type: "DeliveryWindow" };

const SHIPMENT_FIELDS = [{ name: "id", type: "String" }, { name: "orderId", type: "String" }, { name: "address", type: "String" }, { name: "status", type: "ShipmentStatus" }];

const CONSIGNMENT_FIELDS = [{ name: "shipmentId", type: "String" }, { name: "orderId", type: "String" }, { name: "address", type: "String" }, { name: "weightGrams", type: "int" }];

const createAClass = (file, name, fields, extra = {}) => ({ file, kindWord: "record", name, fields, methods: [], ...extra });

const SHIPMENT = createAClass(SHIPMENT_FILE, "Shipment", [...SHIPMENT_FIELDS, DELIVERY_WINDOW]);

const CONSIGNMENT = createAClass(CONSIGNMENT_FILE, "Consignment", [...CONSIGNMENT_FIELDS, DELIVERY_WINDOW]);

const createTheTree = (context, textByFile) => {
  const repositoryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "new-facts-"));
  context.after(() => fs.rmSync(repositoryRoot, { recursive: true, force: true }));
  for (const [file, text] of Object.entries(textByFile)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const createTheModel = (classes, textByFile) => createDesignModel({
  version: 1,
  folders: [...new Set(classes.map(theClass => theClass.file))].map(file => ({ path: path.dirname(file), kind: "modified", innerAbstractions: [{ name: path.basename(file), kind: textByFile[file] ? "modified" : "created" }] })),
  classes,
  decisions: {},
});

const findDefects = (context, classes, textByFile = CURRENT_TEXT_BY_FILE) => findNewFactInTwoTypesDefects(createTheModel(classes, textByFile), createTheTree(context, textByFile));

test("should ask what each type stands for when a change adds 1 fact to a shipment and to a consignment that holds its id and its facts", context => {
  // when
  const defects = findDefects(context, [SHIPMENT, CONSIGNMENT]);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.path, defect.recheck]), [["new-fact-in-2-types", "classes[1]", true]]);
  assert.match(defects[0].sentence, /Consignment holds shipmentId, .*no id of its own and repeats orderId, address of Shipment, .*adds deliveryWindow to both/);
});

test("should report the same pair when the type that holds the id stands first in the model", context => {
  // when
  const defects = findDefects(context, [CONSIGNMENT, SHIPMENT]);

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["classes[0]"]);
});

test("should report the pair when the change creates the second type", context => {
  // given
  const currentTextByFile = { [SHIPMENT_FILE]: CURRENT_TEXT_BY_FILE[SHIPMENT_FILE] };

  // when
  const defects = findDefects(context, [SHIPMENT, CONSIGNMENT], currentTextByFile);

  // then
  assert.equal(defects.length, 1);
});

test("should report the pair of a Python shop whose test names the 2 types from another folder", context => {
  // given
  const currentTextByFile = {
    "shop/shipment.py": "class Shipment:\n    id: str\n    order_id: str\n    address: str\n",
    "shop/consignment.py": "class Consignment:\n    shipment_id: str\n    order_id: str\n    address: str\n",
  };
  const window = { name: "delivery_window", type: "DeliveryWindow" };
  const shipment = createAClass("shop/shipment.py", "Shipment", [{ name: "id", type: "str" }, { name: "order_id", type: "str" }, { name: "address", type: "str" }, window], { kindWord: "class" });
  const consignment = createAClass("shop/consignment.py", "Consignment", [{ name: "shipment_id", type: "str" }, { name: "order_id", type: "str" }, { name: "address", type: "str" }, window], { kindWord: "class" });
  const packingListTest = createAClass("tests/test_packing_list.py", "TestPackingList", [{ name: "shipment", type: "Shipment" }, { name: "consignment", type: "Consignment" }], { kindWord: "class" });

  // when
  const defects = findDefects(context, [shipment, consignment, packingListTest], currentTextByFile);

  // then
  assert.equal(defects.length, 1);
});

test("should report nothing when the fact stands in 1 of the 2 types", context => {
  // given
  const consignment = createAClass(CONSIGNMENT_FILE, "Consignment", CONSIGNMENT_FIELDS);

  // when
  const defects = findDefects(context, [SHIPMENT, consignment]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the current tree holds the fact in both types already", context => {
  // given
  const currentTextByFile = {
    [SHIPMENT_FILE]: "public record Shipment(String id, String orderId, String address, ShipmentStatus status, DeliveryWindow deliveryWindow) {\n}\n",
    [CONSIGNMENT_FILE]: "public record Consignment(String shipmentId, String orderId, String address, int weightGrams, DeliveryWindow deliveryWindow) {\n}\n",
  };

  // when
  const defects = findDefects(context, [SHIPMENT, CONSIGNMENT], currentTextByFile);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the change only renames the fact in both types", context => {
  // given
  const renamedWindow = { ...DELIVERY_WINDOW, oldName: "window" };
  const shipment = createAClass(SHIPMENT_FILE, "Shipment", [...SHIPMENT_FIELDS, renamedWindow]);
  const consignment = createAClass(CONSIGNMENT_FILE, "Consignment", [...CONSIGNMENT_FIELDS, renamedWindow]);

  // when
  const defects = findDefects(context, [shipment, consignment]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the 2 new fields share a name and hold 2 facts", context => {
  // given
  const shipment = createAClass(SHIPMENT_FILE, "Shipment", [...SHIPMENT_FIELDS, { name: "priority", type: "CarrierPriority" }]);
  const consignment = createAClass(CONSIGNMENT_FILE, "Consignment", [...CONSIGNMENT_FIELDS, { name: "priority", type: "PackingPriority" }]);

  // when
  const defects = findDefects(context, [shipment, consignment]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a refund holds the id of a return and repeats only its order", context => {
  // given
  const returnFile = `${SHOP}/returns/ProductReturn.java`;
  const refundFile = `${SHOP}/refund/Refund.java`;
  const reason = { name: "reason", type: "ReturnReason" };
  const productReturn = createAClass(returnFile, "ProductReturn", [{ name: "id", type: "String" }, { name: "orderId", type: "String" }, { name: "productId", type: "String" }, reason]);
  const refund = createAClass(refundFile, "Refund", [{ name: "id", type: "String" }, { name: "orderId", type: "String" }, { name: "productReturnId", type: "String" }, { name: "amount", type: "BigDecimal" }, reason]);
  const currentTextByFile = {
    [returnFile]: "public record ProductReturn(String id, String orderId, String productId) {\n}\n",
    [refundFile]: "public record Refund(String id, String orderId, String productReturnId, BigDecimal amount) {\n}\n",
  };

  // when
  const defects = findDefects(context, [productReturn, refund], currentTextByFile);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the type that holds the id of the shipment has an id of its own", context => {
  // given
  const invoiceFile = `${SHOP}/billing/Invoice.java`;
  const invoice = createAClass(invoiceFile, "Invoice", [{ name: "invoiceId", type: "String" }, ...CONSIGNMENT_FIELDS, DELIVERY_WINDOW]);
  const currentTextByFile = { ...CURRENT_TEXT_BY_FILE, [invoiceFile]: "public record Invoice(String invoiceId, String shipmentId, String orderId, String address, int weightGrams) {\n}\n" };

  // when
  const defects = findDefects(context, [SHIPMENT, invoice], currentTextByFile);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the second type carries the shipment across an edge", context => {
  // given
  const fields = [...CONSIGNMENT_FIELDS, DELIVERY_WINDOW];
  const carriers = {
    markedCarrier: createAClass(`${SHOP}/packing/PackingLine.java`, "PackingLine", fields, { represents: "carrier" }),
    webType: createAClass(`${SHOP}/web/PackingLine.java`, "PackingLine", fields),
    typeOfTheOutZone: createAClass(`${SHOP}/storage/PackingRow.java`, "PackingRow", fields, { zone: "out" }),
    schemaType: createAClass("src/main/resources/schema.graphqls", "Parcel", fields, { kindWord: "type" }),
    exposedType: createAClass(`${SHOP}/exposed/Parcel.java`, "Parcel", fields),
    typeWithTheWordOfTheShipment: createAClass(`${SHOP}/shipping/ShipmentRow.java`, "ShipmentRow", fields),
  };

  // when
  const foundCount = Object.values(carriers).map(carrier => findDefects(context, [SHIPMENT, carrier]).length);

  // then
  assert.deepEqual(foundCount, [0, 0, 0, 0, 0, 0]);
});

test("should leave a pair that repeats 4 in 5 fields to the check of a copied domain object", context => {
  // given
  const facts = [{ name: "orderId", type: "String" }, { name: "address", type: "String" }, { name: "carrier", type: "String" }, { name: "weightGrams", type: "int" }, DELIVERY_WINDOW];
  const shipment = createAClass(SHIPMENT_FILE, "Shipment", [{ name: "id", type: "String" }, ...facts]);
  const consignment = createAClass(CONSIGNMENT_FILE, "Consignment", [{ name: "shipmentId", type: "String" }, ...facts]);

  // when
  const defects = findDefects(context, [shipment, consignment], {
    [SHIPMENT_FILE]: "public record Shipment(String id, String orderId, String address, String carrier, int weightGrams) {\n}\n",
    [CONSIGNMENT_FILE]: "public record Consignment(String shipmentId, String orderId, String address, String carrier, int weightGrams) {\n}\n",
  });

  // then
  assert.deepEqual(defects, []);
});

test("should take an answer that names both types and refuse one that names 1 of them", context => {
  // given
  const [defect] = findDefects(context, [SHIPMENT, CONSIGNMENT]);
  const answers = [
    "a Shipment is made when the shop accepts the order, and a Consignment when the carrier collects the parcels",
    "Consignment stays as the packing list reads it today",
  ];

  // when
  const taken = answers.map(answer => defect.answerTest(null, null, answer));

  // then
  assert.deepEqual(taken, [true, false]);
});
