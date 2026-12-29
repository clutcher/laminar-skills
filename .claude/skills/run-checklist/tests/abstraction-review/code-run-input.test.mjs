import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ABSTRACTIONS_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { convertChange } from "./codeRunFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

const RETURNS_FOLDER = "src/main/java/com/shop/returns";

const RETURN_PARCEL = ["package com.shop.returns.app.api;", "", "public interface ReturnParcel {", "", "    String acceptReturn(int daysSinceDelivery);", "}"];

const RETURN_STORE = ["package com.shop.returns.app.spi;", "", "public interface ReturnStore {", "", "    void save(String orderId);", "}"];

const REFUND_STATE = ["package com.shop.returns.app.domain;", "", "public enum RefundState {", "    REQUESTED,", "    PAID,", "    REFUSED", "}"];

const REFUND_JOB = [
  "package com.shop.returns.app.domain;",
  "",
  "public class RefundJob {",
  "",
  "    private final PaymentClient paymentClient;",
  "",
  "    public void refundAll(List<String> orderIds) {",
  "        for (String orderId : orderIds) {",
  "            refundOne(orderId);",
  "        }",
  "    }",
  "",
  "    private void refundOne(String orderId) {",
  "        try {",
  "            paymentClient.refund(orderId);",
  "        } catch (PaymentException e) {",
  "        }",
  "    }",
  "}",
];

const RETURN_CONTROLLER = [
  "package com.shop.returns.in;",
  "",
  "public class ReturnController {",
  "",
  "    public String postReturn(int daysSinceDelivery) {",
  "        if (daysSinceDelivery > 30) {",
  "            return \"refused\";",
  "        }",
  "        return \"accepted\";",
  "    }",
  "}",
];

const RETURN_STORE_USING_FILE = ["package com.shop.returns.out;", "", "public class ReturnStoreUsingFile implements ReturnStore {", "", "    public void save(String orderId) {", "        files.append(orderId);", "    }", "}"];

const BASE = Object.freeze({ "README.md": ["# Shop"] });

const CHANGE = Object.freeze({
  [`${RETURNS_FOLDER}/app/api/ReturnParcel.java`]: RETURN_PARCEL,
  [`${RETURNS_FOLDER}/app/spi/ReturnStore.java`]: RETURN_STORE,
  [`${RETURNS_FOLDER}/app/domain/RefundState.java`]: REFUND_STATE,
  [`${RETURNS_FOLDER}/app/domain/RefundJob.java`]: REFUND_JOB,
  [`${RETURNS_FOLDER}/in/ReturnController.java`]: RETURN_CONTROLLER,
  [`${RETURNS_FOLDER}/out/ReturnStoreUsingFile.java`]: RETURN_STORE_USING_FILE,
});

const shop = convertChange(BASE, CHANGE);

const readFields = name => listAbstractionFields(shop.abstractionsFile, shop.findMethod(name).id);

after(removeScratchRepositories);

test("should give the call in the other method when a loop reaches it", () => {
  // when
  const { calls } = readFields("refundAll");

  // then
  assert.deepEqual(calls.map(({ to, words, inside }) => [to, words, inside]), [
    ["paymentClient.refund", "paymentClient.refund(orderId);", "loop for (String orderId : orderIds) {; call refundOne(orderId);"],
  ]);
});

test("should give the method of the same file as a user when it calls the method", () => {
  // when
  const { users } = readFields("refundOne");

  // then
  assert.deepEqual(users.map(({ name }) => name), ["refundAll"]);
  assert.match(users[0].statedAs, /refundOne\(orderId\);/);
});

test("should keep the lines of the error handling when a method catches a failure", () => {
  // when
  const { textsInside } = readFields("refundOne");

  // then
  assert.deepEqual(textsInside.map(({ text }) => text), ["try {", "paymentClient.refund(orderId);", "} catch (PaymentException e) { } }"]);
});

test("should name the method as the decider when a line of an in folder decides", () => {
  // given
  const decidingLine = shop.findNamed("if (daysSinceDelivery > 30) {");

  // when
  const { decision, decider } = listAbstractionFields(shop.abstractionsFile, decidingLine.id);

  // then
  assert.equal(decision, "if (daysSinceDelivery > 30) {");
  assert.equal(decider, "postReturn");
});

test("should list the values of an enum as its inner abstractions", () => {
  assert.deepEqual(shop.listInnerNames("RefundState"), ["REQUESTED", "PAID", "REFUSED"]);
});
