import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findStaticFunctionOwnerDefects } = await import(path.join(scripts, "check/StaticFunctionOwners.mjs"));

const MODEL_FOLDER = "src/main/java/shop/catalog/domain/model";

const COLUMN_FIT = "a product text longer than its column refuses the product";

const THROWING_BODY = "if (text.length() > columnLength) {\n    throw new InvalidProductException(subject + \" is too long\");\n}";

const createTheRequireMethod = (extra = {}) => ({ visibility: "public", static: true, name: "requireColumnFit", parameters: [{ name: "subject", type: "String" }, { name: "text", type: "String" }, { name: "columnLength", type: "int" }], returns: "void", body: THROWING_BODY, ...extra });

const createTheTextClass = (methods, extra = {}) => ({ file: `${MODEL_FOLDER}/StorableTextUtils.java`, kindWord: "class", name: "StorableTextUtils", fields: [], methods, ...extra });

const createTheModel = (theClass, owner = "StorableTextUtils#requireColumnFit") => createDesignModel({
  version: 1,
  folders: [{ path: MODEL_FOLDER, kind: "modified", innerAbstractions: [{ name: "StorableTextUtils.java", kind: "created" }] }],
  classes: [theClass],
  decisions: { owners: [{ decision: COLUMN_FIT, owner }] },
});

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when the owner of a refusing check is a method of a class of static functions", () => {
  // given
  const model = createTheModel(createTheTextClass([createTheRequireMethod()]));

  // when
  const defects = findStaticFunctionOwnerDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["owner-in-a-class-of-static-functions true"]);
  assert.equal(defects[0].path, "classes[0].methods[0]");
  assert.equal(defects[0].sentence, `StorableTextUtils#requireColumnFit owns "${COLUMN_FIT}" and refuses a value, but StorableTextUtils holds only static functions; give the check to a class of work whose method takes the domain object, such as a validator, and list under callers every path that stores the object`);
});

test("should report a recheck case when the owner refuses through a static method of its class that it uses", () => {
  // given
  const findProblem = createTheRequireMethod({ name: "requireNoProblem", parameters: [{ name: "problem", type: "String" }] });
  const owner = createTheRequireMethod({ body: "requireNoProblem(findProblem(subject, text, columnLength));", uses: ["requireNoProblem"] });
  const model = createTheModel(createTheTextClass([owner, findProblem]));

  // when
  const defects = findStaticFunctionOwnerDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["owner-in-a-class-of-static-functions true"]);
});

test("should report no case when the class of static functions refuses nothing", () => {
  // given
  const formatter = createTheRequireMethod({ name: "formatPrice", returns: "String", body: "return String.format(\"%.2f\", amount);" });
  const model = createTheModel(createTheTextClass([formatter], { name: "PriceUtils", file: `${MODEL_FOLDER}/PriceUtils.java` }), "PriceUtils#formatPrice");

  // when
  const defects = findStaticFunctionOwnerDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the owner is a validator with an instance method", () => {
  // given
  const validate = createTheRequireMethod({ static: false, name: "validate", parameters: [{ name: "product", type: "Product" }] });
  const model = createTheModel(createTheTextClass([validate], { name: "ProductValidator", file: `${MODEL_FOLDER}/ProductValidator.java` }), "ProductValidator#validate");

  // when
  const defects = findStaticFunctionOwnerDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the class of static functions holds a field that is no constant", () => {
  // given
  const model = createTheModel(createTheTextClass([createTheRequireMethod()], { fields: [{ name: "columnLengths", type: "Map<String, Integer>" }] }));

  // when
  const defects = findStaticFunctionOwnerDefects(model);

  // then
  assert.deepEqual(defects, []);
});
