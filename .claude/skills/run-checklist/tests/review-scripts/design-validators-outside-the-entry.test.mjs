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
const { findValidatorOutsideTheEntryDefects } = await import(path.join(scripts, "check/ValidatorsOutsideTheEntry.mjs"));

const CART = "src/main/java/shop/cart";

const CHECK_OF_THE_LINE = "CartLineChecks#refuseTooManyPieces";

const createMethod = (name, parameterType, calls, returns = "void") => ({ visibility: "public", name, parameters: [{ name: "line", type: parameterType }], returns, ...(calls ? { calls } : {}) });

const createTheModel = ({ entryCalls, checkReturns = "void", checkRepresents = "work", callers = ["CartService#addLine"] } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: CART, kind: "modified", innerAbstractions: ["CartController", "CartService", "CartLineChecks", "ApiForCartLineChecks"].map(name => ({ name: `${name}.java`, kind: "modified" })) }],
  classes: [
    { file: `${CART}/CartController.java`, kindWord: "class", name: "CartController", methods: [createMethod("addLine", "CartLineRequest", entryCalls)] },
    { file: `${CART}/CartService.java`, kindWord: "class", name: "CartService", methods: [createMethod("addLine", "CartLine", [CHECK_OF_THE_LINE])] },
    { file: `${CART}/ApiForCartLineChecks.java`, kindWord: "interface", name: "ApiForCartLineChecks", methods: [createMethod("refuseTooManyPieces", "CartLine", undefined, checkReturns)] },
    { file: `${CART}/CartLineChecks.java`, kindWord: "class", name: "CartLineChecks", represents: checkRepresents, implements: ["ApiForCartLineChecks"], methods: [createMethod("refuseTooManyPieces", "CartLine", undefined, checkReturns)] },
  ],
  decisions: {
    owners: [{ decision: "a cart line holds at most 99 pieces", owner: "CartLineChecks", callers }],
    entries: [{ entry: "CartController#addLine", changed: true, reads: ["body quantity"], validates: [{ data: "quantity", check: "at most 99", at: CHECK_OF_THE_LINE }] }],
  },
});

const createTreeOfTheController = controllerText => {
  const repositoryRoot = createTemporaryFolder("validators-outside-the-entry-");
  fs.mkdirSync(path.join(repositoryRoot, CART), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, CART, "CartController.java"), controllerText);
  return readCurrentTree(repositoryRoot);
};

test("should ask again when the entry names its check and only a service calls it", () => {
  // given
  const model = createTheModel();

  // when
  const defects = findValidatorOutsideTheEntryDefects(model);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["validator-outside-the-entry true decisions.entries[0].validates[0].at"]);
  assert.match(defects[0].sentence, /^the entry CartController#addLine reads quantity from outside and names CartLineChecks#refuseTooManyPieces as its check, and the model shows no call of it from the entry, only from CartService#addLine inside the application.*move the check to the zone of the entry, onto its request type or into the class that takes the outside data, never behind the api, and take the call out of CartService#addLine once each entry that reaches it makes the check; answer under scriptCases only where the check tests a business state that the work reads, which is a business rule and no check of outside data$/);
});

test("should ask nothing when the entry calls the check itself or through its interface", () => {
  // given
  const models = [createTheModel({ entryCalls: [CHECK_OF_THE_LINE, "CartService#addLine"] }), createTheModel({ entryCalls: ["ApiForCartLineChecks#refuseTooManyPieces"] }), createTheModel({ callers: ["CartController#addLine"] })];

  // when
  const defects = models.flatMap(model => findValidatorOutsideTheEntryDefects(model));

  // then
  assert.deepEqual(defects, []);
});

test("should ask nothing when the method of validates returns a value or stands on a domain object", () => {
  // given
  const models = [createTheModel({ checkReturns: "CartLine" }), createTheModel({ checkRepresents: "domain object" })];

  // when
  const defects = models.flatMap(model => findValidatorOutsideTheEntryDefects(model));

  // then
  assert.deepEqual(defects, []);
});

test("should read the current file of an entry with no calls in the model", () => {
  // given
  const callingTree = createTreeOfTheController("class CartController {\n  void addLine(CartLineRequest line) { cartLineChecks.refuseTooManyPieces(line.toLine()); }\n}\n");
  const silentTree = createTreeOfTheController("class CartController {\n  void addLine(CartLineRequest line) { cartService.addLine(line.toLine()); }\n}\n");

  // when
  const counts = [callingTree, silentTree].map(tree => findValidatorOutsideTheEntryDefects(createTheModel(), tree).length);

  // then
  assert.deepEqual(counts, [0, 1]);
});
