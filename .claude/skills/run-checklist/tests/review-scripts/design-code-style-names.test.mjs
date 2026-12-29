import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findCodeStyleNameDefects } = await import(path.join(scripts, "check/CodeStyleNames.mjs"));

const ORDERS = "src/main/java/com/example/shop/order";

const ORDER_TESTS = "src/test/java/com/example/shop/order";

const PARCEL_DESK_FILE = `${ORDERS}/ParcelDesk.java`;

const PARCEL_DESK_TEXT = "public class ParcelDesk {\n  public List<Parcel> listParcelsFor(String customerId) {\n    return List.of();\n  }\n}\n";

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  holdsTheFile: file => textOfFileMap.has(file),
  readFileText: file => textOfFileMap.get(file) ?? null,
});

const createTheModel = (classes, kind, decisions = {}) => createDesignModel({
  version: 1,
  folders: [
    { path: ORDERS, kind: "modified", innerAbstractions: classes.filter(theClass => theClass.file.startsWith(ORDERS)).map(theClass => ({ name: path.basename(theClass.file), kind })) },
    { path: ORDER_TESTS, kind: "created", innerAbstractions: classes.filter(theClass => theClass.file.startsWith(ORDER_TESTS)).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })) },
  ],
  classes,
  decisions,
});

const createTheMethod = (name, more = {}) => ({ visibility: "public", name, parameters: [{ name: "customerId", type: "String" }], returns: "List<Parcel>", ...more });

const createTheDesk = (methods, more = {}) => ({ file: PARCEL_DESK_FILE, kindWord: "class", name: "ParcelDesk", methods, ...more });

const createTheSubstitute = methods => ({ file: `${ORDER_TESTS}/CourierClientInMemory.java`, kindWord: "class", name: "CourierClientInMemory", methods });

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`);

test("should report a defect when a method of a created file ends in a preposition", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("listParcelsFor")])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`), ["name-breaks-code-style false classes[0].methods[0].name ParcelDesk#listParcelsFor ends in the relating word for; choose a verb that takes the input with no preposition before it, such as fits, holds or registers, or, where no such verb states the work, drop the preposition where the verb still reads with the input, by code-style naming.md §3; the rule holds for every method name of the model, a test substitute and a test helper included"]);
});

test("should report a defect when a method of a created file starts with a relating word", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("toParcelLabel")])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence.split(", by ")[0]), ["ParcelDesk#toParcelLabel starts with the relating word to, which relates instead of acting; start it with a verb that states the work the method does"]);
});

test("should report a defect when a method of a test substitute with no body ends in a preposition", () => {
  // given
  const model = createTheModel([createTheSubstitute([createTheMethod("refuseParcelsTo"), createTheMethod("findParcelsTo")])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["name-breaks-code-style false classes[0].methods[0].name", "name-breaks-code-style false classes[0].methods[1].name"]);
});

test("should report nothing when the method name starts with a verb and ends in its object", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("listParcelsOfCustomer"), createTheMethod("refuseParcels")])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a test method of a test file ends in a preposition", () => {
  // given
  const testClass = { file: `${ORDER_TESTS}/ParcelDeskTest.java`, kindWord: "class", name: "ParcelDeskTest", methods: [createTheMethod("shouldListNoParcelWhenNoCustomerIsSignedIn", { parameters: [], returns: "void" })] };
  const model = createTheModel([testClass], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a test file holds the set-up hook of its test framework", () => {
  // given
  const testClass = { file: `${ORDER_TESTS}/ParcelDeskTest.java`, kindWord: "class", name: "ParcelDeskTest", methods: [createTheMethod("setUp", { parameters: [], returns: "void" })] };
  const model = createTheModel([testClass], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when a production method is named set up", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("setUp")])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["name-breaks-code-style false classes[0].methods[0].name"]);
});

