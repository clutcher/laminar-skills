import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { listAbstractionsOfTheRun } = await import(path.join(scripts, "review/prepare/abstractions/AbstractionsOfTheRun.mjs"));

const FILE_LINES = {
  "Order.java": ["// An order of a shop.", "public class Order {", "  int total() {", "    int sum = 0;", "  }", "}"],
  "Totals.java": ["void sumAll() {", "  int summary = 0;", "  int sum = 0;", "}"],
};

const evidence = { readFileLines: filePath => FILE_LINES[filePath] ?? null };

const createOrder = (changes = {}) => ({ id: "A2", scale: "CLASS", name: "Order", path: "Order.java", lines: { from: 1, to: 6 }, innerAbstractions: [], ...changes });

const createTop = scale => ({ id: "A1", scale, name: scale === "MODULE" ? "" : ".", path: "", lines: null, innerAbstractions: [createOrder()] });

const list = (abstractions, { mode = "REPOSITORY", ...more } = {}, given = evidence) => listAbstractionsOfTheRun({ mode, abstractions, ...more }, given);

const createFirst = (abstraction, run, given) => list([abstraction], run, given).abstractions[0];

const readPlaces = ({ namePlace, places }) => [namePlace, places];

for (const [scale, listedScale] of [["MODULE", "module"], ["APPLICATION", "system"]]) {
  test(`should name the folder at the top by a point and place it in the listing when its scale is ${scale}`, () => {
    // when
    const folder = createFirst(createTop(scale));

    // then
    const place = { source: "folders.txt", heading: ".", fromLine: 1, toLine: 1 };
    assert.deepEqual([folder.scale, folder.name, ...readPlaces(folder)], [listedScale, ".", place, [place]]);
  });
}

test("should place a name on the line that holds it as a whole word and keep every line of the thing", () => {
  const [ofTheOrder, ofTheTotals, inALongerWord] = [["Order.java", "sum", 3, 5], ["Totals.java", "sum", 1, 4], ["Totals.java", "summ", 1, 4]]
    .map(([source, name, from, to]) => createFirst(createOrder({ id: "A3", scale: "VARIABLE", name, path: source, lines: { from, to } })));

  assert.deepEqual(ofTheOrder.places, [{ source: "Order.java", fromLine: 3, toLine: 5 }]);
  assert.deepEqual([ofTheOrder, ofTheTotals, inALongerWord].map(({ namePlace }) => namePlace.fromLine), [4, 3, 2]);
});

test("should name no line and no source when the change removes the file", () => {
  const { abstractions: [removed], linesBySourcePathMap } = list([createOrder({ path: "Old.java", lines: { from: 1, to: 1 }, changeKind: "REMOVED" })]);

  assert.deepEqual(readPlaces(removed), [{ source: "Old.java" }, [{ source: "Old.java" }]]);
  assert.equal(linesBySourcePathMap.has("Old.java"), false);
});

for (const [mode, advice] of [
  ["REPOSITORY", /leave it out with --exclude folders\.txt on the extract command/],
  ["PATCH", /leave it out with --exclude folders\.txt on the extract command/],
  ["DOCUMENT", /--exclude folders\.txt on the extract command, or give the file another name where you name it with --document/],
  ["SHAPE", /give that file another name in the shape model/],
]) {
  test(`should stop with the advice of the run when a source has the name of the listing in mode ${mode}`, () => {
    assert.throws(() => list([createOrder({ path: "folders.txt" })], { mode }), advice);
  });
}

test("should keep the lines of a thing of 1 line when no file can be read", () => {
  assert.deepEqual(createFirst(createOrder({ lines: { from: 1, to: 1 } }), {}, {}).places, [{ source: "Order.java", fromLine: 1, toLine: 1 }]);
});

const createMethod = (changes = {}) => createOrder({ scale: "METHOD", name: "total", lines: { from: 3, to: 5 }, ...changes });

