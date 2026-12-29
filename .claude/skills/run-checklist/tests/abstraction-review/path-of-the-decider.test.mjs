import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, createPlace, createRelation } from "./abstractionsFixture.mjs";
import { convertChange } from "./codeRunFixture.mjs";
import { createRule, createService } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";

const { createCallsOfTheStage, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const CHECKS = (await readShippedChecks()).filter(({ id }) => id === "LD/ruleInTheWrongPart");

const NO_NARROWINGS = Object.freeze([]);

const ORDER_FOLDER = "src/main/java/shop/order";

const BASE = {
  [`${ORDER_FOLDER}/app/domain/Order.java`]: ["package shop.order.app.domain;", "", "public record Order(long id, String buyer) {", "}"],
  [`${ORDER_FOLDER}/app/spi/OrderRepository.java`]: ["package shop.order.app.spi;", "", "import shop.order.app.domain.Order;", "", "public interface OrderRepository {", "    Order readOrder(long orderId);", "}"],
};

const CHANGE = {
  [`${ORDER_FOLDER}/in/rest/OrderController.java`]: [
    "package shop.order.in.rest;",
    "",
    "import org.springframework.web.bind.annotation.PostMapping;",
    "import org.springframework.web.bind.annotation.RestController;",
    "import shop.order.app.domain.Order;",
    "import shop.order.app.spi.OrderRepository;",
    "",
    "@RestController",
    "public class OrderController {",
    "",
    "    private final OrderRepository orderRepository;",
    "",
    "    @PostMapping(\"/orders/{orderId}/cancel\")",
    "    public void cancelOrder(long orderId, String caller) {",
    "        Order order = orderRepository.readOrder(orderId);",
    "        if (!order.buyer().equals(caller)) {",
    "            throw new IllegalStateException(\"not allowed\");",
    "        }",
    "    }",
    "}",
  ],
};

after(removeScratchRepositories);

function readMessagesOnTheDecider(abstractionsFile, answerOnWhoDecides) {
  const { pairs } = matchChecksToAbstractions(abstractionsFile, CHECKS, NO_NARROWINGS);
  const { findAnswerByHash, answerTheCalls } = createAnswerBook();
  answerTheCalls(createCallsOfTheStage(pairs, findAnswerByHash, 1), () => answerOnWhoDecides);
  return createCallsOfTheStage(pairs, findAnswerByHash, 2).filter(({ label }) => label.startsWith("LD2 ")).map(({ message }) => message);
}

test("should show the folder, the class and the method of the decider when a line of code decides", () => {
  // when
  const [message] = readMessagesOnTheDecider(convertChange(BASE, CHANGE).abstractionsFile);

  // then
  assert.match(message, /^Who: cancelOrder$/m);
  assert.match(message, /^Path of Who: .*order\/in\/rest \/ OrderController \/ cancelOrder$/m);
});

const SHOP_ID = "design:/shop";

const ORDER_FORM_ID = "design:/shop/order-form";

const PRICING_ID = "design:/pricing";

const DISCOUNT_ID = "design:/pricing/discount";

function createPlanWithARule(relations = []) {
  return createAbstractionsFile([
    { ...createService(SHOP_ID, "Shop", 1), innerAbstractionIds: [ORDER_FORM_ID] },
    { ...createService(ORDER_FORM_ID, "Order form", 2), enclosingAbstractionId: SHOP_ID },
    { ...createService(PRICING_ID, "Pricing", 4), innerAbstractionIds: [DISCOUNT_ID] },
    { ...createRule(DISCOUNT_ID, "Discount", 5, "the order form gives 5% off"), enclosingAbstractionId: PRICING_ID },
  ], relations);
}

test("should show the own path of the decider and not the path of the decision when a document names the decider", () => {
  // when
  const [message] = readMessagesOnTheDecider(createPlanWithARule([createRelation({ kind: "owns", fromId: ORDER_FORM_ID, toId: DISCOUNT_ID, place: createPlace(5), text: "the order form owns the discount" })]));

  // then
  assert.match(message, /^Path of Who: Shop \/ Order form$/m);
  assert.doesNotMatch(message, /Pricing/);
});

test("should show no path of the decider when only an answer names the decider", () => {
  // when
  const [message] = readMessagesOnTheDecider(createPlanWithARule(), { who: "Order form", does: "works it out" });

  // then
  assert.match(message, /^Who: Order form$/m);
  assert.doesNotMatch(message, /Path of Who/);
});
