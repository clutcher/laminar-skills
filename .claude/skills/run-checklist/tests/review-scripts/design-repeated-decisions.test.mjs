import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findRepeatedDecisionDefects } = await import(path.join(scripts, "check/RepeatedDecisions.mjs"));

const CHECK_IN = "src/checkin";

const PASSES = "src/passes";

const BOARDING_PASS_FILE = `${PASSES}/BoardingPass.ts`;

const ALLOWANCE_BODY = "const baggageKilosByFareClassMap = Object.freeze({ [FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32 });\n\nreturn baggageKilosByFareClassMap[fareClass];";

const BOARDING_PASS_TEXT = 'import { FareClass } from "./FareClass";\n\nconst BAGGAGE_KILOS_BY_FARE_CLASS_MAP = Object.freeze({ [FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32 });\n\nexport class BoardingPass {\n  describeAllowance(fareClass: FareClass): string {\n    return `${fareClass} passengers may check in ${BAGGAGE_KILOS_BY_FARE_CLASS_MAP[fareClass]} kilograms`;\n  }\n}\n';

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  holdsTheFile: file => textOfFileMap.has(file),
  readFileText: file => textOfFileMap.get(file) ?? null,
});

const createAMethod = (name, body) => ({ visibility: "private", name, parameters: [{ name: "fareClass", type: "FareClass" }], returns: "number", body });

const createAClass = (file, name, methods, extra = {}) => ({ file, kindWord: "class", name, exposed: true, fields: [], methods, ...extra });

const createTheModel = (classes, passesInnerAbstractions = [{ name: "BoardingPass.ts", kind: "unchanged" }]) => {
  const createdFiles = classes.filter(theClass => theClass.file.startsWith(CHECK_IN)).map(theClass => ({ name: path.basename(theClass.file), kind: "created" }));
  const folders = [{ path: CHECK_IN, kind: "created", innerAbstractions: createdFiles }, { path: PASSES, kind: "modified", innerAbstractions: passesInnerAbstractions }];
  return createDesignModel({ version: 1, folders, classes, decisions: { owners: [] } });
};

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when 2 bodies of the model hold the same table keyed by a closed set", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("readBaggageAllowance", ALLOWANCE_BODY)]);
  const gate = createAClass(`${CHECK_IN}/BoardingGate.ts`, "BoardingGate", [createAMethod("readCabinAllowance", "const cabinKilosByFareClassMap = { [FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32 };\nreturn cabinKilosByFareClassMap[fareClass];")]);
  const model = createTheModel([desk, gate]);

  // when
  const defects = findRepeatedDecisionDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["repeated-table true"]);
  assert.equal(defects[0].sentence, "CheckInDesk#readBaggageAllowance holds the table FareClass {ECONOMY: 23, FLEX: 32}, and BoardingGate#readCabinAllowance holds the same table: make 1 of them the owner, or say why they are 2 rules");
});

test("should report a recheck case when a body holds the table that an unchanged tree file holds as a module constant", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("readBaggageAllowance", ALLOWANCE_BODY)]);
  const tree = createTheTree(new Map([[BOARDING_PASS_FILE, BOARDING_PASS_TEXT]]));

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk]), tree);

  // then
  assert.deepEqual(listCodes(defects), ["repeated-table true"]);
  assert.match(defects[0].sentence, /and src\/passes\/BoardingPass\.ts holds the same table:/);
});

test("should report a recheck case across forms, a Java Map.of in a body and the arms of a switch in a tree file", () => {
  // given
  const desk = createAClass("src/checkin/CheckInDesk.java", "CheckInDesk", [createAMethod("readBaggageAllowance", "Map<FareClass, Integer> baggageKilosByFareClassMap = Map.of(FareClass.ECONOMY, 23, FareClass.FLEX, 32);\nreturn baggageKilosByFareClassMap.get(fareClass);")]);
  const tree = createTheTree(new Map([["src/passes/BoardingPass.java", "class BoardingPass {\n  int readKilos(FareClass fareClass) {\n    return switch (fareClass) {\n      case ECONOMY -> 23;\n      case FLEX -> 32;\n    };\n  }\n}\n"]]));

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk], [{ name: "BoardingPass.java", kind: "unchanged" }]), tree);

  // then
  assert.deepEqual(listCodes(defects), ["repeated-table true"]);
});

test("should report no case when the other table stands in a test file of the model or of the tree", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("readBaggageAllowance", ALLOWANCE_BODY)]);
  const deskTest = createAClass("test/checkin/CheckInDesk.test.ts", "CheckInDeskTest", [createAMethod("shouldRefuseHeavyBags", ALLOWANCE_BODY)]);
  const tree = createTheTree(new Map([["src/passes/BoardingPass.test.ts", BOARDING_PASS_TEXT]]));

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk, deskTest], [{ name: "BoardingPass.test.ts", kind: "unchanged" }]), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case for the numbers of a string or of a comment", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("refuseHeavyBags", "// the framework answers 500 for [FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32\nreturn refusal(\"[FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32\");")]);
  const tree = createTheTree(new Map([[BOARDING_PASS_FILE, BOARDING_PASS_TEXT]]));

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk]), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case for the same keys with other values", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("readBagCount", "const bagCountByFareClassMap = Object.freeze({ [FareClass.ECONOMY]: 2, [FareClass.FLEX]: 3 });\n\nreturn bagCountByFareClassMap[fareClass];")]);
  const tree = createTheTree(new Map([[BOARDING_PASS_FILE, BOARDING_PASS_TEXT]]));

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk]), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the model removes the tree constant from its class", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("readBaggageAllowance", ALLOWANCE_BODY)]);
  const boardingPass = createAClass(BOARDING_PASS_FILE, "BoardingPass", [], { removed: ["BAGGAGE_KILOS_BY_FARE_CLASS_MAP"] });
  const tree = createTheTree(new Map([[BOARDING_PASS_FILE, BOARDING_PASS_TEXT]]));

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk, boardingPass], [{ name: "BoardingPass.ts", kind: "modified" }]), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case for a literal set of 1 entry or of plain numbers only", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("listSteps", "const steps = [0, 1];\nreturn steps;"), createAMethod("listLimits", "const limits = [23];\nreturn limits;")]);
  const gate = createAClass(`${CHECK_IN}/BoardingGate.ts`, "BoardingGate", [createAMethod("listSteps", "const steps = [0, 1];\nreturn steps;"), createAMethod("listLimits", "const limits = [23];\nreturn limits;")]);

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk, gate]), null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when 2 bodies hold the same literal set of texts", () => {
  // given
  const desk = createAClass(`${CHECK_IN}/CheckInDesk.ts`, "CheckInDesk", [createAMethod("listPorts", "const portNames = ['Dover', 'Calais'];\nreturn portNames;")]);
  const gate = createAClass(`${CHECK_IN}/BoardingGate.ts`, "BoardingGate", [createAMethod("listPorts", "const portNames = [\"Calais\", \"Dover\"];\nreturn portNames;")]);

  // when
  const defects = findRepeatedDecisionDefects(createTheModel([desk, gate]), null);

  // then
  assert.deepEqual(listCodes(defects), ["repeated-table true"]);
  assert.match(defects[0].sentence, /holds the table \["Calais", "Dover"\]/);
});
