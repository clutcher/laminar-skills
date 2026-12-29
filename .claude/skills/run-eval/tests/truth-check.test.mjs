import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { KnownException, TruthCheckStop, Untruth, findUntruths } from "../scripts/truth-check.mjs";
import { writeRunWithItsFacts } from "./fixtures/runWithItsFacts.mjs";

const TRUTH_CHECK = fileURLToPath(new URL("../scripts/truth-check.mjs", import.meta.url));

const createAbstraction = ({ id, scale = "class", name, source = "src/Order.java", fromLine, toLine, ...rest }) => {
  const place = fromLine === undefined ? { source } : { source, fromLine, toLine };
  const namePlace = fromLine === undefined ? { source } : { source, fromLine, toLine: fromLine };
  return { id, scale, name, namePlace, places: [place], ...rest };
};

const createListedFolder = abstraction => {
  const listed = { source: "folders.txt", heading: abstraction.places[0].source, fromLine: 1, toLine: 1 };
  return { ...abstraction, namePlace: listed, places: [listed] };
};

const markAsAFileOfFunctions = abstraction => ({ ...abstraction, isAFileOfFunctions: true, namePlace: { source: "folders.txt", heading: abstraction.places[0].source, fromLine: 2, toLine: 2 } });

const listSources = abstractions => [...new Set(abstractions.flatMap(({ places = [] }) => places.map(({ source }) => source)))].map(sourcePath => ({ path: sourcePath, lineCount: 100 }));

const createFile = (...givenAbstractions) => {
  const abstractions = [createListedFolder(createAbstraction({ id: "A1", scale: "module", name: "src", source: "src" })), ...givenAbstractions];
  const reviewed = abstractions.filter(({ reviewScope }) => reviewScope !== "context only");
  return { version: 5, sources: listSources(abstractions), abstractions, decisions: [], relations: [], judgedOrder: [...new Set(reviewed.map(({ id }) => id))].map(judgedId => ({ judgedId })) };
};

const createOrder = () => createAbstraction({ id: "A2", name: "Order", fromLine: 1, toLine: 40, enclosingAbstractionId: "A1" });

const listKinds = found => found.map(({ kind }) => kind);

