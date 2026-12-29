import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { ContextAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/ContextAbstractions.mjs"));
const { EnclosingIds, listDeclaredTypesOfTheCodeGraph, listReviewIdsBesideTheTypes } = await import(path.join(scripts, "review/prepare/abstractions/EnclosingIds.mjs"));

const createPlaced = ({ id, scale = "class", name, source = "src/Order.java", fromLine, toLine, reviewScope, enclosingTypeName = null, shownName = name, listedUnderId }) => {
  const place = fromLine === undefined ? { source } : { source, fromLine, toLine };
  return { abstraction: { id, scale, name, places: [place], ...(reviewScope ? { reviewScope } : {}) }, enclosingTypeName, shownName, listedUnderId };
};

const createFolder = () => createPlaced({ id: "A1", scale: "module", name: "src", source: "src" });

const createOrderFile = () => createPlaced({ id: "A2", name: "Order", fromLine: 1, toLine: 40, listedUnderId: "A1" });

const createDeclaredType = ({ name, qualifiedName = name, source = "src/Order.java", fromLine, toLine }) => ({ reviewId: qualifiedName, name, qualifiedName, source, fromLine, toLine });

test("should enclose a method by the innermost nested type with its simple name when 2 nested types share the name", () => {
  // given
  const ofTheOrder = createPlaced({ id: "A3", name: "Builder", fromLine: 5, toLine: 12, shownName: "Order.Builder", listedUnderId: "A2" });
  const ofTheLine = createPlaced({ id: "A4", name: "Builder", fromLine: 20, toLine: 28, shownName: "Order.Line.Builder", listedUnderId: "A2" });
  const build = createPlaced({ id: "A5", scale: "method", name: "build", fromLine: 22, toLine: 24, enclosingTypeName: "Builder", listedUnderId: "A2" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), createOrderFile(), ofTheOrder, ofTheLine, build], [], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingId = rule.findEnclosingIdOf("A5");

  // then
  assert.equal(enclosingId, "A4");
  assert.deepEqual(contextAbstractions.list(), []);
});

test("should add a context type with its own lines when only the code graph knows the type around a method", () => {
  // given
  const build = createPlaced({ id: "A3", scale: "method", name: "build", fromLine: 22, toLine: 24, enclosingTypeName: "Order.Line", listedUnderId: "A2" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), createOrderFile(), build], [createDeclaredType({ name: "Line", qualifiedName: "Order.Line", fromLine: 18, toLine: 30 })], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingId = rule.findEnclosingIdOf("A3");

  // then
  assert.equal(enclosingId, "context:src/Order.java:Order.Line");
  assert.deepEqual(contextAbstractions.list(), [{
    abstraction: { id: "context:src/Order.java:Order.Line", scale: "class", name: "Line", namePlace: { source: "src/Order.java", fromLine: 18 }, places: [{ source: "src/Order.java", fromLine: 18, toLine: 30 }], reviewScope: "context only" },
    shownName: "Order.Line",
  }]);
});

test("should enclose by the reviewed class when the code graph knows a type of its name that is that class", () => {
  // given
  const line = createPlaced({ id: "A3", name: "Line", fromLine: 18, toLine: 30, shownName: "Order.Line", listedUnderId: "A2" });
  const build = createPlaced({ id: "A4", scale: "method", name: "total", fromLine: 22, toLine: 24, enclosingTypeName: "Order.Line", listedUnderId: "A2" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), createOrderFile(), line, build], [createDeclaredType({ name: "Line", qualifiedName: "Order.Line", fromLine: 18, toLine: 30 })], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingId = rule.findEnclosingIdOf("A4");

  // then
  assert.equal(enclosingId, "A3");
  assert.deepEqual(contextAbstractions.list(), []);
});

test("should add a context type with no line when the file does not declare the outer type of a nested type", () => {
  // given
  const nested = createPlaced({ id: "A3", name: "MemberRefundApplied", fromLine: 4, toLine: 8, enclosingTypeName: "QuoteNotice", shownName: "QuoteNotice.MemberRefundApplied", listedUnderId: "A2" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), createOrderFile(), nested], [], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingId = rule.findEnclosingIdOf("A3");

  // then
  assert.equal(enclosingId, "context:src/Order.java:QuoteNotice");
  assert.deepEqual(contextAbstractions.list()[0].abstraction.places, [{ source: "src/Order.java" }]);
});

test("should enclose a method by the class of its name when its language declares the method outside the type", () => {
  // given
  const timetable = createPlaced({ id: "A2", name: "Timetable", source: "rail/timetable.go", fromLine: 3, toLine: 8, listedUnderId: "A1" });
  const departures = createPlaced({ id: "A3", scale: "method", name: "departures", source: "rail/timetable.go", fromLine: 12, toLine: 20, enclosingTypeName: "Timetable", listedUnderId: "A1" });
  const rule = new EnclosingIds([createFolder(), timetable, departures], []);

  // when
  const enclosingId = rule.findEnclosingIdOf("A3");

  // then
  assert.equal(enclosingId, "A2");
});

test("should enclose by the folder when a value stands in no class of its file", () => {
  // given
  const format = createPlaced({ id: "A3", scale: "variable", name: "PICKUP_SLOT_FORMAT", source: "src/preorder-controller.ts", fromLine: 2, toLine: 2, enclosingTypeName: "preorder-controller", listedUnderId: "A2" });
  const rule = new EnclosingIds([createFolder(), createOrderFile(), format], []);

  // when
  const enclosingId = rule.findEnclosingIdOf("A3");

  // then
  assert.equal(enclosingId, "A1");
});

test("should keep the method it is listed under when a value stands in a method", () => {
  // given
  const total = createPlaced({ id: "A3", scale: "method", name: "total", fromLine: 3, toLine: 9, listedUnderId: "A2" });
  const sum = createPlaced({ id: "A4", scale: "variable", name: "sum", fromLine: 4, toLine: 4, listedUnderId: "A3" });
  const rule = new EnclosingIds([createFolder(), createOrderFile(), total, sum], []);

  // when
  const enclosingId = rule.findEnclosingIdOf("A4");

  // then
  assert.equal(enclosingId, "A3");
});

test("should give no enclosing id when an abstraction is listed under none", () => {
  // given
  const rule = new EnclosingIds([createFolder()], []);

  // when
  const enclosingId = rule.findEnclosingIdOf("A1");

  // then
  assert.equal(enclosingId, undefined);
});

test("should list the classes of the code graph with their lines when the code graph also holds files and methods", () => {
  // given
  const codeGraph = { abstractions: [
    { reviewId: "A2", name: "Order", qualifiedName: "Order", scale: "CLASS", kind: null, place: { file: "src/Order.java", startLine: 3, endLine: 40 } },
    { reviewId: "A3", name: "orders", qualifiedName: "orders", scale: "CLASS", kind: "FILE", place: { file: "src/orders.ts", startLine: 1, endLine: 9 } },
    { reviewId: "A4", name: "total", qualifiedName: "Order#total", scale: "METHOD", kind: null, place: { file: "src/Order.java", startLine: 5, endLine: 9 } },
  ] };

  // when
  const declaredTypes = listDeclaredTypesOfTheCodeGraph(codeGraph);

  // then
  assert.deepEqual(declaredTypes, [{ reviewId: "A2", name: "Order", qualifiedName: "Order", source: "src/Order.java", fromLine: 3, toLine: 40 }]);
});

const createDeclaredOrder = (fromLine, toLine) => ({ reviewId: "A2", name: "Order", qualifiedName: "Order", source: "src/Order.java", fromLine, toLine });

const createOrderOfType = source => createPlaced({ id: "A2", name: "Order", source, fromLine: 1, toLine: 40, listedUnderId: "A1" });

const createMethod = (id, name, fromLine, toLine, rest = {}) => createPlaced({ id, scale: "method", name, fromLine, toLine, enclosingTypeName: "Order", listedUnderId: "A2", ...rest });

test("should enclose by the method when a function or a class stands in it", () => {
  // given
  const make = createMethod("A3", "make", 9, 21);
  const local = createPlaced({ id: "A4", name: "Local", fromLine: 10, toLine: 14, enclosingTypeName: "Order", listedUnderId: "A2" });
  const ofTheAnonymousClass = createMethod("A5", "run", 17, 19);
  const ofTheLocalClass = createMethod("A6", "twice", 11, 13, { enclosingTypeName: "Local" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), createOrderFile(), make, local, ofTheAnonymousClass, ofTheLocalClass], [], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingIds = ["A4", "A5", "A6", "A3"].map(id => rule.findEnclosingIdOf(id));

  // then
  assert.deepEqual(enclosingIds, ["A3", "A3", "A4", "A2"]);
  assert.deepEqual(contextAbstractions.list(), []);
});

test("should enclose a type beside the type of the file by a context file and a function beside it by the folder", () => {
  // given
  const twice = createMethod("A3", "twice", 25, 27);
  const beside = createPlaced({ id: "A4", name: "OrderLine", fromLine: 30, toLine: 38, listedUnderId: "A2" });
  const total = createMethod("A5", "total", 5, 9);
  const ofTheExtension = createMethod("A6", "half", 34, 36, { source: "src/Order.java" });
  const rule = new EnclosingIds([createFolder(), createOrderFile(), twice, beside, total, ofTheExtension], [createDeclaredOrder(1, 22), { ...createDeclaredOrder(33, 37), reviewId: undefined }]);

  // when
  const enclosingIds = ["A3", "A4", "A5", "A6"].map(id => rule.findEnclosingIdOf(id));

  // then
  assert.deepEqual(enclosingIds, ["A1", "context:src/Order.java:src/Order.java", "A2", "A2"]);
});

test("should enclose by the folder a free function of a language that also declares methods outside the type", () => {
  // given
  const order = createOrderOfType("shop/order.go");
  const receiver = createMethod("A3", "Total", 5, 7, { source: "shop/order.go" });
  const free = createMethod("A4", "Free", 12, 12, { source: "shop/order.go" });
  const rule = new EnclosingIds([createFolder(), order, receiver, free], [{ ...createDeclaredOrder(3, 3), source: "shop/order.go" }], new Set(["A4"]));

  // when
  const enclosingIds = ["A3", "A4"].map(id => rule.findEnclosingIdOf(id));

  // then
  assert.deepEqual(enclosingIds, ["A2", "A1"]);
});

test("should read the name of a nested type the same with colons and with a dot", () => {
  // given
  const order = createOrderOfType("shop/order.cpp");
  const line = createPlaced({ id: "A3", name: "Line", source: "shop/order.cpp", fromLine: 5, toLine: 8, shownName: "Order.Line", enclosingTypeName: "Order", listedUnderId: "A2" });
  const total = createMethod("A4", "total", 16, 18, { source: "shop/order.cpp", enclosingTypeName: "Order::Line" });
  const rule = new EnclosingIds([createFolder(), order, line, total], [], new Set(["A4"]));

  // when
  const enclosingId = rule.findEnclosingIdOf("A4");

  // then
  assert.equal(enclosingId, "A3");
});

test("should make no context type with the name of a reviewed class that does not hold the lines", () => {
  // given
  const nested = createPlaced({ id: "A3", name: "Line", fromLine: 30, toLine: 38, enclosingTypeName: "Order", listedUnderId: "A2" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), createOrderFile(), nested], [createDeclaredOrder(1, 22)], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingId = rule.findEnclosingIdOf("A3");

  // then
  assert.equal(enclosingId, "context:src/Order.java:src/Order.java");
  assert.deepEqual(contextAbstractions.list().map(({ abstraction }) => abstraction.name), ["Order.java"]);
});

test("should list the review ids of what the code graph places in the file itself", () => {
  // given
  const codeGraph = { abstractions: [
    { id: "F", reviewId: "A2", kind: "FILE" },
    { id: "T", reviewId: "A3", kind: null, enclosingAbstractionId: "F" },
    { id: "M", reviewId: "A4", kind: null, enclosingAbstractionId: "T" },
  ] };

  // when
  const idsBesideTheTypes = listReviewIdsBesideTheTypes(codeGraph);

  // then
  assert.deepEqual([...idsBesideTheTypes], ["A3"]);
});

const findEnclosingIds = (placed, ids, declaredTypes = []) => {
  const rule = new EnclosingIds([createFolder(), createOrderFile(), ...placed], declaredTypes);
  return ids.map(id => rule.findEnclosingIdOf(id));
};

const createNested = (id, name, fromLine, toLine, rest = {}) => createPlaced({ id, name, fromLine, toLine, listedUnderId: "A2", ...rest });

test("should enclose by the innermost class that holds the first line when the lines end 1 after it", () => {
  // given
  const line = createNested("A3", "Line", 10, 20);
  const limit = createNested("A4", "limit", 20, 21, { scale: "variable" });

  // when
  const enclosingIds = findEnclosingIds([line, limit], ["A4"], [createDeclaredOrder(1, 40)]);

  // then
  assert.deepEqual(enclosingIds, ["A2"]);
  assert.deepEqual(findEnclosingIds([line, createNested("A4", "total", 39, 41, { scale: "method", enclosingTypeName: "Order" })], ["A4"]), ["A2"]);
});

test("should not enclose a class by a class of the same lines", () => {
  // given
  const line = createNested("A3", "Line", 10, 20);
  const alias = createNested("A4", "Alias", 10, 20);

  // when
  const enclosingIds = findEnclosingIds([line, alias], ["A4"]);

  // then
  assert.deepEqual(enclosingIds, ["A2"]);
});

test("should keep the id it is listed under when an abstraction has no lines", () => {
  // given
  const line = createNested("A3", "Line", 10, 20);
  const total = createPlaced({ id: "A4", scale: "method", name: "total", listedUnderId: "A3" });

  // when
  const enclosingIds = findEnclosingIds([line, total, createPlaced({ id: "A5", name: "Note", listedUnderId: "A3" })], ["A4", "A5"]);

  // then
  assert.deepEqual(enclosingIds, ["A3", "A3"]);
});

test("should enclose by the innermost class around when 2 classes hold the lines", () => {
  // given
  const line = createNested("A3", "Line", 10, 30);
  const builder = createNested("A4", "Builder", 12, 20);
  const limit = createNested("A5", "limit", 14, 14, { scale: "variable" });

  // when
  const enclosingIds = findEnclosingIds([line, builder, limit], ["A5"]);

  // then
  assert.deepEqual(enclosingIds, ["A4"]);
});

test("should choose no class by its name when 2 classes of the file have the name", () => {
  // given
  const rule = new EnclosingIds([
    createFolder(),
    createOrderOfType("rail/order.go"),
    createPlaced({ id: "A3", name: "Stop", source: "rail/order.go", fromLine: 3, toLine: 5, listedUnderId: "A1" }),
    createPlaced({ id: "A4", name: "Stop", source: "rail/order.go", fromLine: 7, toLine: 9, listedUnderId: "A1" }),
    createPlaced({ id: "A5", scale: "method", name: "wait", source: "rail/order.go", fromLine: 50, toLine: 52, enclosingTypeName: "Stop", listedUnderId: "A1" }),
  ], []);

  // when
  const enclosingId = rule.findEnclosingIdOf("A5");

  // then
  assert.equal(enclosingId, "A1");
});

test("should not enclose by a class that is shown as context only", () => {
  // given
  const line = createNested("A3", "Line", 10, 20, { reviewScope: "context only" });
  const limit = createNested("A4", "limit", 14, 14, { scale: "variable" });

  // when
  const enclosingIds = findEnclosingIds([line, limit], ["A4"]);

  // then
  assert.deepEqual(enclosingIds, ["A2"]);
});

test("should keep the lines of a context type when a later abstraction names it with none", () => {
  // given
  const total = createNested("A3", "total", 22, 24, { scale: "method", enclosingTypeName: "Order.Line" });
  const note = createNested("A4", "Note", 35, 38, { enclosingTypeName: "Order.Line" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), createOrderFile(), total, note], [createDeclaredType({ name: "Line", qualifiedName: "Order.Line", fromLine: 18, toLine: 30 })], new Set(), new Set(), { contextAbstractions });

  // when
  rule.findEnclosingIdOf("A3");
  rule.findEnclosingIdOf("A4");

  // then
  assert.deepEqual(contextAbstractions.list().map(({ abstraction }) => abstraction.places), [[{ source: "src/Order.java", fromLine: 18, toLine: 30 }]]);
});

