import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readZoneOrder } = await import(path.join(scripts, "check/ZoneOrder.mjs"));
const { findRequestAndResultTypeDefects } = await import(path.join(scripts, "check/RequestAndResultTypes.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

// The in and out folders make src/shop/order a module, and its app folder holds the api, spi and domain folders of the backend layout.
const ORDER = "src/shop/order";

const API = `${ORDER}/app/api`;

const SPI = `${ORDER}/app/spi`;

const DOMAIN_MODEL = `${ORDER}/app/domain/model`;

const createAClass = (folder, name, zone, represents, extra = {}) => ({ file: `${folder}/${name.split(".")[0]}.java`, kindWord: "record", name, zone, exposed: true, represents, fields: [], methods: [], ...extra });

const createAnInterface = (folder, name, zone, methods) => createAClass(folder, name, zone, "contract", { kindWord: "interface", methods });

const createAMethod = (name, returns, parameterType = "String") => ({ visibility: "public", name, parameters: [{ name: "given", type: parameterType }], returns });

const ORDER_PLACING_API = createAnInterface(API, "ApiForOrderPlacing", "api", [createAMethod("placeOrder", "PlacedOrder", "PlaceOrderRequest")]);

const PLACE_ORDER_REQUEST = createAClass(API, "PlaceOrderRequest", "api", "carrier");

const PLACED_ORDER = createAClass(API, "PlacedOrder", "api", "carrier");

const REFUNDS = createAnInterface(SPI, "PaymentRefunds", "spi", [createAMethod("refundPayment", "RefundResult")]);

const REFUND_RESULT = createAClass(DOMAIN_MODEL, "RefundResult", "domain", "carrier");

const IN_AND_OUT_CLASSES = [
  createAClass(`${ORDER}/in/web`, "OrderController", "in", "translator", { kindWord: "class" }),
  createAClass(`${ORDER}/out/payment`, "PaymentRefundsUsingGateway", "out", "translator", { kindWord: "class", implements: ["PaymentRefunds"] }),
];

const createTheModel = (classes, kindOfFileMap = new Map(), decisions = {}) => {
  const folders = [...new Set(classes.map(theClass => path.posix.dirname(theClass.file)))].map(folder => ({
    path: folder,
    kind: "modified",
    innerAbstractions: [...new Set(classes.filter(theClass => path.posix.dirname(theClass.file) === folder).map(theClass => theClass.file))]
      .map(file => ({ name: path.posix.basename(file), kind: kindOfFileMap.get(file) || "created" })),
  }));
  return createDesignModel({ version: 1, folders, classes, decisions: { conventions: { folder: ".claude/rules/conventions", found: false, files: [], zoneOrder: "default" }, exits: [], scriptCases: [], ...decisions } });
};

const findTheDefects = (model, currentTree = null) => findRequestAndResultTypeDefects(model, readZoneOrder("default", null, model.listScopeFolderPaths()), currentTree);

const listNames = (model, defects) => defects.map(defect => `${defect.code} ${defect.recheck} ${model.classes.find(theClass => defect.path === model.getClassPath(theClass)).name}`);

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  holdsTheFile: file => textOfFileMap.has(file),
  listFilesUnder: folder => [...textOfFileMap.keys()].filter(file => file.startsWith(`${folder}/`)),
  readFileText: file => textOfFileMap.get(file) ?? null,
});

test("should report a recheck case when a carrier of an spi method stands apart from every other request and result type of its module", () => {
  // given
  const model = createTheModel([ORDER_PLACING_API, PLACE_ORDER_REQUEST, PLACED_ORDER, REFUNDS, REFUND_RESULT, ...IN_AND_OUT_CLASSES]);

  // when
  const defects = findTheDefects(model);

  // then
  assert.deepEqual(listNames(model, defects), ["request-or-result-type-apart true RefundResult"]);
  assert.equal(defects[0].sentence, "RefundResult is a carrier that an api or spi method takes or returns, and it stands in src/shop/order/app/domain/model, apart from every other request and result type of its module: PlaceOrderRequest in src/shop/order/app/api (the model), PlacedOrder in src/shop/order/app/api (the model); the project conventions choose 1 place for the request and result types of the api and spi interfaces, and every module uses it (code-style modules.md section 3): move RefundResult to the place its module uses, or answer under scriptCases with the convention that chooses this place");
});

test("should report no case when another request or result type of the module shares the folder of the carrier, whichever folder that is", () => {
  // given
  const beside = createTheModel([ORDER_PLACING_API, PLACE_ORDER_REQUEST, REFUNDS, createAClass(API, "RefundResult", "api", "carrier"), ...IN_AND_OUT_CLASSES]);
  const inTheDomainModel = createTheModel([ORDER_PLACING_API, createAClass(DOMAIN_MODEL, "PlaceOrderRequest", "domain", "carrier"), REFUNDS, REFUND_RESULT, ...IN_AND_OUT_CLASSES]);

  // when
  const besideDefects = findTheDefects(beside);
  const inTheDomainModelDefects = findTheDefects(inTheDomainModel);

  // then
  assert.deepEqual(besideDefects, []);
  assert.deepEqual(inTheDomainModelDefects, []);
});

test("should report no case when the module holds no other request or result type", () => {
  // when
  const defects = findTheDefects(createTheModel([REFUNDS, REFUND_RESULT, ...IN_AND_OUT_CLASSES]));

  // then
  assert.deepEqual(defects, []);
});

