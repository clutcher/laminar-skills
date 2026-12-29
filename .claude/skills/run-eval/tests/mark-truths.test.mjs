import assert from "node:assert/strict";
import test from "node:test";
import { MarkException, MarkUntruth, findUntruthsOfTheMarks } from "../scripts/mark-truths.mjs";

const createMethod = (changes = {}) => ({ id: "A2", scale: "method", name: "shouldAdd", places: [{ source: "test/CartTest.java", fromLine: 2, toLine: 6 }], applicationRole: { testRole: "test" }, body: { stepCount: 2, phaseMarkCount: 2 }, ...changes });

const createClass = (changes = {}) => ({ id: "A1", scale: "class", name: "Cart", places: [{ source: "src/Cart.java", fromLine: 1, toLine: 9 }], ...changes });

const createSystem = (changes = {}) => ({ id: "A3", scale: "system", name: ".", places: [{ source: "folders.txt", heading: ".", fromLine: 1, toLine: 1 }], applicationRole: { boundaryRank: "system boundary" }, lacksATestRunner: true, ...changes });

const COPY = ["class CartTest {", "  void shouldAdd() {", "    // given", "    cart.add(item);", "    // when", "  }", "}"];

const find = (abstractions, { mode = "REPOSITORY", judgedOrder, wholeFiles } = {}) => findUntruthsOfTheMarks(
  { mode, ...(wholeFiles ? { wholeFiles } : {}), abstractions, judgedOrder: judgedOrder ?? abstractions.map(({ id }) => ({ judgedId: id })) },
  sourcePath => (sourcePath === "test/CartTest.java" ? COPY : null),
).untruths.map(({ kind }) => kind);

test("should find no untruth in marks that fit", () => {
  const whole = createClass({ reviewScope: "whole" });
  const mentioned = createClass({ id: "A4", name: "Line", naming: { leftOutOuterTypeName: "Order" } });
  const judgedOrder = [{ judgedId: "A1" }, { judgedId: "A2" }, { judgedId: "A3" }, { judgedId: "A4", changeKind: "REFERENCE" }];

  assert.deepEqual(find([whole, createMethod(), createSystem(), mentioned], { judgedOrder, wholeFiles: { paths: ["src/Cart.java"] } }), []);
});

const FAULTS = [
  ["a role outside test code", createClass({ applicationRole: { testRole: "other test code" } }), MarkUntruth.TEST_ROLE_OUTSIDE_TEST_CODE],
  ["test code with no role", createMethod({ applicationRole: undefined, body: undefined }), MarkUntruth.TEST_CODE_WITH_NO_TEST_ROLE],
  ["a class that is a test", createClass({ places: [{ source: "test/CartTest.java", fromLine: 1, toLine: 7 }], applicationRole: { testRole: "test" } }), MarkUntruth.ROLE_OF_A_TEST_METHOD_ON_ANOTHER_THING],
  ["a system with another rank", createSystem({ applicationRole: { boundaryRank: "in code" } }), MarkUntruth.RANK_OF_A_SYSTEM_WRONG],
  ["a class with the rank of a system", createClass({ applicationRole: { boundaryRank: "system boundary" } }), MarkUntruth.RANK_OF_A_SYSTEM_ELSEWHERE],
  ["a class that lacks a test runner", createClass({ lacksATestRunner: true }), MarkUntruth.TEST_RUNNER_MARK_ON_NO_SYSTEM],
  ["a class judged whole outside the whole files", createClass({ reviewScope: "whole" }), MarkUntruth.WHOLE_OUTSIDE_THE_WHOLE_FILES],
  ["an outer type on a changed type", createClass({ naming: { leftOutOuterTypeName: "Order" } }), MarkUntruth.OUTER_TYPE_OF_A_CHANGED_TYPE],
  ["an empty field of marks", createClass({ body: {} }), MarkUntruth.EMPTY_FIELD],
  ["an unknown mark", createClass({ applicationRole: { colour: "red" } }), MarkUntruth.UNKNOWN_MARK],
  ["an unknown value", createClass({ applicationRole: { boundaryRank: "edge" } }), MarkUntruth.UNKNOWN_MARK],
  ["a body that is not given in a run of code", createClass({ body: { availability: "not given" } }), MarkUntruth.NO_BODY_OUTSIDE_A_SHAPE],
  ["phase marks on a class", createClass({ body: { phaseMarkCount: 1 } }), MarkUntruth.PHASE_MARKS_OUTSIDE_A_TEST_METHOD],
  ["another count of phase marks", createMethod({ body: { phaseMarkCount: 3 } }), MarkUntruth.OTHER_COUNT_OF_PHASE_MARKS],
];

