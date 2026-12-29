import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { LOOPS_THROUGH_THE_METHOD } = await import(path.join(scripts, "enrichments/declarations/LoopsThroughTheMethod.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { listCallsInLoops } = await import(path.join(scripts, "review/prepare/abstractions/statements/CallsInLoops.mjs"));
const { LoopsOfTheMethods } = await import(path.join(scripts, "review/prepare/abstractions/statements/LoopsOfTheMethods.mjs"));

const ORDER_LIST = "src/orders/order-list.ts";
const CART_LIST = "src/carts/cart-list.ts";
const PRICE_LIST = "src/prices/price-list.ts";
const NIGHT_RUN = "src/night/night-run.ts";
const ORDER_SHIPPING = "src/orders/order-shipping.ts";
const STOCK_READER = "src/stock/stock-reader.ts";

const STOCK_READER_LINES = ["class StockReader {", "  readStock(productId) {", "    return this.pool.query(productId);", "  }", "}"];

const placeOf = (source, fromLine, toLine = fromLine) => ({ source, fromLine, toLine });

const createHop = (files, [source, line, method, call]) => ({ role: "hop", name: method, place: placeOf(source, line), text: files[source][line - 1].trim(), items: [{ role: "call", name: call }] });

const createEndOfTheStockReader = (files, hops) => ({
  role: "endMethod",
  name: "StockReader#readStock",
  place: placeOf(STOCK_READER, 2, 4),
  items: [...hops.map(hop => createHop(files, hop)), { role: "endCall", place: placeOf(STOCK_READER, 3), text: "return this.pool.query(productId);", items: [{ role: "column", value: STOCK_READER_LINES[2].indexOf("query") }, { role: "call", name: "this.pool.query" }] }],
});

const createLoop = (files, { loop: [source, line], hops }) => ({ role: "loop", kind: "for", place: placeOf(source, line), text: files[source][line - 1].trim(), items: [{ role: "direction", value: "down" }, createEndOfTheStockReader(files, hops)] });

// Each method is known by its name in place of an id. The filter keeps the methods whose file stands under the prefix.
function listCalls({ files, methods, loopsByMethod }, prefix) {
  const enrichments = new EnrichmentsFile();
  for (const [method, loops] of Object.entries(loopsByMethod)) enrichments.addEnrichment(LOOPS_THROUGH_THE_METHOD.createEnrichment(loops.map(loop => createLoop(files, loop)), new TargetAbstractionIds([method])));
  const loops = new LoopsOfTheMethods(enrichments, method => methods[method][0].startsWith(prefix));
  const nodes = Object.entries(methods).map(([ref, [source, from, to]]) => ({ ref, path: source, lines: { from, to } }));
  const calls = listCallsInLoops({ loopsByTheEndMethod: loops.listLoopsByTheEndMethod(), findLoopLineOfTheCall: loops.findLoopLineOfTheCall }, nodes, source => files[source]);
  return calls.map(({ fromRef, around }) => [fromRef, ...around.map(({ text }) => text)]);
}

const LAST_HOP = [STOCK_READER, 3, "StockReader#readStock", "query"];

test("should leave out the call of the other list when 2 lists reach 1 reader and the filter keeps 1 of them", () => {
  // given
  const change = {
    files: {
      [ORDER_LIST]: ["class OrderList {", "  showOrders(orders) {", "    for (const order of orders) this.stockReader.readStock(order.productId);", "  }", "}"],
      [CART_LIST]: ["class CartList {", "  showCarts(carts) {", "    for (const cart of carts) this.stockReader.readStock(cart.productId);", "  }", "}"],
      [STOCK_READER]: STOCK_READER_LINES,
    },
    methods: { "OrderList#showOrders": [ORDER_LIST, 2, 4], "CartList#showCarts": [CART_LIST, 2, 4] },
    loopsByMethod: {
      "OrderList#showOrders": [{ loop: [ORDER_LIST, 3], hops: [[ORDER_LIST, 3, "OrderList#showOrders", "readStock"], LAST_HOP] }],
      "CartList#showCarts": [{ loop: [CART_LIST, 3], hops: [[CART_LIST, 3, "CartList#showCarts", "readStock"], LAST_HOP] }],
    },
  };

  // when
  const [callsOfTheOrders, everyCall] = [listCalls(change, "src/orders"), listCalls(change, "")];

  // then
  assert.deepEqual(callsOfTheOrders.map(([method]) => method), ["OrderList#showOrders"]);
  assert.deepEqual(everyCall.map(([method]) => method).sort(), ["CartList#showCarts", "OrderList#showOrders"]);
});

test("should keep the longer way when the filter keeps only the method that stands on it", () => {
  // given
  const longerWay = { loop: [ORDER_LIST, 4], hops: [[ORDER_LIST, 4, "OrderList#showOrders", "findPrice"], [PRICE_LIST, 3, "PriceList#findPrice", "readStock"], LAST_HOP] };
  const change = {
    files: {
      [ORDER_LIST]: ["class OrderList {", "  showOrders(orders) {", "    for (const order of orders) this.stockReader.readStock(order.productId);", "    for (const order of orders) this.priceList.findPrice(order.productId);", "  }", "}"],
      [PRICE_LIST]: ["class PriceList {", "  findPrice(productId) {", "    return this.stockReader.readStock(productId) * 2;", "  }", "}"],
      [STOCK_READER]: STOCK_READER_LINES,
    },
    methods: { "OrderList#showOrders": [ORDER_LIST, 2, 5], "PriceList#findPrice": [PRICE_LIST, 2, 4] },
    loopsByMethod: {
      "OrderList#showOrders": [{ loop: [ORDER_LIST, 3], hops: [[ORDER_LIST, 3, "OrderList#showOrders", "readStock"], LAST_HOP] }, longerWay],
      "PriceList#findPrice": [longerWay],
    },
  };

  // when
  const calls = listCalls(change, "src/prices");

  // then
  assert.deepEqual(calls, [["OrderList#showOrders", "for (const order of orders) this.priceList.findPrice(order.productId);", "for (const order of orders) this.priceList.findPrice(order.productId);", "return this.stockReader.readStock(productId) * 2;"]]);
});

test("should keep the call when a loop outside the filter reaches a kept method", () => {
  // given
  const way = { loop: [NIGHT_RUN, 3], hops: [[NIGHT_RUN, 3, "NightRun#shipOpenOrders", "shipOrder"], [ORDER_SHIPPING, 3, "OrderShipping#shipOrder", "readStock"], LAST_HOP] };
  const change = {
    files: {
      [NIGHT_RUN]: ["class NightRun {", "  shipOpenOrders(orders) {", "    for (const order of orders) this.orderShipping.shipOrder(order);", "  }", "}"],
      [ORDER_SHIPPING]: ["class OrderShipping {", "  shipOrder(order) {", "    return this.stockReader.readStock(order.productId);", "  }", "}"],
      [STOCK_READER]: STOCK_READER_LINES,
    },
    methods: { "OrderShipping#shipOrder": [ORDER_SHIPPING, 2, 4], "StockReader#readStock": [STOCK_READER, 2, 4] },
    loopsByMethod: { "OrderShipping#shipOrder": [way], "StockReader#readStock": [way] },
  };

  // when
  const calls = listCalls(change, "src/stock");

  // then
  assert.deepEqual(calls.map(([method]) => method), ["OrderShipping#shipOrder"]);
});
