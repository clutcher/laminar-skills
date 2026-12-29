import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findInputCheckBehindTheApiDefects } = await import(path.join(scripts, "check/InputChecksBehindTheApi.mjs"));

const ORDER = "src/main/java/shop/order/app";

const CHECK_OF_THE_NOTE = "OrderNoteChecks#refuseMalformedNote";

const createTheModel = ({ updateCalls = [CHECK_OF_THE_NOTE, "OrderRepository#save"], updateBody, checkReturns = "void", checkRepresents = "work", checkFields = [], implementsTheApi = true } = {}) => createDesignModel({
  version: 1,
  folders: [
    { path: `${ORDER}/api`, kind: "modified", innerAbstractions: [{ name: "ApiForOrderUpdate.java", kind: "modified" }] },
    { path: `${ORDER}/domain/services`, kind: "modified", innerAbstractions: ["OrderUpdateService", "OrderNoteChecks"].map(name => ({ name: `${name}.java`, kind: "modified" })) },
    { path: `${ORDER}/spi`, kind: "modified", innerAbstractions: [{ name: "OrderRepository.java", kind: "modified" }] },
  ],
  classes: [
    { file: `${ORDER}/api/ApiForOrderUpdate.java`, kindWord: "interface", name: "ApiForOrderUpdate", zone: "api", represents: "contract", methods: [{ visibility: "public", name: "updateNote", parameters: [{ name: "note", type: "String" }], returns: "void" }] },
    { file: `${ORDER}/domain/services/OrderUpdateService.java`, kindWord: "class", name: "OrderUpdateService", zone: "domain", represents: "work", implements: implementsTheApi ? ["ApiForOrderUpdate"] : [], methods: [{ visibility: "public", name: "updateNote", parameters: [{ name: "note", type: "String" }], returns: "void", calls: updateCalls, ...(updateBody ? { body: updateBody } : {}) }] },
    { file: `${ORDER}/domain/services/OrderNoteChecks.java`, kindWord: "class", name: "OrderNoteChecks", zone: "domain", represents: checkRepresents, fields: checkFields, methods: [{ visibility: "public", name: "refuseMalformedNote", parameters: [{ name: "note", type: "String" }], returns: checkReturns }] },
    { file: `${ORDER}/spi/OrderRepository.java`, kindWord: "interface", name: "OrderRepository", zone: "spi", represents: "contract", methods: [{ visibility: "public", name: "save", parameters: [{ name: "note", type: "String" }], returns: "void" }] },
  ],
  decisions: {},
});

test("should ask again when the first call of an api method is a check in the domain that reaches no stored state", () => {
  // given
  const model = createTheModel({ updateBody: "updateNote(note) {\n    orderNoteChecks.refuseMalformedNote(note);\n    orderRepository.save(note);\n}" });

  // when
  const defects = findInputCheckBehindTheApiDefects(model);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["input-check-behind-the-api true classes[1].methods[0]"]);
  assert.match(defects[0].sentence, /^OrderUpdateService#updateNote implements ApiForOrderUpdate#updateNote, and its first call is OrderNoteChecks#refuseMalformedNote, .* so move the check to each entry and take the call out of OrderUpdateService#updateNote; .*answer under scriptCases with that state$/);
});

test("should ask nothing when the check reads stored state through the spi", () => {
  // given
  const model = createTheModel({ checkFields: [{ name: "orderRepository", type: "OrderRepository" }] });

  // when
  const defects = findInputCheckBehindTheApiDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should ask nothing when the body of the api method calls another method before the check", () => {
  // given
  const model = createTheModel({ updateBody: "updateNote(note) {\n    Order order = loadOpenOrder();\n    orderNoteChecks.refuseMalformedNote(note);\n    orderRepository.save(note);\n}" });

  // when
  const defects = findInputCheckBehindTheApiDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should ask nothing when the first call returns a value, stands on a domain object, or the class implements no api", () => {
  // given
  const models = [createTheModel({ checkReturns: "String" }), createTheModel({ checkRepresents: "domain object" }), createTheModel({ implementsTheApi: false }), createTheModel({ updateCalls: ["OrderRepository#save", CHECK_OF_THE_NOTE] })];

  // when
  const defects = models.flatMap(model => findInputCheckBehindTheApiDefects(model));

  // then
  assert.deepEqual(defects, []);
});
