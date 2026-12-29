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
const { findLostTextOfBodyDefects, listKeptTestLinesOfTheLostTexts } = await import(path.join(scripts, "check/LostTextsOfBodies.mjs"));
const { writeAnswerCheckInput } = await import(path.join(scripts, "answer/AnswerCheckInput.mjs"));

const ORDERS = "src/main/java/shop/orders";

const ORDER_DESK_FILE = `${ORDERS}/OrderDesk.java`;

const CANCEL_WITH_A_LOCAL_TEXT = `
        Order order = orders.find(orderId);
        String refusal = "a shipped order cannot be cancelled, asked " + orderId;
        if (order.isShipped()) throw new IllegalStateException(refusal);
        return orders.cancel(order);`;

const ORDER_DESK_TEST_FILE = "src/test/java/shop/orders/OrderDeskTest.java";

const ORDER_DESK_TEST = `public class OrderDeskTest {
    @Test
    void shouldRefuseShippedOrder() {
        assertThatThrownBy(() -> orderDesk.cancelOrder("A-7"))
            .hasMessage("a shipped order cannot be cancelled, asked A-7");
    }
}
`;

const createTree = ({ file = ORDER_DESK_FILE, className = "OrderDesk", treeBody = CANCEL_WITH_A_LOCAL_TEXT, testText = null } = {}) => {
  const repositoryRoot = createTemporaryFolder("lost-texts-of-bodies-");
  if (testText) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, ORDER_DESK_TEST_FILE)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, ORDER_DESK_TEST_FILE), testText);
  }
  fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, file), `public class ${className} {\n    public Order cancelOrder(String orderId) {${treeBody}\n    }\n}\n`);
  return readCurrentTree(repositoryRoot);
};

const createTheModel = (body, { file = ORDER_DESK_FILE, className = "OrderDesk", otherMethods = [], otherClasses = [], decisions = {} } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: path.posix.dirname(file), kind: "modified", innerAbstractions: [{ name: path.posix.basename(file), kind: "modified" }] }],
  classes: [{ file, kindWord: "class", name: className, methods: [{ visibility: "public", name: "cancelOrder", parameters: [{ name: "orderId", type: "String" }], returns: "Order", body }, ...otherMethods] }, ...otherClasses],
  decisions,
});

const BODY_WITH_NO_TEXT = "return orders.cancel(orders.find(orderId));";

test("should report a recheck case when the body of the model drops the failure whose text the tree holds in a local", () => {
  // given
  const model = createTheModel(BODY_WITH_NO_TEXT);

  // when
  const defects = findLostTextOfBodyDefects(model, createTree());

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["body-loses-a-text true classes[0].methods[0]"]);
  assert.match(defects[0].sentence, /^OrderDesk#cancelOrder lost the failure text "a shipped order cannot be cancelled asked" in the body that the model gives for it.*; keep the text in a body of the model, or answer under scriptCases with the method that now gives this failure in other words, or with why the case cannot be reached/);
});

test("should report nothing when the model keeps the text, says it in other words or gives no body", () => {
  // given
  const keepingBody = "String refusal = \"a shipped order cannot be cancelled, asked \" + orderId;\nthrow new IllegalStateException(refusal);";
  const rewordingBody = "if (orders.isShipped(orderId)) throw new IllegalStateException(\"order \" + orderId + \" is on its way\");\nreturn orders.cancel(orderId);";

  // when
  const defects = [keepingBody, rewordingBody, undefined].flatMap(body => findLostTextOfBodyDefects(createTheModel(body), createTree()));

  // then
  assert.deepEqual(defects, []);
});

