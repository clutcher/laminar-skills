import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findFieldTypedByTheClassDefects } = await import(path.join(scripts, "check/FieldsTypedByTheClass.mjs"));

const SHIPMENTS = "src/main/java/shop/shipments";

const createMethod = (name, more = {}) => ({ visibility: "public", name, parameters: [], returns: "void", ...more });

const createTheModel = interfaceMethodNames => createDesignModel({
  version: 1,
  folders: [{ path: SHIPMENTS, kind: "modified", innerAbstractions: [{ name: "ShipmentDesk.java", kind: "modified" }, { name: "ShipmentStore.java", kind: "created" }, { name: "JdbcShipmentStore.java", kind: "created" }] }],
  classes: [
    { file: `${SHIPMENTS}/ShipmentDesk.java`, kindWord: "class", name: "ShipmentDesk", fields: [{ name: "store", type: "JdbcShipmentStore" }], methods: [createMethod("dispatchShipment", { calls: ["JdbcShipmentStore#saveShipment", "JdbcShipmentStore#findShipment"], body: "store.saveShipment(store.findShipment());" })] },
    { file: `${SHIPMENTS}/ShipmentStore.java`, kindWord: "interface", name: "ShipmentStore", methods: interfaceMethodNames.map(name => createMethod(name)) },
    { file: `${SHIPMENTS}/JdbcShipmentStore.java`, kindWord: "class", name: "JdbcShipmentStore", implements: ["ShipmentStore"], methods: [createMethod("saveShipment"), createMethod("findShipment")] },
  ],
  decisions: { conventions: { files: ["conventions/spring.md"] } },
});

test("should ask again when a Spring class declares a field by the class and its interface declares each method it calls", () => {
  // given
  const model = createTheModel(["saveShipment", "findShipment"]);

  // when
  const defects = findFieldTypedByTheClassDefects(model);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["field-typed-by-the-class true classes[0].fields[0].type"]);
  assert.match(defects[0].sentence, /declares each method that ShipmentDesk calls on it, saveShipment, findShipment; declare the field with ShipmentStore.*, or answer under scriptCases with why the field needs the class itself$/);
});

test("should stay silent when the interface lacks a method that the owner calls on the class", () => {
  // given
  const model = createTheModel(["saveShipment"]);

  // when
  const defects = findFieldTypedByTheClassDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should stay silent when the design uses no Spring", () => {
  // given
  const model = createTheModel(["saveShipment", "findShipment"]);
  model.decisions.conventions = {};

  // when
  const defects = findFieldTypedByTheClassDefects(model);

  // then
  assert.deepEqual(defects, []);
});