test("should report nothing when the name is fixed by the language, is a builder step or reads its own field", () => {
  // given
  const methods = [
    createTheMethod("compareTo", { parameters: [{ name: "other", type: "Parcel" }], returns: "int" }),
    createTheMethod("sentAt", { parameters: [], returns: "Instant" }),
  ];
  const builder = { file: `${ORDERS}/ParcelBuilder.java`, kindWord: "class", name: "ParcelBuilder", methods: [createTheMethod("shippedTo", { returns: "ParcelBuilder" })] };
  const model = createTheModel([createTheDesk(methods, { fields: [{ name: "sentAt", type: "Instant" }] }), builder], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the method is marked unchanged", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("listParcelsFor", { unchanged: true })])], "modified");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing on the implementation when the interface of the model declares the name", () => {
  // given
  const theInterface = { file: `${ORDERS}/ParcelLookup.java`, kindWord: "interface", name: "ParcelLookup", methods: [createTheMethod("listParcelsFor")] };
  const implementation = createTheDesk([createTheMethod("listParcelsFor")], { implements: ["ParcelLookup"] });
  const model = createTheModel([theInterface, implementation], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["name-breaks-code-style false classes[0].methods[0].name"]);
});

test("should report a recheck case when a supertype of a library may fix the name", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("onParcelEvent")], { implements: ["EventListener<ParcelEvent>"] })], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.sentence.split("; ").pop()}`), ["name-breaks-code-style true the name may be fixed by a supertype that is no class of the model, which the check did not read"]);
});

test("should report a recheck case when a method of a modified file has no oldName and no current tree is given", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("listParcelsFor")])], "modified");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.sentence.split("; ").pop()}`), ["name-breaks-code-style true the name may stand in the current code, which the check did not read"]);
});

test("should report nothing when the current file of a modified class declares the method", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("listParcelsFor")])], "modified");
  const tree = createTheTree(new Map([[PARCEL_DESK_FILE, PARCEL_DESK_TEXT]]));

  // when
  const defects = findCodeStyleNameDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when a method renamed by oldName ends in a preposition", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("findParcelsFor", { oldName: "listParcelsFor" })])], "modified");
  const tree = createTheTree(new Map([[PARCEL_DESK_FILE, PARCEL_DESK_TEXT]]));

  // when
  const defects = findCodeStyleNameDefects(model, tree);

  // then
  assert.deepEqual(listCodes(defects), ["name-breaks-code-style false classes[0].methods[0].name"]);
});

test("should report nothing when the project overrides the naming rule", () => {
  // given
  const overrides = [{ kind: "override", project: ".claude/rules/conventions/names.md", codeStyle: "code-style naming.md §3", says: "a substitute may end in to", rule: "narrower than the book" }];
  const model = createTheModel([createTheDesk([createTheMethod("listParcelsFor")])], "created", { conventions: { overrides } });

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

const SPRING_CONVENTIONS = { files: [".claude/rules/conventions/spring.md"] };

const createTheApi = methods => ({ file: `${ORDERS}/ApiForParcels.java`, kindWord: "interface", name: "ApiForParcels", zone: "api", methods });

test("should report a defect when a check of a created file names its condition in the negative form", () => {
  // given
  const model = createTheModel([createTheSubstitute([createTheMethod("hasNoQueuedParcel", { returns: "boolean" })])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence.split("; the rule")[0]), ["CourierClientInMemory#hasNoQueuedParcel names its condition in the negative form, has no; name the check for what its condition looks for, in the positive form, and let the caller negate it, by code-style naming.md §10"]);
});

test("should report nothing when a check names its condition in the positive form or a method that returns no boolean starts with is not", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("hasQueuedParcel", { returns: "boolean" }), createTheMethod("isNotedParcel", { returns: "boolean" }), createTheMethod("hasNoticeText", { returns: "String" })])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when an operation of the api of a design that uses Spring starts with a storage verb", () => {
  // given
  const model = createTheModel([createTheApi([createTheMethod("saveParcel", { returns: "Parcel" }), createTheMethod("findParcel", { returns: "Optional<Parcel>" })])], "created", { conventions: SPRING_CONVENTIONS });

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.sentence.split(", by ")[0]}`), ["name-breaks-code-style false ApiForParcels#saveParcel is an operation of the api and starts with the storage verb save; name it with the verb of the business action, such as create or update, and keep the storage verbs for the storage interface of the spi"]);
});

test("should report nothing when an operation of the api of a design that uses Spring starts with delete or remove", () => {
  // given
  const model = createTheModel([createTheApi([createTheMethod("deleteExpiredParcels", { returns: "int" }), createTheMethod("removeParcelLine", { returns: "Parcel" })])], "created", { conventions: SPRING_CONVENTIONS });

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when an operation of the api starts with a storage verb in a design that does not use Spring", () => {
  // given
  const model = createTheModel([createTheApi([createTheMethod("saveParcel", { returns: "Parcel" })])], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when an enum of a created file has a boolean field", () => {
  // given
  const parcelSize = { file: `${ORDERS}/ParcelSize.java`, kindWord: "enum", name: "ParcelSize", fields: [{ name: "SMALL" }, { name: "isSignatureRequired", type: "boolean" }], methods: [] };
  const model = createTheModel([parcelSize], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`), ["name-breaks-code-style true classes[0] ParcelSize.isSignatureRequired is a boolean field of an enum; where its name names 1 value of a category, give the category 1 closed set of named values, by code-style classes.md §6"]);
});