test("should not read a plain literal or a log text as a failure text", () => {
  // given
  const tree = createTree({ treeBody: "\n        String mailStatus = \"NOT_SENT\";\n        LOGGER.warn(\"the mail of {} was not sent\", orderId);\n        if (orderId == null) throw new OrderMissingException(orderId);\n        return orders.cancel(orderId, mailStatus);" });

  // when
  const defects = findLostTextOfBodyDefects(createTheModel(BODY_WITH_NO_TEXT), tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the failure answers only a constant that the model removes", () => {
  // given
  const tree = createTree({ treeBody: "\n        return switch (orders.readStatus(orderId)) {\n            case OPEN -> orders.cancel(orderId);\n            case DRAFT -> throw new IllegalStateException(\"a draft is no order\");\n        };" });
  const createStatus = removed => ({ file: `${ORDERS}/OrderStatus.java`, kindWord: "enum", name: "OrderStatus", fields: [{ name: "OPEN" }], methods: [], removed });

  // when
  const counts = [["DRAFT"], []].map(removed => findLostTextOfBodyDefects(createTheModel(BODY_WITH_NO_TEXT, { otherClasses: [createStatus(removed)] }), tree).length);

  // then
  assert.deepEqual(counts, [0, 1]);
});

test("should report nothing when the body calls a new method that the model gives with no body", () => {
  // given
  const model = createTheModel("requireOpenOrder(orderId);\nreturn orders.cancel(orderId);", { otherMethods: [{ visibility: "private", name: "requireOpenOrder", parameters: [{ name: "orderId", type: "String" }], returns: "void" }] });

  // when
  const defects = findLostTextOfBodyDefects(model, createTree());

  // then
  assert.deepEqual(defects, []);
});

test("should read no test file and no header of a record", () => {
  // given
  const testFile = { file: "src/test/java/shop/orders/OrderDeskTest.java", className: "OrderDeskTest" };
  const recordTree = createTree();
  fs.writeFileSync(path.join(recordTree.source.repositoryRoot, ORDER_DESK_FILE), "public record OrderDesk(String name) {\n    public String readName() {\n        throw new IllegalStateException(\"the desk has no name\");\n    }\n}\n");
  const recordModel = createTheModel(undefined, { otherMethods: [{ visibility: "public", name: "OrderDesk", parameters: [{ name: "name", type: "String" }], body: "requireName(name);" }] });

  // when
  const defects = [...findLostTextOfBodyDefects(createTheModel(BODY_WITH_NO_TEXT, testFile), createTree(testFile)), ...findLostTextOfBodyDefects(recordModel, recordTree)];

  // then
  assert.deepEqual(defects, []);
});

test("should count a text that the model gives as the value of a field as kept", () => {
  // given
  const texts = { file: `${ORDERS}/OrderTexts.java`, kindWord: "class", name: "OrderTexts", methods: [], fields: [{ name: "SHIPPED", type: "String", value: "\"a shipped order cannot be cancelled, asked \"" }] };
  const model = createTheModel("return orders.cancelOpen(orderId, SHIPPED);", { otherClasses: [texts] });

  // when
  const defects = findLostTextOfBodyDefects(model, createTree());

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect that no answer closes, with the test file and line, where a test that the model keeps expects the lost text", () => {
  // given
  const model = createTheModel(BODY_WITH_NO_TEXT);

  // when
  const defects = findLostTextOfBodyDefects(model, createTree({ testText: ORDER_DESK_TEST }));

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["body-loses-a-text false classes[0].methods[0]"]);
  assert.match(defects[0].sentence, /and OrderDeskTest\.java:5 of a test that the model keeps expects it, so that test reaches the case and no answer closes it/);
});

test("should stay a recheck case where the model removes the test that expects the lost text", () => {
  // given
  const removedTest = { "class": "OrderDesk", file: ORDER_DESK_TEST_FILE, test: "shouldRefuseShippedOrder", why: "the entry no longer refuses a shipped order" };
  const model = createTheModel(BODY_WITH_NO_TEXT, { decisions: { tests: { removed: [removedTest] } } });

  // when
  const defects = findLostTextOfBodyDefects(model, createTree({ testText: ORDER_DESK_TEST }));

  // then
  assert.deepEqual(defects.map(defect => defect.recheck), [true]);
});

test("should show the line of the kept test beside the answer that the case cannot be reached", () => {
  // given
  const model = createTheModel(BODY_WITH_NO_TEXT);
  const namedSources = { projectRuleFiles: [], holdsTheZoneOrderFile: () => false, listCodeFiles: () => [], listRuleFiles: () => [] };
  const answer = { id: "answer-1", kind: "recheck case", about: "OrderDesk#cancelOrder", question: "q", answer: "the case cannot be reached", plannedCode: [], keptTests: [...listKeptTestLinesOfTheLostTexts(model, createTree({ testText: ORDER_DESK_TEST })).get("OrderDesk#cancelOrder")] };

  // when
  const input = writeAnswerCheckInput({ items: [answer], newCode: [], model, namedSources, reviewText: null, paths: { design: "d", model: "m", returnFile: "r" } });

  // then
  assert.match(input, /Kept tests that expect the lost text: OrderDeskTest\.java:5/);
});
