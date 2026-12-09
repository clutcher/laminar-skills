import test, { after } from "node:test";
import assert from "node:assert/strict";
import { extractedChange, removeScratchRepositories } from "./scratch-change.mjs";

after(removeScratchRepositories);

const BILLING_INVOICE = "billing/src/main/java/com/acme/api/Invoice.java";
const ORDERS_ORDER = "orders/src/main/java/com/acme/api/Order.java";
const ORDERS_MODULE_INFO = "orders/src/main/java/module-info.java";

const BASE = {
  [BILLING_INVOICE]: ["package com.acme.api;", "", "public class Invoice {", "}"],
  [ORDERS_ORDER]: ["package com.acme.api;", "", "public class Order {", "}"],
  [ORDERS_MODULE_INFO]: ["module com.acme.orders {", "}"],
};

const moduleFoldersOf = tree => tree.listEveryAbstraction().filter(abstraction => abstraction.scale === "MODULE").map(abstraction => abstraction.path);

test("should open the package folder of its own module when another module holds the same package", () => {
  // given
  const change = { [ORDERS_MODULE_INFO]: ["module com.acme.orders {", "    exports com.acme.api;", "}"] };

  // when
  const tree = extractedChange(BASE, change);

  // then
  const moduleFolders = moduleFoldersOf(tree);
  assert.ok(moduleFolders.includes("orders/src/main/java/com/acme/api"), moduleFolders.join(", "));
  assert.ok(!moduleFolders.includes("billing/src/main/java/com/acme/api"), moduleFolders.join(", "));
});