test("should keep a field with its class when a method declares it", () => {
  // given
  const constructor = createNested("A3", "__init__", 3, 9, { scale: "method", enclosingTypeName: "Order" });
  const total = createNested("A4", "total", 4, 4, { scale: "variable", enclosingTypeName: "Order" });

  // when
  const enclosingIds = findEnclosingIds([constructor, total], ["A4"]);

  // then
  assert.deepEqual(enclosingIds, ["A2"]);
});

test("should keep a member with its class when the primary constructor of Kotlin has the lines of the whole body", () => {
  // given
  const order = createOrderOfType("shop/Order.kt");
  const constructor = createMethod("A3", "constructor", 3, 17, { source: "shop/Order.kt" });
  const build = createMethod("A4", "build", 11, 11, { source: "shop/Order.kt" });
  const rule = new EnclosingIds([createFolder(), order, constructor, build], []);

  // when
  const enclosingId = rule.findEnclosingIdOf("A4");

  // then
  assert.equal(enclosingId, "A2");
});

const createFileOfFunctions = (source, toLine) => createPlaced({ id: "A2", name: "order", source, fromLine: 1, toLine, listedUnderId: "A1" });

test("should enclose a local class by the method around it when the method starts on line 1", () => {
  // given
  const file = createFileOfFunctions("shop/order.ts", 13);
  const make = createMethod("A3", "make", 1, 9, { source: "shop/order.ts", enclosingTypeName: "order" });
  const local = createNested("A4", "Local", 2, 7, { source: "shop/order.ts" });
  const nested = createMethod("A5", "twice", 3, 4, { source: "shop/order.ts", enclosingTypeName: "order" });
  const rule = new EnclosingIds([createFolder(), file, make, local, nested], [], new Set(), new Set(["A2"]));

  // when
  const enclosingIds = ["A3", "A4", "A5"].map(id => rule.findEnclosingIdOf(id));

  // then
  assert.deepEqual(enclosingIds, ["A2", "A3", "A4"]);
});