for (const [fault, abstraction, untruth] of FAULTS) {
  test(`should name ${fault}`, () => {
    assert.deepEqual(find([abstraction]), [untruth]);
  });
}

test("should name a role of a thing of a document", () => {
  assert.deepEqual(find([createSystem({ lacksATestRunner: undefined })], { mode: "DOCUMENT" }), [MarkUntruth.ROLE_IN_A_DOCUMENT]);
});

const createShapeClass = (changes = {}) => createClass({ ...changes });

const createShapeMethod = (changes = {}) => ({ id: "A5", scale: "method", name: "add", places: [{ source: "src/Cart.java", fromLine: 2, toLine: 4 }], ...changes });

const UNDER_THE_CLASS = { judgedId: "A5", listedUnderAbstractionId: "A1" };

const findInAShape = (abstractions, judgedOrder = [{ judgedId: "A1" }, UNDER_THE_CLASS]) => find(abstractions, { mode: "SHAPE", judgedOrder });

test("should find no untruth in the bodies of a shape", () => {
  const withNoBody = createShapeMethod({ id: "A6", places: [{ source: "src/Cart.java", fromLine: 6, toLine: 6 }], body: { availability: "not given" } });
  const emptyType = createShapeClass({ id: "A7", places: [{ source: "src/Item.java", fromLine: 1, toLine: 3 }], body: { availability: "not given" } });

  assert.deepEqual(findInAShape([createShapeClass(), createShapeMethod(), withNoBody, emptyType]), []);
});

test("should list a type with no method body as known where the shape marks no type", () => {
  const file = { mode: "SHAPE", abstractions: [createShapeClass()], judgedOrder: [{ judgedId: "A1" }] };

  const { untruths, exceptions } = findUntruthsOfTheMarks(file, () => null);

  assert.deepEqual([untruths, exceptions.map(({ kind }) => kind)], [[], [MarkException.SHAPE_THAT_MARKS_NO_TYPE]]);
});

const createMarkedEmptyType = () => createShapeClass({ id: "A9", places: [{ source: "src/Item.java", fromLine: 1, toLine: 3 }], body: { availability: "not given" } });

const SHAPE_FAULTS = [
  ["a type said to hold no body that holds a method with one", [createShapeClass({ body: { availability: "not given" } }), createShapeMethod()], undefined, [MarkUntruth.TYPE_WITH_NO_BODY_HOLDS_A_METHOD_BODY]],
  ["a type with no method body and no mark", [createShapeClass(), createMarkedEmptyType()], [{ judgedId: "A1" }, { judgedId: "A9" }], [MarkUntruth.TYPE_HOLDS_NO_METHOD_BODY]],
  ["a method with a body outside the tree", [createShapeClass(), createShapeMethod()], [{ judgedId: "A1" }, { judgedId: "A5" }], [MarkUntruth.METHOD_OUTSIDE_THE_TREE_WITH_A_BODY]],
  ["a method with no body of more lines in the tree", [createShapeClass({ body: { availability: "not given" } }), createShapeMethod({ body: { availability: "not given" } })], undefined, [MarkUntruth.METHOD_WITH_NO_BODY_IN_THE_TREE, MarkUntruth.METHOD_WITH_NO_BODY_OF_MORE_LINES]],
  ["a count of steps in a shape", [createShapeClass({ body: { stepCount: 2 } }), createShapeMethod()], undefined, [MarkUntruth.COUNT_OF_STEPS_WITH_NO_CODE]],
];

for (const [fault, abstractions, judgedOrder, untruths] of SHAPE_FAULTS) {
  test(`should name ${fault}`, () => {
    assert.deepEqual(findInAShape(abstractions, judgedOrder), untruths);
  });
}

test("should tell a type with no method body and no mark as untrue where the run folder holds what to compare with", () => {
  const file = { mode: "SHAPE", abstractions: [createShapeClass()], judgedOrder: [{ judgedId: "A1" }] };

  const { untruths } = findUntruthsOfTheMarks(file, () => null, { isComparedWithTheRun: true });

  assert.deepEqual(untruths.map(({ kind }) => kind), [MarkUntruth.TYPE_HOLDS_NO_METHOD_BODY]);
});
