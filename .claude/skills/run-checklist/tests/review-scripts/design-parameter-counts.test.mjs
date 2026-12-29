import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { findParameterCountDefects } = await import(path.join(scripts, "check/ParameterCounts.mjs"));

const PARCELS = "src/main/java/parcels";

const PARCEL_FILE = `${PARCELS}/ParcelShelf.java`;

const ASKED_CASE = "method-takes-more-than-4-parameters true classes[0].methods[0].parameters";

const createParameters = count => Array.from({ length: count }, (unused, at) => ({ name: `value${at}`, type: "String" }));

const createTheMethod = (name, parameterCount, more = {}) => ({ visibility: "private", name, parameters: createParameters(parameterCount), returns: "void", ...more });

const createTheModel = (methods, more = {}, kind = "created") => createDesignModel({
  version: 1,
  folders: [{ path: PARCELS, kind: "modified", innerAbstractions: [{ name: "ParcelShelf.java", kind }] }],
  classes: [{ file: PARCEL_FILE, kindWord: "class", name: "ParcelShelf", methods, ...more }],
  decisions: {},
});

const writeTheTree = text => {
  const repositoryRoot = createTemporaryFolder("parameter-counts-");
  fs.mkdirSync(path.join(repositoryRoot, PARCELS), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, PARCEL_FILE), text);
  return readCurrentTree(repositoryRoot);
};

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`);

test("should ask with the 2 ways out when a method of a created class takes 5 parameters and no call proves its inputs related", () => {
  // given
  const model = createTheModel([createTheMethod("placeParcel", 5)]);

  // when
  const defects = findParameterCountDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), [ASKED_CASE]);
  assert.match(defects[0].sentence, /^ParcelShelf#placeParcel takes 5 parameters, and the limit is 4 or fewer, by code-style methods\.md §12; group the values that travel together into 1 type with a name and pass that type, or move the method into the type that holds most of its values;/);
});

test("should ask when a static factory of a record takes 5 parameters", () => {
  // given
  const model = createTheModel([createTheMethod("createRefused", 5, { static: true, returns: "ParcelShelf" })], { kindWord: "record" });

  // when
  const defects = findParameterCountDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), [ASKED_CASE]);
});

test("should not report a method with 4 parameters, a constructor with no body or a method of the config zone", () => {
  // given
  const model = createTheModel([createTheMethod("placeParcel", 4), createTheMethod("ParcelShelf", 6)]);
  const configModel = createTheModel([createTheMethod("placeParcel", 6)], { zone: "config" });

  // when
  const defects = [...findParameterCountDefects(model, null), ...findParameterCountDefects(configModel, null)];

  // then
  assert.deepEqual(defects, []);
});

test("should not report a constructor that only stores and checks its values", () => {
  // given
  const body = "public ParcelShelf(String value0) {\n  // the shelf keeps its values\n  super(value0);\n  this.value1 = Objects.requireNonNull(value1);\n  if (value2.isBlank()) {\n    throw new IllegalArgumentException(value2);\n  }\n  this.value2 = value2;\n}";
  const model = createTheModel([createTheMethod("ParcelShelf", 5, { body })]);

  // when
  const defects = findParameterCountDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a constructor that does more than store and check its values", () => {
  // given
  const model = createTheModel([createTheMethod("ParcelShelf", 5, { body: "this.value0 = value0;\nshelfRegistry.register(this);" })]);

  // when
  const defects = findParameterCountDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), [ASKED_CASE]);
});

test("should not report a method that is marked unchanged or that a project override clears", () => {
  // given
  const unchangedModel = createTheModel([createTheMethod("placeParcel", 5, { unchanged: true })], {}, "modified");
  const overriddenModel = createTheModel([createTheMethod("placeParcel", 5)]);
  overriddenModel.decisions.conventions = { overrides: [{ kind: "override", codeStyle: "code-style methods.md §12" }] };

  // when
  const defects = [...findParameterCountDefects(unchangedModel, null), ...findParameterCountDefects(overriddenModel, null)];

  // then
  assert.deepEqual(defects, []);
});

test("should report a method of the current tree only where the change gives it a new signature", () => {
  // given
  const tree = writeTheTree("public class ParcelShelf {\n  void putParcel(String value0, String value1, String value2, String value3, String value4) { }\n  void moveParcel(String value0) { }\n}\n");
  const renamedModel = createTheModel([createTheMethod("placeParcel", 5, { oldName: "putParcel" })], {}, "modified");
  const widenedModel = createTheModel([createTheMethod("moveParcel", 5)], {}, "modified");

  // when
  const defectsOfTheRename = findParameterCountDefects(renamedModel, tree);
  const defectsOfTheNewSignature = findParameterCountDefects(widenedModel, tree);

  // then
  assert.deepEqual(defectsOfTheRename, []);
  assert.deepEqual(listCodes(defectsOfTheNewSignature), [ASKED_CASE]);
});

const answerTheCase = (model, answer) => {
  const [defect] = findParameterCountDefects(model, null);
  model.decisions.scriptCases = [{ code: defect.code, name: "ParcelShelf#placeParcel", text: defect.sentence, ...answer }];
  return checkDesignModel(model).defects.filter(checked => checked.code === defect.code).map(checked => [checked.recheck, checked.foundWrong === true]);
};

test("should ask about a method of a class with a library supertype and take only an answer that names the library type", () => {
  // given
  const createTheLibraryModel = () => createTheModel([createTheMethod("placeParcel", 5)], { implements: ["ShelfListener<Parcel>"] });

  // when
  const codes = listCodes(findParameterCountDefects(createTheLibraryModel(), null));
  const marksWithNoType = answerTheCase(createTheLibraryModel(), { reason: "The library dictates it." });
  const marksWithTheType = answerTheCase(createTheLibraryModel(), { reason: "ShelfListener declares placeParcel with these 5 parameters." });

  // then
  assert.deepEqual(codes, [ASKED_CASE]);
  assert.deepEqual(marksWithNoType, [[true, false]]);
  assert.deepEqual(marksWithTheType, [[true, true]]);
});

test("should keep the case open when the answer gives only a reason that names every parameter", () => {
  // given
  const reason = "value0, value1, value2, value3 and value4 come from 5 separate sources, and no grouping can name them.";

  // when
  const marks = answerTheCase(createTheModel([createTheMethod("placeParcel", 5)]), { reason });

  // then
  assert.deepEqual(marks, [[true, false]]);
});

const createUnrelatedInputs = things => things.map((belongsTo, at) => ({ parameter: `value${at}`, belongsTo }));

test("should clear the case when unrelatedInputs names another thing for each parameter", () => {
  // given
  const unrelatedInputs = createUnrelatedInputs(["the parcel", "the shelf", "the courier", "the clock of the depot", "the printer"]);

  // when
  const marks = answerTheCase(createTheModel([createTheMethod("placeParcel", 5)]), { reason: "No 2 inputs belong to 1 thing.", unrelatedInputs });

  // then
  assert.deepEqual(marks, [[true, true]]);
});

test("should keep the case open when unrelatedInputs repeats a thing or leaves out a parameter", () => {
  // given
  const repeatedThing = createUnrelatedInputs(["the parcel", "The  parcel", "the courier", "the clock of the depot", "the printer"]);
  const missingParameter = createUnrelatedInputs(["the parcel", "the shelf", "the courier", "the clock of the depot"]);

  // when
  const marks = [repeatedThing, missingParameter].flatMap(unrelatedInputs => answerTheCase(createTheModel([createTheMethod("placeParcel", 5)]), { reason: "No 2 inputs belong to 1 thing.", unrelatedInputs }));

  // then
  assert.deepEqual(marks, [[true, false], [true, false]]);
});

test("should keep the defect open when a caller reads 2 of the inputs from 1 object", () => {
  // given
  const caller = createTheMethod("storeParcel", 1, { parameters: [{ name: "parcel", type: "Parcel" }], body: "placeParcel(parcel.id(), parcel.weight(), courier, clock, printer);" });
  const model = createTheModel([createTheMethod("placeParcel", 5), caller]);
  const unrelatedInputs = createUnrelatedInputs(["the parcel", "the scale", "the courier", "the clock of the depot", "the printer"]);

  // when
  const marks = answerTheCase(model, { reason: "No 2 inputs belong to 1 thing.", unrelatedInputs });

  // then
  assert.deepEqual(marks, [[false, false]]);
  assert.match(findParameterCountDefects(model, null)[0].sentence, /; ParcelShelf#storeParcel reads value0 and value1 from parcel, so the inputs are related and no answer clears this line$/);
});

const createTheCallerClass = (body, more = {}) => ({ file: `${PARCELS}/ParcelDesk.java`, kindWord: "class", name: "ParcelDesk", methods: [{ visibility: "public", name: "storeParcel", parameters: [{ name: "parcel", type: "Parcel" }], returns: "void", body }], ...more });

const listRecheckMarksWithACaller = (callerClass, otherClasses = []) => {
  const model = createDesignModel({
    version: 1,
    folders: [{ path: PARCELS, kind: "modified", innerAbstractions: [{ name: "ParcelShelf.java", kind: "created" }, { name: "ParcelDesk.java", kind: "created" }, { name: "Defaults.java", kind: "created" }] }],
    classes: [{ file: PARCEL_FILE, kindWord: "class", name: "ParcelShelf", methods: [createTheMethod("place", 5, { visibility: "public" })] }, callerClass, ...otherClasses],
    decisions: {},
  });
  return findParameterCountDefects(model, null).map(defect => defect.recheck);
};

test("should ask when a method of the same name on another object reads its values from 1 object", () => {
  // given
  const fields = [{ name: "parcelTable", type: "ParcelTable" }];
  const callerClass = createTheCallerClass("parcelTable.place(parcel.id(), parcel.weight(), courier, clock, printer);", { fields });

  // when
  const marks = listRecheckMarksWithACaller(callerClass);

  // then
  assert.deepEqual(marks, [true]);
});

test("should ask when the type of the receiver is not declared", () => {
  // given
  const callerClass = createTheCallerClass("var shelf = findShelf();\nshelf.place(parcel.id(), parcel.weight(), courier, clock, printer);");

  // when
  const marks = listRecheckMarksWithACaller(callerClass);

  // then
  assert.deepEqual(marks, [true]);
});

test("should ask when 2 inputs are constants of 1 class", () => {
  // given
  const fields = [{ name: "parcelShelf", type: "ParcelShelf" }];
  const callerClass = createTheCallerClass("parcelShelf.place(Defaults.CURRENCY, Defaults.LANGUAGE, courier, clock, printer);", { fields });
  const defaultsClass = { file: `${PARCELS}/Defaults.java`, kindWord: "class", name: "Defaults", fields: [{ name: "CURRENCY", type: "String" }, { name: "LANGUAGE", type: "String" }], methods: [] };

  // when
  const marks = listRecheckMarksWithACaller(callerClass, [defaultsClass]);

  // then
  assert.deepEqual(marks, [true]);
});

test("should report a defect that no answer clears when a field, a parameter or a local of the class is called with 2 values of 1 object", () => {
  // given
  const call = "parcelShelf.place(parcel.id(), parcel.weight(), courier, clock, printer);";
  const fieldCaller = createTheCallerClass(call, { fields: [{ name: "parcelShelf", type: "ParcelShelf" }] });
  const localCaller = createTheCallerClass(`ParcelShelf parcelShelf = findShelf();\n${call}`);

  // when
  const marks = [fieldCaller, localCaller].flatMap(callerClass => listRecheckMarksWithACaller(callerClass));

  // then
  assert.deepEqual(marks, [false, false]);
});

test("should not report a constructor that copies its values or checks them in a loop", () => {
  // given
  const bodies = [
    "this.value0 = new ArrayList<>(value0);\nthis.value1 = Collections.unmodifiableList(new ArrayList<>(value1));\nthis.value2 = List.copyOf(value2);",
    "for (String value : value0) {\n  if (value.isBlank()) {\n    throw new IllegalArgumentException(value);\n  }\n}\nthis.value0 = value0;",
    "Set<String> seenValues = new HashSet<>();\nfor (String value : value0) {\n  if (!seenValues.add(value)) {\n    throw new IllegalArgumentException(value);\n  }\n}",
  ];

  // when
  const defects = bodies.flatMap(body => findParameterCountDefects(createTheModel([createTheMethod("ParcelShelf", 5, { body })]), null));

  // then
  assert.deepEqual(defects, []);
});

test("should report a constructor that builds its own collaborator or works in a loop", () => {
  // given
  const bodies = ["this.value0 = new ParcelPrinter(value0);", "for (String value : value0) {\n  shelfRegistry.register(value);\n}"];

  // when
  const defects = bodies.flatMap(body => findParameterCountDefects(createTheModel([createTheMethod("ParcelShelf", 5, { body })]), null));

  // then
  assert.equal(defects.length, 2);
});