test("should read only a carrier of a changed file that an api or spi method takes or returns", () => {
  // given
  const notOfTheBoundary = createAClass(DOMAIN_MODEL, "RefundNote", "domain", "carrier");
  const domainObject = createAClass(DOMAIN_MODEL, "Refund", "domain", "domain object", { madeWhen: "a customer cancels an order" });
  const refunds = createAnInterface(SPI, "PaymentRefunds", "spi", [createAMethod("refundPayment", "Refund")]);
  const unchanged = createTheModel([ORDER_PLACING_API, PLACE_ORDER_REQUEST, PLACED_ORDER, REFUNDS, REFUND_RESULT, ...IN_AND_OUT_CLASSES], new Map([[REFUND_RESULT.file, "unchanged"]]));

  // when
  const notOfTheBoundaryDefects = findTheDefects(createTheModel([ORDER_PLACING_API, PLACE_ORDER_REQUEST, notOfTheBoundary, ...IN_AND_OUT_CLASSES]));
  const domainObjectDefects = findTheDefects(createTheModel([ORDER_PLACING_API, PLACE_ORDER_REQUEST, refunds, domainObject, ...IN_AND_OUT_CLASSES]));
  const unchangedDefects = findTheDefects(unchanged);

  // then
  assert.deepEqual(notOfTheBoundaryDefects, []);
  assert.deepEqual(domainObjectDefects, []);
  assert.deepEqual(unchangedDefects, []);
});

test("should read a carrier nested in a class of a modified file", () => {
  // given
  const order = createAClass(DOMAIN_MODEL, "Order", "domain", "domain object", { kindWord: "class", madeWhen: "a customer places an order" });
  const cancellation = createAClass(DOMAIN_MODEL, "Order.Cancellation", "domain", "carrier");
  const cancellingApi = createAnInterface(API, "ApiForOrderCancelling", "api", [createAMethod("cancelOrder", "Order.Cancellation")]);
  const model = createTheModel([ORDER_PLACING_API, PLACE_ORDER_REQUEST, cancellingApi, order, cancellation, ...IN_AND_OUT_CLASSES], new Map([[order.file, "modified"]]));

  // when
  const defects = findTheDefects(model);

  // then
  assert.deepEqual(listNames(model, defects), ["request-or-result-type-apart true Order.Cancellation"]);
});

test("should not count a request or result type of another module", () => {
  // given
  const otherModuleRequest = createAClass("src/shop/billing/app/api", "InvoiceRequest", "api", "carrier");
  const otherModuleApi = createAnInterface("src/shop/billing/app/api", "ApiForInvoicing", "api", [createAMethod("writeInvoice", "String", "InvoiceRequest")]);
  const billingIn = createAClass("src/shop/billing/in/web", "InvoiceController", "in", "translator", { kindWord: "class" });

  // when
  const defects = findTheDefects(createTheModel([otherModuleApi, otherModuleRequest, billingIn, REFUNDS, REFUND_RESULT, ...IN_AND_OUT_CLASSES]));

  // then
  assert.deepEqual(defects, []);
});

test("should count with --repo each type of the api and spi folders of the current tree, apart from its interfaces, its failure types and the files the model removes", () => {
  // given
  const model = createTheModel([REFUNDS, REFUND_RESULT, ...IN_AND_OUT_CLASSES, createAClass(API, "OldOrderView", "api", "carrier")], new Map([[`${API}/OldOrderView.java`, "removed"]]));
  const tree = createTheTree(new Map([
    [`${API}/ApiForOrderSearch.java`, "public interface ApiForOrderSearch {\n  OrderSummary findOrder(String orderId);\n}\n"],
    [`${API}/OrderSummary.java`, "public record OrderSummary(String orderId, long totalCents) {\n  public record Line(String sku) {}\n}\n"],
    [`${API}/OrderNotFoundException.java`, "public class OrderNotFoundException extends RuntimeException {}\n"],
    [`${API}/OldOrderView.java`, "public record OldOrderView(String orderId) {}\n"],
    [`${ORDER}/in/api/OrderWebRequest.java`, "public record OrderWebRequest(String orderId) {}\n"],
    [`${DOMAIN_MODEL}/Order.java`, "public class Order {}\n"],
  ]));

  // when
  const withTheTree = findTheDefects(model, tree);
  const withoutTheTree = findTheDefects(model);

  // then
  assert.deepEqual(withoutTheTree, []);
  assert.deepEqual(listNames(model, withTheTree), ["request-or-result-type-apart true RefundResult"]);
  assert.match(withTheTree[0].sentence, /apart from every other request and result type of its module: OrderSummary in src\/shop\/order\/app\/api \(the current tree\); /);
});

test("should print the recheck line in the design check and clear it by any reason under scriptCases", () => {
  // given
  const classes = [ORDER_PLACING_API, PLACE_ORDER_REQUEST, PLACED_ORDER, REFUNDS, REFUND_RESULT, ...IN_AND_OUT_CLASSES];
  const sentence = findTheDefects(createTheModel(classes))[0].sentence;
  const scriptCase = { code: "request-or-result-type-apart", name: "RefundResult", text: sentence, reason: "project convention: the conventions file puts every result type of an spi into the domain model folder" };

  // when
  const unanswered = checkDesignModel(createTheModel(classes));
  const answered = checkDesignModel(createTheModel(classes, new Map(), { scriptCases: [scriptCase] }));

  // then
  const lineOf = result => result.defects.find(defect => defect.code === "request-or-result-type-apart");
  assert.equal(lineOf(unanswered).foundWrong, false);
  assert.equal(lineOf(answered).foundWrong, true);
});