test("should find nothing when nested types of 1 name stand inside the lines of what encloses them", () => {
  // given
  const file = createFile(createOrder(),
    createAbstraction({ id: "A3", name: "Builder", fromLine: 5, toLine: 12, enclosingAbstractionId: "A2" }),
    createAbstraction({ id: "A4", name: "Line", fromLine: 18, toLine: 30, enclosingAbstractionId: "A2" }),
    createAbstraction({ id: "A5", name: "Builder", fromLine: 20, toLine: 28, enclosingAbstractionId: "A4" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found, { untruths: [], exceptions: [] });
});

test("should name the unknown id when an abstraction is enclosed by an id the file does not hold", () => {
  // given
  const file = createFile(createAbstraction({ id: "A2", name: "Order", fromLine: 1, toLine: 40, enclosingAbstractionId: "A9" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found.untruths, [{ kind: Untruth.UNKNOWN_ENCLOSING_ID, abstractionId: "A2", detail: "Order A9" }]);
});

test("should report each abstraction of the circle when the enclosing ids go round", () => {
  // given
  const file = createFile(
    createAbstraction({ id: "A2", name: "Order", fromLine: 1, toLine: 40, enclosingAbstractionId: "A3" }),
    createAbstraction({ id: "A3", name: "Line", fromLine: 1, toLine: 40, enclosingAbstractionId: "A2" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.ENCLOSING_IDS_GO_ROUND, Untruth.ENCLOSING_IDS_GO_ROUND]);
});

test("should report a false link when an abstraction stands outside the lines of what encloses it", () => {
  // given
  const file = createFile(createOrder(),
    createAbstraction({ id: "A3", name: "Line", fromLine: 18, toLine: 30, enclosingAbstractionId: "A2" }),
    createAbstraction({ id: "A4", scale: "method", name: "total", fromLine: 33, toLine: 36, enclosingAbstractionId: "A3" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found.untruths, [{ kind: Untruth.OUTSIDE_THE_ENCLOSING_LINES, abstractionId: "A4", detail: "total 33-36 in Line 18-30" }]);
});

test("should list the lines of a mentioned type and compare none of them when a type is enclosed by it", () => {
  // given
  const file = createFile(
    createAbstraction({ id: "A2", name: "Line", fromLine: 3, toLine: 23, enclosingAbstractionId: "A1" }),
    createAbstraction({ id: "A3", name: "LineBuilder", fromLine: 4, toLine: 28, enclosingAbstractionId: "A2" }));
  file.judgedOrder = [{ judgedId: "A1" }, { judgedId: "A2", changeKind: "REFERENCE" }, { judgedId: "A3", changeKind: "REFERENCE" }];

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found, { untruths: [], exceptions: [{ kind: KnownException.LINES_OF_A_MENTION, abstractionId: "A3", detail: "LineBuilder 4-28 in Line 3-23" }] });
});

test("should report no context type when only its own constructor has its name", () => {
  // given
  const file = createFile(createOrder(),
    createAbstraction({ id: "context:src/Order.java:Line", name: "Line", fromLine: 5, toLine: 20, enclosingAbstractionId: "A2", reviewScope: "context only" }),
    createAbstraction({ id: "A3", scale: "method", name: "Line", fromLine: 7, toLine: 9, enclosingAbstractionId: "context:src/Order.java:Line" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found.untruths, []);
});

test("should report a context type when a class of its file with its name and its lines is reviewed", () => {
  // given
  const file = createFile(createOrder(),
    createAbstraction({ id: "context:src/Order.java:Order", name: "Order", fromLine: 1, toLine: 40, reviewScope: "context only" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.CONTEXT_TYPE_IS_A_REVIEWED_ONE]);
});

test("should find nothing when a context type has the name of a reviewed class and its own lines", () => {
  // given
  const file = createFile(
    createAbstraction({ id: "A2", name: "Builder", fromLine: 5, toLine: 12, enclosingAbstractionId: "A1" }),
    createAbstraction({ id: "context:src/Order.java:Line.Builder", name: "Builder", fromLine: 20, toLine: 28, reviewScope: "context only" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found.untruths, []);
});

test("should list each known exception when the 3 forms of a link the lines do not show stand in the file", () => {
  // given
  const file = createFile(
    createAbstraction({ id: "A2", name: "Timetable", source: "src/timetable.go", fromLine: 3, toLine: 8, enclosingAbstractionId: "A1" }),
    createAbstraction({ id: "A3", scale: "method", name: "departures", source: "src/timetable.go", fromLine: 12, toLine: 20, enclosingAbstractionId: "A2" }),
    createAbstraction({ id: "A4", name: "RefundState", source: "src/refunds.py", fromLine: 1, toLine: 3, enclosingAbstractionId: "A1" }),
    createAbstraction({ id: "A5", scale: "variable", name: "PACKED", source: "src/refunds.py", fromLine: 3, toLine: 4, enclosingAbstractionId: "A4" }),
    createAbstraction({ id: "A6", name: "Order", fromLine: 1, toLine: 40, enclosingAbstractionId: "A1" }),
    createAbstraction({ id: "A7", name: "Cart", fromLine: 30, toLine: 40, shownName: "Cart", enclosingAbstractionId: "A6" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found.untruths, []);
  assert.deepEqual(listKinds(found.exceptions), [KnownException.METHOD_DECLARED_OUTSIDE_THE_TYPE, KnownException.ENDS_ONE_LINE_AFTER_ITS_CLASS, KnownException.TYPE_BESIDE_THE_TYPE_OF_THE_FILE]);
});

test("should report each id that names nothing when an item and its listing point past the file", () => {
  // given
  const file = { ...createFile(createOrder()), judgedOrder: [{ judgedId: "A1" }, { judgedId: "A2" }, { judgedId: "A8", listedUnderAbstractionId: "A9" }] };

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.UNKNOWN_JUDGED_ID, Untruth.UNKNOWN_LISTED_UNDER_ID]);
});

test("should stop and read nothing when the file is of no version 5", () => {
  // given
  const file = { mode: "REPOSITORY", abstractions: [] };

  // when
  const check = () => findUntruths(file);

  // then
  assert.throws(check, error => error instanceof TruthCheckStop && error.message.includes("no version"));
});

test("should exit with 2 and no clean summary when a given file is of no version 5", () => {
  // given
  const file = writeRunWithItsFacts(createTemporaryFolder("truth-check-"), { abstractions: [] });

  // when
  const run = spawnSync("node", [TRUTH_CHECK, file], { encoding: "utf8" });

  // then
  assert.equal(run.status, 2);
  assert.equal(run.stdout, "");
});

test("should exit with 1 and print each untruth when a file holds a false link", () => {
  // given
  const file = writeRunWithItsFacts(createTemporaryFolder("truth-check-"), createFile(createAbstraction({ id: "A2", name: "Order", fromLine: 1, toLine: 40, enclosingAbstractionId: "A9" })));

  // when
  const run = spawnSync("node", [TRUTH_CHECK, file], { encoding: "utf8" });

  // then
  assert.equal(run.status, 1);
  assert.match(run.stdout, /the enclosing id is unknown: A2 Order A9\ntruth check: 1 file\(s\), 1 untruth\(s\), 0 known exception\(s\), of them 0 class\(es\) with no enclosing id\n$/);
});

test("should say that no line of a source is checked when the run folder holds no copy", () => {
  // given
  const file = writeRunWithItsFacts(createTemporaryFolder("truth-check-"), createFile(createOrder()));

  // when
  const run = spawnSync("node", [TRUTH_CHECK, file], { encoding: "utf8" });

  // then
  assert.match(run.stdout, /no copy of a source was found beside the file, so no line of a source is checked/);
});

test("should check no line when the run folder holds the text of a request and no listing", () => {
  // given
  const file = writeRunWithItsFacts(createTemporaryFolder("truth-check-"), createFile(createOrder()));
  fs.mkdirSync(path.join(path.dirname(file), "source/src"), { recursive: true });
  fs.writeFileSync(path.join(path.dirname(file), "source/src/Order.java"), "the text of a request\n");

  // when
  const run = spawnSync("node", [TRUTH_CHECK, file], { encoding: "utf8" });

  // then
  assert.match(run.stdout, /no copy of a source was found/);
  assert.match(run.stdout, /0 untruth\(s\)/);
});

test("should stop with the id when an abstraction has no places", () => {
  // given
  const file = createFile(createOrder(), { id: "A3", scale: "class", name: "Line" });

  // when / then
  assert.throws(() => findUntruths(file), error => error instanceof TruthCheckStop && /the abstraction A3 has no places/.test(error.message));
});

test("should find nothing when a class stands 3 types deep in the type that names its file", () => {
  // given
  const file = createFile(createOrder(),
    createAbstraction({ id: "A3", name: "Line", fromLine: 5, toLine: 30, enclosingAbstractionId: "A2" }),
    createAbstraction({ id: "A4", name: "Deeper", fromLine: 8, toLine: 12, shownName: "Inner.Deeper", enclosingAbstractionId: "A3" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found, { untruths: [], exceptions: [] });
});

test("should list a type beside the type that names the file when its shown name is its own name alone", () => {
  // given
  const file = createFile(createOrder(), createAbstraction({ id: "A3", name: "OrderLine", fromLine: 24, toLine: 28, shownName: "OrderLine", enclosingAbstractionId: "A2" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.exceptions), [KnownException.TYPE_BESIDE_THE_TYPE_OF_THE_FILE]);
});

test("should list a class that has no enclosing id", () => {
  // given
  const file = createFile(createAbstraction({ id: "A2", name: "Order", fromLine: 1, toLine: 40 }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found, { untruths: [], exceptions: [{ kind: KnownException.CLASS_WITH_NO_ENCLOSING_ID, abstractionId: "A2", detail: "Order 1-40" }] });
});

test("should find nothing when a type stands beside a file of functions that names its file", () => {
  // given
  const file = createFile(markAsAFileOfFunctions(createOrder()), createAbstraction({ id: "A3", name: "Line", fromLine: 24, toLine: 28, enclosingAbstractionId: "A2" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(found, { untruths: [], exceptions: [] });
});

test("should report an enclosing abstraction that stands in another file", () => {
  // given
  const file = createFile(createOrder(), createAbstraction({ id: "A3", scale: "method", name: "total", source: "src/Line.java", fromLine: 4, toLine: 8, enclosingAbstractionId: "A2" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.ENCLOSED_IN_ANOTHER_FILE]);
});

test("should report a context type with no line that has the name of its file", () => {
  // given
  const file = createFile(createAbstraction({ id: "context:src/Order.java:Order", name: "Order", reviewScope: "context only" }));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.CONTEXT_TYPE_HAS_THE_FILE_NAME]);
});

test("should report an id that stands 2 times", () => {
  // given
  const file = createFile(createOrder(), createOrder());

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.ID_STANDS_TWO_TIMES]);
});

for (const scale of ["method", "variable"]) {
  test(`should report a ${scale} with no enclosing id`, () => {
    const file = createFile(createOrder(), createAbstraction({ id: "A3", scale, name: "total", fromLine: 3, toLine: 4 }));

    const found = findUntruths(file);

    assert.deepEqual(found.untruths, [{ kind: Untruth.NO_ENCLOSING_ID, abstractionId: "A3", detail: "total" }]);
  });
}

test("should list a class with no enclosing id as a known exception and report no folder and no system without one", () => {
  const file = createFile(createListedFolder(createAbstraction({ id: "A2", scale: "system", name: "shop", source: ".", applicationRole: { boundaryRank: "system boundary" } })), createAbstraction({ id: "A3", name: "Order", fromLine: 1, toLine: 40 }));

  const found = findUntruths(file);

  assert.deepEqual(found.untruths, []);
  assert.deepEqual(listKinds(found.exceptions), [KnownException.CLASS_WITH_NO_ENCLOSING_ID]);
});

test("should report an abstraction with no entry of judgedOrder", () => {
  const file = createFile(createOrder());
  file.judgedOrder = file.judgedOrder.filter(({ judgedId }) => judgedId !== "A2");

  const found = findUntruths(file);

  assert.deepEqual(found.untruths, [{ kind: Untruth.NOT_JUDGED, abstractionId: "A2", detail: "Order" }]);
});

test("should report an id that is judged 2 times", () => {
  const file = createFile(createOrder());
  file.judgedOrder.push({ judgedId: "A2" });

  const found = findUntruths(file);

  assert.deepEqual(found.untruths, [{ kind: Untruth.JUDGED_ID_STANDS_TWO_TIMES, abstractionId: "A2", detail: "" }]);
});

test("should list a thing with no scale that has no enclosing id as it lists a class", () => {
  const section = { ...createAbstraction({ id: "A3", name: "Returns", fromLine: 3, toLine: 4 }), scale: undefined };

  const found = findUntruths(createFile(createOrder(), section));

  assert.deepEqual(found.untruths, []);
  assert.ok(listKinds(found.exceptions).includes(KnownException.CLASS_WITH_NO_ENCLOSING_ID));
});

test("should report a scale the ladder does not hold and a file of functions that is no class when both stand in the file", () => {
  // given
  const file = createFile(createOrder(),
    createAbstraction({ id: "A3", scale: "application", name: "shop", fromLine: 2, toLine: 3, enclosingAbstractionId: "A2" }),
    markAsAFileOfFunctions(createAbstraction({ id: "A4", scale: "method", name: "total", fromLine: 4, toLine: 6, enclosingAbstractionId: "A2" })));

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.UNKNOWN_SCALE, Untruth.FILE_OF_FUNCTIONS_IS_NO_CLASS]);
});

test("should report a section with a scale when the file is of a document run", () => {
  // given
  const file = { ...createFile(createAbstraction({ id: "A2", name: "Orders", source: "orders.md", fromLine: 1, toLine: 4 })), mode: "DOCUMENT" };

  // when
  const found = findUntruths(file);

  // then
  assert.deepEqual(listKinds(found.untruths), [Untruth.SECTION_WITH_A_SCALE]);
});

for (const list of ["sources", "decisions", "relations"]) {
  test(`should stop when the file holds no list ${list}`, () => {
    const { [list]: left, ...file } = createFile(createOrder());

    assert.throws(() => findUntruths(file), TruthCheckStop);
  });
}