test("should report nothing when a record of a created file has a boolean field", () => {
  // given
  const parcelLabel = { file: `${ORDERS}/ParcelLabel.java`, kindWord: "record", name: "ParcelLabel", fields: [{ name: "isPrinted", type: "boolean" }], methods: [] };
  const model = createTheModel([parcelLabel], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a class of a changed file extends a class the change creates", () => {
  // given
  const base = { file: `${ORDERS}/RetriedParcelTask.java`, kindWord: "class", name: "RetriedParcelTask", extends: ["OneTimeTask<J>"], methods: [] };
  const task = { file: `${ORDERS}/ShipParcelTask.java`, kindWord: "class", name: "ShipParcelTask", extends: ["RetriedParcelTask<ShipParcelJob>"], methods: [] };
  const model = createTheModel([base, task], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence.split(";")[0]}`), ["name-breaks-code-style true classes[1] ShipParcelTask extends RetriedParcelTask, a class the change creates"]);
});

test("should report nothing when a class extends a type that is no class of the model or implements an interface the change creates", () => {
  // given
  const contract = { file: `${ORDERS}/ParcelRule.java`, kindWord: "interface", name: "ParcelRule", methods: [] };
  const failure = { file: `${ORDERS}/ParcelLostException.java`, kindWord: "class", name: "ParcelLostException", extends: ["RuntimeException"], methods: [] };
  const rule = { file: `${ORDERS}/HeavyParcelRule.java`, kindWord: "class", name: "HeavyParcelRule", implements: ["ParcelRule"], methods: [] };
  const model = createTheModel([contract, failure, rule], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing on a rule whose section the project overrides, and still report the other rules", () => {
  // given
  const overrides = [{ kind: "override", project: ".claude/rules/conventions/names.md", codeStyle: "code-style naming.md §10", says: "a check may be named in the negative form", rule: "narrower than the book" }];
  const model = createTheModel([createTheDesk([createTheMethod("hasNoParcel", { returns: "boolean" }), createTheMethod("listParcelsFor")])], "created", { conventions: { overrides } });

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence.split(" ")[0]), ["ParcelDesk#listParcelsFor"]);
});

const PARCEL_WEIGHT_FILE = `${ORDERS}/ParcelWeight.java`;

const createTheStaticMethod = (name, more = {}) => ({ visibility: "public", name, parameters: [{ name: "grams", type: "int" }], returns: "int", static: true, ...more });

const createTheWeightClass = (name, more = {}) => ({
  file: PARCEL_WEIGHT_FILE, kindWord: "class", name,
  fields: [{ name: "GRAMS_PER_KILOGRAM", type: "int" }],
  methods: [createTheStaticMethod(name.split(".").pop(), { visibility: "private", parameters: [], returns: undefined, static: undefined }), createTheStaticMethod("roundToKilograms"), createTheStaticMethod("checkShippableWeight")],
  ...more,
});

test("should report a defect when a Java class of static functions of a created file is named without Utils", () => {
  // given
  const model = createTheModel([createTheWeightClass("ParcelWeight")], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`), ["name-breaks-code-style false classes[0].name ParcelWeight holds only static functions and its name does not end in Utils; name it with its subject before the word Utils, such as PriceUtils, or, where it validates a domain object, give it instance methods, by code-style java.md §9"]);
});

