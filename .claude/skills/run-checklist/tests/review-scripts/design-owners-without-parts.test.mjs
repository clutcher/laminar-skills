import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findOwnerWithoutPartsDefects } = await import(path.join(scripts, "check/OwnersWithoutParts.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const ORDERS = "src/shop/orders/domain";

const CANCEL_ORDER = "Order#cancel";

const REFUSE_A_SHIPPED_ORDER = "an order that has shipped cannot be cancelled";

const REFUSE_A_LATE_CANCEL = "an order cannot be cancelled more than 14 days after it was placed";

const createTheOrder = (cancelMethod, { kindWord = "class", extraMethods = [] } = {}) => ({
  file: `${ORDERS}/Order.java`,
  kindWord,
  name: "Order",
  exposed: true,
  fields: [{ name: "status", type: "OrderStatus" }, { name: "placedOn", type: "LocalDate" }],
  methods: [{ visibility: "public", name: "cancel", parameters: [{ name: "today", type: "LocalDate" }], returns: "Order", ...cancelMethod }, ...extraMethods],
});

const createTheOwners = decisions => decisions.map(decision => ({ decision, owner: CANCEL_ORDER, callers: ["CancelOrderUseCase#cancelOrder"] }));

const createTheModel = (order, { decisions = [REFUSE_A_SHIPPED_ORDER, REFUSE_A_LATE_CANCEL], innerAbstractionKind = "modified", scriptCases = [] } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: ORDERS, kind: "modified", innerAbstractions: [{ name: "Order.java", kind: innerAbstractionKind }] }],
  classes: [order],
  decisions: { owners: createTheOwners(decisions), scriptCases },
});

const CHECK_THE_CANCEL_WINDOW = { visibility: "private", name: "checkCancelWindow", parameters: [{ name: "today", type: "LocalDate" }], returns: "void" };

test("should report a recheck case when a method owns 2 decisions and has no body and names no private part", () => {
  // given
  const model = createTheModel(createTheOrder({}));

  // when
  const defects = findOwnerWithoutPartsDefects(model);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["owner-of-decisions-without-parts true classes[0].methods[0]"]);
  assert.equal(defects[0].sentence, `Order#cancel owns 2 decisions of decisions.owners, "${REFUSE_A_SHIPPED_ORDER}", "${REFUSE_A_LATE_CANCEL}", and has no body and names no private part in uses, so no judge of the shape check reads how it makes them, because the shape check judges a method only where it holds a body; name its parts in uses and write its body as the calls in order, or answer under scriptCases with the reason it needs neither`);
});

test("should report no case when the method owns only 1 decision", () => {
  // given
  const model = createTheModel(createTheOrder({}), { decisions: [REFUSE_A_SHIPPED_ORDER] });

  // when
  const defects = findOwnerWithoutPartsDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the method names a private part in uses", () => {
  // given
  const order = createTheOrder({ uses: ["status", "checkCancelWindow"] }, { extraMethods: [CHECK_THE_CANCEL_WINDOW] });

  // when
  const defects = findOwnerWithoutPartsDefects(createTheModel(order));

  // then
  assert.deepEqual(defects, []);
});

test("should report the case when the method uses only fields", () => {
  // given
  const order = createTheOrder({ uses: ["status", "placedOn"] });

  // when
  const defects = findOwnerWithoutPartsDefects(createTheModel(order));

  // then
  assert.equal(defects.length, 1);
});

test("should report no case when the method holds a body", () => {
  // given
  const order = createTheOrder({ body: "checkNotShipped();\ncheckCancelWindow(today);\nreturn withStatus(OrderStatus.CANCELLED);" });

  // when
  const defects = findOwnerWithoutPartsDefects(createTheModel(order));

  // then
  assert.deepEqual(defects, []);
});

test("should read only a method the change writes outside an interface", () => {
  // when
  const unchangedFile = findOwnerWithoutPartsDefects(createTheModel(createTheOrder({}), { innerAbstractionKind: "unchanged" }));
  const unchangedMethod = findOwnerWithoutPartsDefects(createTheModel(createTheOrder({ unchanged: true })));
  const interfaceMethod = findOwnerWithoutPartsDefects(createTheModel(createTheOrder({}, { kindWord: "interface" })));
  const writtenMethod = findOwnerWithoutPartsDefects(createTheModel(createTheOrder({})));

  // then
  assert.deepEqual(unchangedFile, []);
  assert.deepEqual(unchangedMethod, []);
  assert.deepEqual(interfaceMethod, []);
  assert.equal(writtenMethod.length, 1);
});

test("should print the recheck line in the design check and clear it by any reason under scriptCases", () => {
  // given
  const order = createTheOrder({});
  const sentence = findOwnerWithoutPartsDefects(createTheModel(order))[0].sentence;
  const scriptCase = { code: "owner-of-decisions-without-parts", name: CANCEL_ORDER, text: sentence, reason: "both refusals are 1 guard each on the state of the order, and the method holds nothing else" };

  // when
  const unanswered = checkDesignModel(createTheModel(order));
  const answered = checkDesignModel(createTheModel(order, { scriptCases: [scriptCase] }));

  // then
  const lineOf = result => result.defects.find(defect => defect.code === "owner-of-decisions-without-parts");
  assert.equal(lineOf(unanswered).foundWrong, false);
  assert.equal(lineOf(answered).foundWrong, true);
});
