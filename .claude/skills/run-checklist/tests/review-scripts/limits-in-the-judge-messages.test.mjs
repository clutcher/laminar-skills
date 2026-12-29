import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createItem, createLeftOut, createPlace, createPlannedReview, FILE, scripts } from "./planned-review-fixture.mjs";

const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { writeTextOfTheJudge } = await import(path.join(scripts, "review/judges/messages/TextOfTheJudge.mjs"));

const readDeclaration = async (file, name) => (await import(path.join(scripts, `enrichments/declarations/${file}.mjs`)))[name];
const SLICE = await readDeclaration("Slice", "SLICE");
const TEST_FRICTION = await readDeclaration("TestFriction", "TEST_FRICTION");
const REACHING_TESTS = await readDeclaration("ReachingTests", "REACHING_TESTS");
const SAME_DECISION = await readDeclaration("PossiblePlacesOfTheSameDecision", "POSSIBLE_PLACES_OF_THE_SAME_DECISION");
const ENTRY_BOUNDARY = await readDeclaration("EntryBoundary", "ENTRY_BOUNDARY");
const PATH_FROM_THE_ENTRY_METHOD = await readDeclaration("BoundaryPath", "PATH_FROM_THE_ENTRY_METHOD");

const LINE = Object.freeze({ place: createPlace(5), text: "int fareCentsFor(String routeCode) {" });

// The text that the judge gets where the search was cut, and where it was not.
function writeWithAndWithout({ judgeType, id, declaration, items, limits }) {
  const write = everyItem => {
    const judgeCall = { id: "U1", judgeType, checkIds: ["S2", "S5", "CP1", "P2"], target: { ids: [id] } };
    const { given } = createPlannedReview({ enrichments: [{ about: [declaration, everyItem], ids: [id] }], judgeCalls: [judgeCall] });
    return writeTextOfTheJudge(new TargetAbstractionIds([id]), judgeCall, { ...given, writeFileBeside: () => "beside.md" });
  };
  return { cut: write([...items, ...limits]), whole: write(items) };
}

const LIMITS_THAT_NO_MESSAGE_PRINTS = [
  {
    of: "the friction of a test",
    judgeType: "judge-simplicity-class",
    id: "A2",
    declaration: TEST_FRICTION,
    items: [createItem("friction", { kind: "privateConstructor", ...LINE })],
    limits: [createLeftOut("lines", { value: 7 })],
  },
  {
    of: "the classes at the top of a test plan",
    judgeType: "judge-correctness-test-plan",
    id: "A2",
    declaration: REACHING_TESTS,
    items: [createItem("testedType", { name: "FareTable" })],
    limits: [createLeftOut("top classes", { value: 3 })],
  },
  {
    of: "the places and the values of the same decision",
    judgeType: "judge-simplicity-decision",
    id: "A3",
    declaration: SAME_DECISION,
    items: [createItem("searchedLanguageFamily", { name: "jvm" }), createItem("sameWords", { kind: "LITERAL", name: "KH-OS-NIGHT" }, [createItem("foundPlace", { place: createPlace(9, 9, "ferry/Other.java"), text: "night" })])],
    limits: [createLeftOut("places", { value: 4 }), createLeftOut("values that it reads", { value: 2 }), createLeftOut("values that it reads")],
  },
  {
    of: "a path from an entry",
    judgeType: "judge-correctness-validate-at-the-boundary",
    id: "A3",
    declaration: PATH_FROM_THE_ENTRY_METHOD,
    items: [createItem("line", LINE), createItem("entryMethod", { name: "CrossingController#next", place: createPlace(12, 14) }, [createItem("line", LINE)]), createItem("sink", { name: "save", ...LINE }, [createItem("call", { name: "save" })])],
    limits: [createLeftOut("start methods", { value: 2 }), createLeftOut("methods passed to", { value: 5 })],
  },
  {
    of: "the fills and the compared fields of an entry boundary",
    judgeType: "judge-design-entry-boundary",
    id: "A3",
    declaration: ENTRY_BOUNDARY,
    items: [
      createItem("application", { name: "ferry" }),
      createItem("enclosingType", { name: "Crossing", place: createPlace(3, 11) }, [createItem("displayName", { name: "Crossing" })]),
      createItem("line", LINE),
      createItem("callerApplication", { name: "web" }, [createItem("reachedAt", LINE)]),
    ],
    limits: [createLeftOut("fill places", { value: 2 }), createLeftOut("compared fields", { value: 1 })],
  },
];

for (const { of, ...planted } of LIMITS_THAT_NO_MESSAGE_PRINTS) {
  test(`should write the same message where a limit cut ${of}, because no message tells it`, () => {
    // when
    const { cut, whole } = writeWithAndWithout(planted);

    // then
    assert.equal(cut, whole);
  });
}

test("should leave a section that the slice had no room for out of the message with no word on it", () => {
  // given
  const section = createItem("section", { name: "ownLines" }, [createItem("line", LINE)]);
  const judgeCall = { id: "U1", judgeType: "judge-simplicity-method", checkIds: ["S2", "S5"], target: { ids: ["A3"] } };
  const write = items => {
    const { given } = createPlannedReview({ judgeCalls: [judgeCall] });
    const enrichments = Object.assign(Object.create(given.enrichments), { findEnrichment: (declaration, target) => (declaration === SLICE ? SLICE.createEnrichment(items, target) : given.enrichments.findEnrichment(declaration, target)), findEnrichmentOfTheRun: () => undefined });
    return writeTextOfTheJudge(new TargetAbstractionIds(["A3"]), judgeCall, { ...given, enrichments, writeFileBeside: () => "beside.md" });
  };

  // when
  const cut = write([section, createLeftOut("calledBodies")]);

  // then
  assert.equal(cut, write([section]));
  assert.doesNotMatch(cut, /calledBodies/);
});

test("should print the limits that a message of today prints", () => {
  // given
  const stopped = createItem("sameWords", { kind: "LITERAL", name: "KH-OS-NIGHT" }, [createItem("foundPlace", { place: createPlace(9, 9, "ferry/Other.java"), text: "night" }), createLeftOut("places")]);

  // when
  const { cut } = writeWithAndWithout({ judgeType: "judge-simplicity-decision", id: "A3", declaration: SAME_DECISION, items: [createItem("searchedLanguageFamily", { name: "jvm" }), stopped], limits: [createLeftOut("minified files", { value: 6 })] });

  // then
  assert.match(cut, /^Language family: jvm · minified skipped: 6$/m);
  assert.match(cut, /^Stopped: line limit$/m);
  assert.ok(cut.includes(FILE));
});