test("should report a recheck case when a Java class of static functions of a modified file has no oldName and no current tree is given", () => {
  // given
  const model = createTheModel([createTheWeightClass("ParcelWeight")], "modified");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.sentence.split("; ").pop()}`), ["name-breaks-code-style true the name may stand in the current code, which the check did not read"]);
});

test("should report a defect when the current file of a modified class of static functions does not declare it", () => {
  // given
  const model = createTheModel([createTheWeightClass("ParcelWeight.WeightCheck")], "modified");
  const tree = createTheTree(new Map([[PARCEL_WEIGHT_FILE, "public final class ParcelWeight {\n  private final int grams;\n}\n"]]));

  // when
  const defects = findCodeStyleNameDefects(model, tree);

  // then
  assert.deepEqual(listCodes(defects), ["name-breaks-code-style false classes[0].name"]);
});

test("should report nothing when the current file of a modified class of static functions declares it", () => {
  // given
  const model = createTheModel([createTheWeightClass("ParcelWeight")], "modified");
  const tree = createTheTree(new Map([[PARCEL_WEIGHT_FILE, "public final class ParcelWeight {\n  public static int roundToKilograms(int grams) {\n    return grams / 1000;\n  }\n}\n"]]));

  // when
  const defects = findCodeStyleNameDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a Java class of static functions is named with Utils", () => {
  // given
  const model = createTheModel([createTheWeightClass("ParcelWeightUtils")], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the class has 1 instance method or a field that is no constant", () => {
  // given
  const withAnInstanceMethod = createTheWeightClass("ParcelWeight");
  withAnInstanceMethod.methods.push(createTheStaticMethod("readGrams", { parameters: [], static: false }));
  const withAField = createTheWeightClass("ParcelScale", { file: `${ORDERS}/ParcelScale.java`, fields: [{ name: "grams", type: "int" }] });
  const model = createTheModel([withAnInstanceMethod, withAField], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when an enum, a record or an interface holds only static methods", () => {
  // given
  const methods = [createTheStaticMethod("roundToKilograms")];
  const theEnum = { file: `${ORDERS}/ParcelSize.java`, kindWord: "enum", name: "ParcelSize", fields: [{ name: "SMALL" }], methods };
  const theRecord = { file: `${ORDERS}/ParcelLabel.java`, kindWord: "record", name: "ParcelLabel", fields: [], methods };
  const theInterface = { file: `${ORDERS}/ParcelRule.java`, kindWord: "interface", name: "ParcelRule", methods };
  const model = createTheModel([theEnum, theRecord, theInterface], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a TypeScript file holds only static functions", () => {
  // given
  const model = createTheModel([createTheWeightClass("ParcelWeight", { file: `${ORDERS}/ParcelWeight.ts` })], "created");

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the project overrides the rule of a class of static functions", () => {
  // given
  const overrides = [{ kind: "override", project: ".claude/rules/conventions/java.md", codeStyle: "code-style java.md §9", says: "a class of static functions is named for its subject alone", rule: "narrower than the book" }];
  const model = createTheModel([createTheWeightClass("ParcelWeight")], "created", { conventions: { overrides } });

  // when
  const defects = findCodeStyleNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});
