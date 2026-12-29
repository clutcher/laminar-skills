import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { CODE_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/code/CodeReader.mjs"));
const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));

const CALLS_NOT_READ = { reason: "calls inside the code are not read as relations" };

const CART_LINES = [
  "// Keeps the cart",
  "public class Cart {",
  "    private final List<Item> items = new ArrayList<>();",
  "    ...",
  "",
  "    // Adds an item.",
  "    public void add(Item item) {",
  "        items.add(item);",
  "    }",
  "}",
];

const readCode = (formWord, lines) => CODE_READER.readBlock({ formWord, lines, firstLine: 1 });

const createText = (text, fromLine, toLine = fromLine) => ({ text, fromLine, toLine });

const findAbstraction = (reading, key) => reading.abstractions.find(abstraction => abstraction.key === key);

test("should make a class an abstraction with its fields as internals", () => {
  // when
  const reading = readCode("java", CART_LINES);

  // then
  assert.deepEqual(findAbstraction(reading, "Cart:2"), {
    key: "Cart:2",
    name: createText("Cart", 2),
    sourceWord: createText("class", 2),
    visiblePart: createText("// Keeps the cart", 1),
    internals: createText("private final List<Item> items = new ArrayList<>();", 3),
    limits: [],
    isATypeOfCode: true,
    scale: "class",
    reason: "type of a code block",
  });
});

test("should make a method an inner abstraction with its lines as internals and the comment above as visible part", () => {
  // when
  const reading = readCode("java", CART_LINES);

  // then
  assert.deepEqual(findAbstraction(reading, "add:7"), {
    key: "add:7",
    enclosingKey: "Cart:2",
    name: createText("add", 7),
    visiblePart: createText("// Adds an item.", 6),
    internals: { ...createText("public void add(Item item) {\n        items.add(item);\n    }", 7, 9), isABodyOfCode: true },
    limits: [],
    scale: "method",
    reason: "method of a code block",
  });
});

test("should skip a line that holds only an ellipsis and list that calls are not read", () => {
  // when
  const reading = readCode("java", CART_LINES);

  // then
  assert.deepEqual(reading.relations, []);
  assert.deepEqual(reading.unread, [CALLS_NOT_READ]);
});

test("should list each method of a TypeScript interface as not read", () => {
  // when
  const reading = readCode("typescript", ["export interface CartRepository {", "  find(id: string): Cart;", "  save(cart: Cart): void;", "}"]);

  // then
  assert.deepEqual(reading.abstractions.map(abstraction => abstraction.key), ["CartRepository:1"]);
  assert.deepEqual(reading.unread, [
    { fromLine: 2, toLine: 2, reason: "a method with no body is not read" },
    { fromLine: 3, toLine: 3, reason: "a method with no body is not read" },
  ]);
});

test("should list a block with lines and no declaration as not read", () => {
  // when
  const reading = readCode("js", ["cart.add(item);", "cart.save();"]);

  // then
  assert.deepEqual(reading, { abstractions: [], relations: [], unread: [{ fromLine: 1, toLine: 2, reason: "no class and no method was read in the block" }] });
});

test("should list the block as not read where the git run fails", t => {
  // given
  const searchPath = process.env.PATH;
  t.after(() => {
    process.env.PATH = searchPath;
  });
  process.env.PATH = "";

  // when
  const reading = readCode("java", CART_LINES);

  // then
  assert.deepEqual(reading.unread, [{ fromLine: 1, toLine: 10, reason: "no class and no method was read in the block" }]);
});

for (const formWord of ["json", "yaml", "xml", "http", "bash", "text", "diff"]) {
  test(`should list a ${formWord} block as not read, because it has no reader`, () => {
    // when
    const reading = readBlock({ formWord, lines: ["a"], firstLine: 1 }, [CODE_READER]);

    // then
    assert.deepEqual(reading.unread, [{ fromLine: 1, toLine: 1, reason: `no reader for ${formWord}` }]);
  });
}

const listUnreadOfTheLines = reading => reading.unread.filter(({ fromLine }) => fromLine !== undefined).map(({ fromLine, reason }) => `${fromLine} ${reason}`);

test("should list a method with no body and the fields on the head of a record when a Java block holds them", () => {
  // when
  const reading = readCode("java", [
    "public record OrderLine(String sku, int quantity) {}",
    "",
    "public interface OrderRepository {",
    "    Order findById(OrderId id);",
    "    ...",
    "}",
    "",
    "@Service",
    "public class OrderService {",
    "    private final OrderRepository orders;",
    "    public void place(Order order) { ... }",
    "}",
  ]);

  // then
  assert.deepEqual(reading.abstractions.map(({ name }) => name.text).sort(), ["OrderLine", "OrderRepository", "OrderService", "place"]);
  assert.deepEqual(listUnreadOfTheLines(reading), ["1 the brackets on the line of a type head are not read", "4 a method with no body is not read", "8 the reader does not know this line"]);
});

test("should list the first line of a method as not read when the block ends before the parentheses of its parameters close", () => {
  // when
  const reading = readCode("java", ["public interface OrderRepository {", "    Order findById("]);

  // then
  assert.deepEqual(listUnreadOfTheLines(reading), ["2 a method with no body is not read"]);
});

test("should list the fields on the head of a Kotlin data class as not read", () => {
  // when
  const reading = readCode("kotlin", ["data class Cart(val id: CartId, val lines: List<CartLine>)"]);

  // then
  assert.deepEqual(reading.abstractions.map(({ name }) => name.text), ["Cart"]);
  assert.deepEqual(listUnreadOfTheLines(reading), ["1 the brackets on the line of a type head are not read"]);
});

test("should make no method of a call when the call takes a function", () => {
  // when
  const reading = readCode("ts", ["useEffect(() => {", "  loadCart(id);", "}, [id]);", "export const placeOrder = async (cart: Cart) => {", "  ...", "};"]);

  // then
  assert.deepEqual(reading.abstractions.map(({ name }) => name.text), ["placeOrder"]);
  assert.ok(listUnreadOfTheLines(reading).some(line => line.startsWith("1 ")));
});

test("should read a Python function and list the free line below it", () => {
  // when
  const reading = readCode("python", ["def place(order):", "    ...", "", "orders.save(order)"]);

  // then
  assert.deepEqual(reading.abstractions.map(({ name, enclosingKey }) => [name.text, enclosingKey]), [["place", undefined]]);
  assert.deepEqual(listUnreadOfTheLines(reading), ["4 the reader does not know this line"]);
});