test("should enclose a method declared outside its class by the class when its type is named with its namespaces", () => {
  // given
  const order = createOrderOfType("shop/order.cpp");
  const cart = createNested("A3", "Cart", 3, 8, { source: "shop/order.cpp" });
  const late = createMethod("A4", "late", 20, 22, { source: "shop/order.cpp", enclosingTypeName: "shop::tax::Cart" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), order, cart, late], [], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingId = rule.findEnclosingIdOf("A4");

  // then
  assert.equal(enclosingId, "A3");
  assert.deepEqual(contextAbstractions.list(), []);
});

const createDeclaredLines = (reviewId, name, source, fromLine, toLine) => ({ reviewId, name, qualifiedName: name, source, fromLine, toLine });

test("should enclose a type beside the main type by the file when the file is an abstraction of its own", () => {
  // given
  const file = createFileOfFunctions("shop/Order.cs", 20);
  const namespace = createNested("A3", "Shop", 1, 20, { source: "shop/Order.cs" });
  const beside = createNested("A4", "OrderLine", 22, 24, { source: "shop/Order.cs" });
  const rule = new EnclosingIds([createFolder(), file, namespace, beside], [createDeclaredLines("A3", "Shop", "shop/Order.cs", 1, 20), createDeclaredLines("A4", "OrderLine", "shop/Order.cs", 22, 24)], new Set(), new Set(["A2"]));

  // when
  const enclosingIds = ["A2", "A3", "A4"].map(id => rule.findEnclosingIdOf(id));

  // then
  assert.deepEqual(enclosingIds, ["A1", "A2", "A2"]);
});

