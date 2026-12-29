import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findOwnerValueDefects } = await import(path.join(scripts, "check/OwnerValues.mjs"));

const CHECK_IN = "src/checkin";

const PASSES = "src/passes";

const BAGGAGE_ALLOWANCE = "how many kilograms of baggage a passenger of a fare class may check in";

const FARE_CLASS_FILE = `${PASSES}/FareClass.js`;

const BOARDING_PASS_FILE = `${PASSES}/BoardingPass.js`;

const FARE_CLASS_TEXT = 'export const FareClass = Object.freeze({ ECONOMY: "economy", FLEX: "flex" });\n';

const BOARDING_PASS_TEXT = 'import { FareClass } from "./FareClass.js";\n\nconst BAGGAGE_KILOS_BY_FARE_CLASS_MAP = Object.freeze({ [FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32 });\n\nexport class BoardingPass {\n  describeAllowance(fareClass) {\n    return `${fareClass} passengers may check in ${BAGGAGE_KILOS_BY_FARE_CLASS_MAP[fareClass]} kilograms`;\n  }\n}\n';

const createTheTree = (textOfFileMap, signatureFiles = []) => ({
  describe: () => "a fake tree",
  holdsTheFile: file => textOfFileMap.has(file),
  readFileText: file => textOfFileMap.get(file) ?? null,
  listFilesThatHoldEveryWord: words => [...textOfFileMap.keys()].filter(file => words.every(word => textOfFileMap.get(file).includes(word))),
  holdsTheSignature: file => signatureFiles.includes(file),
});

const FERRY_TREE = createTheTree(new Map([[FARE_CLASS_FILE, FARE_CLASS_TEXT], [BOARDING_PASS_FILE, BOARDING_PASS_TEXT]]));

const createTheAllowanceMethod = (extra = {}) => ({ visibility: "private", name: "readBaggageAllowance", parameters: [{ name: "fareClass", type: "FareClass" }], returns: "number", ...extra });

const createTheDesk = (method, extra = {}) => ({ file: `${CHECK_IN}/CheckInDesk.js`, kindWord: "class", name: "CheckInDesk", exposed: true, fields: [], methods: [method], ...extra });

const createTheModel = (classes, { owner = "CheckInDesk#readBaggageAllowance", deskKind = "created", fareClassClass = null } = {}) => {
  const folders = [
    { path: CHECK_IN, kind: deskKind, innerAbstractions: [{ name: "CheckInDesk.js", kind: deskKind }] },
    { path: PASSES, kind: "unchanged", innerAbstractions: [{ name: "FareClass.js", kind: "unchanged" }, { name: "BoardingPass.js", kind: "unchanged" }] },
  ];
  const owners = [{ decision: BAGGAGE_ALLOWANCE, owner }];
  return createDesignModel({ version: 1, folders, classes: fareClassClass ? [...classes, fareClassClass] : classes, decisions: { owners } });
};

const FARE_CLASS_ENUM = { file: FARE_CLASS_FILE, kindWord: "enum", name: "FareClass", fields: [{ name: "ECONOMY" }, { name: "FLEX" }], methods: [] };

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when a new owner with no body and no calls takes only a closed set of the model", () => {
  // given
  const model = createTheModel([createTheDesk(createTheAllowanceMethod())], { fareClassClass: FARE_CLASS_ENUM });

  // when
  const defects = findOwnerValueDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["owner-without-its-values true"]);
  assert.equal(defects[0].sentence, `CheckInDesk#readBaggageAllowance owns "${BAGGAGE_ALLOWANCE}" and takes only keys, and no body, call, parameter or field of the model gives its values; name the input that carries them, make the class that holds them the owner, or write them as its body`);
});

test("should name the tree file whose frozen object is keyed by the closed set of the parameter", () => {
  // given
  const model = createTheModel([createTheDesk(createTheAllowanceMethod())]);

  // when
  const defects = findOwnerValueDefects(model, FERRY_TREE);

  // then
  assert.deepEqual(listCodes(defects), ["owner-without-its-values true"]);
  assert.match(defects[0].sentence, /; src\/passes\/BoardingPass\.js holds a table keyed by FareClass, so a writer would copy it$/);
});

test("should report no case when a parameter or a used field can carry the values", () => {
  // given
  const byRules = createTheModel([createTheDesk(createTheAllowanceMethod({ parameters: [{ name: "fareRules", type: "FareRules" }, { name: "fareClass", type: "FareClass" }] }))], { fareClassClass: FARE_CLASS_ENUM });
  const byField = createTheModel([createTheDesk(createTheAllowanceMethod({ uses: ["allowanceTable"] }), { fields: [{ name: "allowanceTable", type: "AllowanceTable" }] })], { fareClassClass: FARE_CLASS_ENUM });

  // when
  const defects = [...findOwnerValueDefects(byRules, FERRY_TREE), ...findOwnerValueDefects(byField, FERRY_TREE)];

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the owner has a body, has calls or is marked unchanged", () => {
  // given
  const methods = [
    createTheAllowanceMethod({ body: "const baggageKilosByFareClassMap = Object.freeze({ [FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32 });\nreturn baggageKilosByFareClassMap[fareClass];" }),
    createTheAllowanceMethod({ calls: ["BoardingPass#readAllowance"] }),
    createTheAllowanceMethod({ unchanged: true }),
  ];

  // when
  const defects = methods.flatMap(method => findOwnerValueDefects(createTheModel([createTheDesk(method)], { fareClassClass: FARE_CLASS_ENUM }), FERRY_TREE));

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the current tree already holds the owner with its signature", () => {
  // given
  const model = createTheModel([createTheDesk(createTheAllowanceMethod())], { deskKind: "modified" });
  const tree = createTheTree(new Map([[FARE_CLASS_FILE, FARE_CLASS_TEXT], [BOARDING_PASS_FILE, BOARDING_PASS_TEXT]]), [`${CHECK_IN}/CheckInDesk.js`]);

  // when
  const defects = findOwnerValueDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case without --repo when the parameter type is no class of the model", () => {
  // given
  const model = createTheModel([createTheDesk(createTheAllowanceMethod())]);

  // when
  const defects = findOwnerValueDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case for an owner that is a class", () => {
  // given
  const model = createTheModel([createTheDesk(createTheAllowanceMethod())], { owner: "CheckInDesk", fareClassClass: FARE_CLASS_ENUM });

  // when
  const defects = findOwnerValueDefects(model, FERRY_TREE);

  // then
  assert.deepEqual(defects, []);
});