test("should write the marks of a test method into its abstraction", () => {
  // when
  const { naming, body, applicationRole, reviewScope } = createFirst(createMethod({
    isTest: true, testKind: "TEST", boundaryRank: "IN_CODE", judgedWhole: true, measures: { stepCount: 3, phaseMarks: 0, nestingDepth: 0 }, facts: { nestedUsedBare: "Order" },
  }));

  // then
  assert.deepEqual({ naming, body, applicationRole, reviewScope }, {
    naming: { leftOutOuterTypeName: "Order" }, body: { stepCount: 3, phaseMarkCount: 0 }, applicationRole: { testRole: "test", boundaryRank: "in code" }, reviewScope: "whole",
  });
});

for (const [given, applicationRole] of [
  [{ scale: "METHOD", isTest: true }, { testRole: "not known" }],
  [{ scale: "METHOD", isTest: true, testKind: "HELPER" }, { testRole: "helper" }],
  [{ scale: "METHOD", isTest: true, testKind: "HOOK" }, { testRole: "hook" }],
  [{ scale: "CLASS", isTest: true }, { testRole: "other test code" }],
  [{ scale: "CLASS", boundaryRank: "OUT_CODE" }, { boundaryRank: "out code" }],
  [{ scale: "CLASS", boundaryRank: "UNKNOWN" }, undefined],
]) {
  test(`should write the role ${JSON.stringify(applicationRole)} when the walks give ${JSON.stringify(given)}`, () => {
    assert.deepEqual(createFirst(createOrder(given)).applicationRole, applicationRole);
  });
}

test("should mark a system that has no test runner", () => {
  assert.equal(createFirst({ ...createTop("APPLICATION"), facts: { hasNoTestRunner: true } }).lacksATestRunner, true);
});

test("should keep a count of 0 steps only of a method of more lines and give no count to a value", () => {
  const counts = [createMethod(), createMethod({ lines: { from: 3, to: 3 } }), createOrder({ scale: "VARIABLE", name: "sum" })].map(given => createFirst({ ...given, measures: { stepCount: 0 } }).body);

  assert.deepEqual(counts, [{ stepCount: 0 }, undefined, undefined]);
});

test("should put a planned method with no body behind the tree and say that its body is not given", () => {
  const { abstractions } = list([createOrder()], { mode: "SHAPE", methodsWithNoBody: [createMethod({ id: "A3", holdsAMethodBody: false })] });

  assert.deepEqual(abstractions.find(({ id }) => id === "A3").body, { availability: "not given" });
});

for (const [name, fault] of [["rank", { boundaryRank: "EDGE" }], ["test kind", { isTest: true, testKind: "BENCHMARK" }], ["fact", { facts: { isSlow: true } }], ["measure", { measures: { wordCount: 3 } }], ["scale", { scale: "PACKAGE" }]]) {
  test(`should stop with a fault of the plugin when the walks give a ${name} that the file has no form for`, () => {
    assert.throws(() => createFirst(createMethod(fault)), /this is a fault of the plugin laminar and not of your code: .* has no form for the/);
  });
}

for (const head of ["namespace Shop.Orders", "export namespace Orders", "package shop", "pub(crate) mod orders", "module Orders {"]) {
  test(`should give no scale and say that it is not a part when the head is ${head}`, () => {
    const namespace = createFirst(createOrder(), {}, { ...evidence, graphAbstractions: [{ reviewId: "A2", scale: "CLASS", signature: { text: head } }] });

    assert.deepEqual([namespace.scale, namespace.mention], [undefined, "not as a part"]);
  });
}

test("should keep the scale of a Ruby module, whose head opens no brace", () => {
  assert.equal(createFirst(createOrder(), {}, { ...evidence, graphAbstractions: [{ reviewId: "A2", scale: "CLASS", signature: { text: "module Orders" } }] }).scale, "class");
});

test("should hold a shown name only where the enclosing abstraction does not give it", () => {
  // given
  const order = createOrder({ displayName: "Order", innerAbstractions: [
    createMethod({ id: "A3", displayName: "Order#total", enclosingTypeName: "Order" }),
    createMethod({ id: "A4", name: "half", displayName: "Line#half", enclosingTypeName: "Line" }),
  ] });

  // when
  const { abstractions } = list([order]);

  // then
  assert.deepEqual(abstractions.map(({ id, shownName }) => [id, shownName]).filter(([id]) => id.startsWith("A")), [["A2", undefined], ["A3", undefined], ["A4", "Line#half"]]);
});