test("should enclose a type beside the main type by a context file when the main type carries the lines of the whole file", () => {
  // given
  const order = createOrderOfType("shop/order.py");
  const beside = createNested("A3", "Second", 21, 22, { source: "shop/order.py" });
  const contextAbstractions = new ContextAbstractions();
  const rule = new EnclosingIds([createFolder(), order, beside], [createDeclaredLines("A2", "Order", "shop/order.py", 1, 18), createDeclaredLines("A3", "Second", "shop/order.py", 21, 22)], new Set(), new Set(), { contextAbstractions });

  // when
  const enclosingIds = ["A2", "A3"].map(id => rule.findEnclosingIdOf(id));

  // then
  assert.deepEqual(enclosingIds, ["A1", "context:shop/order.py:shop/order.py"]);
  assert.deepEqual(contextAbstractions.list().map(({ abstraction }) => [abstraction.name, abstraction.enclosingAbstractionId, abstraction.reviewScope]), [["order.py", "A1", "context only"]]);
});

test("should enclose a method by the module of the lines of the whole file when its file is an abstraction too", () => {
  // given
  const file = createFileOfFunctions("shop/orders.rb", 5);
  const module = createNested("A3", "Shop", 1, 5, { source: "shop/orders.rb" });
  const free = createMethod("A4", "self#free_order", 2, 4, { source: "shop/orders.rb", enclosingTypeName: "self" });
  const rule = new EnclosingIds([createFolder(), file, module, free], [createDeclaredLines("A3", "Shop", "shop/orders.rb", 1, 5)], new Set(), new Set(["A2"]));

  // when
  const enclosingId = rule.findEnclosingIdOf("A4");

  // then
  assert.equal(enclosingId, "A3");
});

const createMethodWithNoBody = ({ enclosingTypeName = "Order.Line", ...changes } = {}) => {
  const placed = createPlaced({ id: "A4", scale: "method", name: "total", fromLine: 22, toLine: 22, enclosingTypeName, ...changes });
  return { ...placed, abstraction: { ...placed.abstraction, body: { availability: "not given" } } };
};

test("should enclose a method with no body by the class of its file that its type name says, though it is listed under nothing", () => {
  // given
  const order = createOrderFile();
  const line = createPlaced({ id: "A3", name: "Line", fromLine: 18, toLine: 30, shownName: "Order.Line", listedUnderId: "A2" });
  const rule = new EnclosingIds([createFolder(), order, line, createMethodWithNoBody()], []);

  // when
  const enclosingId = rule.findEnclosingIdOf("A4");

  // then
  assert.equal(enclosingId, "A3");
});

test("should give no enclosing id to a method with no body that names no type, and to a root that is no such method", () => {
  const rule = new EnclosingIds([createFolder(), createOrderFile(), createMethodWithNoBody({ enclosingTypeName: null })], []);

  assert.deepEqual([rule.findEnclosingIdOf("A4"), rule.findEnclosingIdOf("A1")], [undefined, undefined]);
});
