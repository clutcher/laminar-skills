import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findRegistryNameDefects } = await import(path.join(scripts, "check/RegistryNames.mjs"));

const SHOP = "src/main/java/org/example/shop";

const createAClass = (name, extra = {}) => ({ file: `${SHOP}/shipping/${name}.java`, kindWord: "class", name, exposed: true, fields: [], methods: [], ...extra });

const SPRING_CONVENTIONS = { folder: ".claude/rules/conventions", found: true, files: [".claude/rules/conventions/spring.md"], zoneOrder: "default" };

const NO_CONVENTIONS = { folder: ".claude/rules/conventions", found: false, files: [], zoneOrder: "default" };

const createTheModel = (theClass, innerAbstractionKind = "created", conventions = SPRING_CONVENTIONS) => createDesignModel({
  version: 1,
  folders: [{ path: path.dirname(theClass.file), kind: "modified", innerAbstractions: [{ name: path.basename(theClass.file), kind: innerAbstractionKind }] }],
  classes: [theClass],
  decisions: { owners: [], scriptCases: [], conventions },
});

const FIND_CARRIER = { visibility: "public", name: "findCarrier", parameters: [{ name: "code", type: "String" }], returns: "Carrier" };

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when a created class ends in Registry and offers no add", () => {
  // given
  const model = createTheModel(createAClass("CarrierRegistry", { methods: [FIND_CARRIER] }));

  // when
  const defects = findRegistryNameDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["registry-name-without-add true"]);
  assert.equal(defects[0].sentence, "CarrierRegistry ends in the word Registry and offers no public method that adds, registers or puts; a registry of Spring is a place that other code adds to (code-style spring.md section 5): name it for what it picks or answers, such as a Resolver or a Service, or answer under scriptCases with what adds to it");
});

test("should report no case when the class that ends in Registry offers a public register method", () => {
  // given
  const register = { visibility: "public", name: "registerCarrier", parameters: [{ name: "carrier", type: "Carrier" }], returns: "void" };

  // when
  const defects = findRegistryNameDefects(createTheModel(createAClass("CarrierRegistry", { methods: [FIND_CARRIER, register] })));

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when only a private method adds, because no other code can add through it", () => {
  // given
  const addCarrier = { visibility: "private", name: "addCarrier", parameters: [{ name: "carrier", type: "Carrier" }], returns: "void" };

  // when
  const defects = findRegistryNameDefects(createTheModel(createAClass("CarrierRegistry", { methods: [FIND_CARRIER, addCarrier] })));

  // then
  assert.deepEqual(listCodes(defects), ["registry-name-without-add true"]);
});

test("should report no case when the change does not write the name of the class", () => {
  // when
  const defects = findRegistryNameDefects(createTheModel(createAClass("CarrierRegistry", { methods: [FIND_CARRIER] }), "modified"));

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when the change renames a class to a name that ends in Registry", () => {
  // when
  const defects = findRegistryNameDefects(createTheModel(createAClass("CarrierRegistry", { oldName: "CarrierDirectory", methods: [FIND_CARRIER] }), "modified"));

  // then
  assert.deepEqual(listCodes(defects), ["registry-name-without-add true"]);
});

test("should report no case when Registry is not the last word of the name", () => {
  // when
  const defects = findRegistryNameDefects(createTheModel(createAClass("RegistryEntryMapper", { methods: [FIND_CARRIER] })));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case in a Java design that does not use Spring", () => {
  // when
  const defects = findRegistryNameDefects(createTheModel(createAClass("CarrierRegistry", { methods: [FIND_CARRIER] }), "created", NO_CONVENTIONS));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the conventions files of the project are about something else than Spring", () => {
  // given
  const conventionsOnModules = { ...SPRING_CONVENTIONS, files: [".claude/rules/conventions/modules.md"] };

  // when
  const defects = findRegistryNameDefects(createTheModel(createAClass("CarrierRegistry", { methods: [FIND_CARRIER] }), "created", conventionsOnModules));

  // then
  assert.deepEqual(defects, []);
});

test("should read the use of Spring from a marker of Spring in a body of the model when no conventions file names Spring", () => {
  // given
  const carrierRegistry = createAClass("CarrierRegistry", { methods: [FIND_CARRIER, { visibility: "public", name: "createCarrierRegistry", parameters: [], returns: "CarrierRegistry", body: "@Bean\npublic CarrierRegistry createCarrierRegistry() {\n    return new CarrierRegistry();\n}" }] });

  // when
  const defects = findRegistryNameDefects(createTheModel(carrierRegistry, "created", NO_CONVENTIONS));

  // then
  assert.deepEqual(listCodes(defects), ["registry-name-without-add true"]);
});

test("should report no case on a file outside the JVM, where the source of the word does not hold", () => {
  // given
  const pythonRegistry = { ...createAClass("CarrierRegistry", { methods: [FIND_CARRIER] }), file: "shop/shipping/carrier_registry.py" };

  // when
  const defects = findRegistryNameDefects(createTheModel(pythonRegistry));

  // then
  assert.deepEqual(defects, []);
});
