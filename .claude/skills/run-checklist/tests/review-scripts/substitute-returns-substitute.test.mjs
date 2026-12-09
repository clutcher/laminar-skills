import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const { graphOfFiles, referencePlacesOfFiles } = await import("./scratch-change.mjs");

const { TestFrictionWalk, selectMethodFriction } = await import(path.join(scripts, "review/prepare/abstractions/walks/testing/TestFrictionWalk.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

const JAVA_CLASS = "harbour-ferry/src/main/java/com/example/ferry/boarding/BoardingGate.java";
const JAVA_TEST = "harbour-ferry/src/test/java/com/example/ferry/boarding/BoardingGateTest.java";
const TS_CLASS = "ferry-web/src/boarding/boardingGate.ts";
const TS_TEST = "ferry-web/src/boarding/boardingGate.spec.ts";
const PY_CLASS = "ferry_api/boarding/boarding_gate.py";
const PY_TEST = "ferry_api/tests/test_boarding_gate.py";

const exactlyNamedTest = testPath => ({ path: testPath, kind: "NAME", changedInTheChange: false, exactFileName: true });

const classAbstractionOf = (name, filePath, testPath) => ({ name, path: filePath, lines: { from: 1, to: 40 }, reachingTests: { known: true, ranked: [exactlyNamedTest(testPath)] } });

const frictionOf = (testPath, lines, classAbstraction) => {
  const files = { [testPath]: lines };
  const graph = graphOfFiles(files);
  return new TestFrictionWalk([], filePath => files[filePath] || null, referencePlacesOfFiles(files, graph), graph).collectFriction(classAbstraction);
};

const kindsAndTextsOf = friction => friction.map(frictionFact => [frictionFact.kind, frictionFact.text]);

test("should mark a Java test that stubs a chain of calls, returns a mock from a mock or asks for deep stubs", () => {
  // given
  const lines = [
    "class BoardingGateTest {",
    "    private final Sailing sailing = mock(Sailing.class, RETURNS_DEEP_STUBS);",
    "    private final Ticket ticket = Mockito.mock(Ticket.class);",
    "",
    "    @Test",
    "    void shouldRefuseBoardingWhenTheVesselIsFull() {",
    "        when(ticket.getSailing().getVessel().getCapacity()).thenReturn(120);",
    "        when(ticket.getPassenger()).thenReturn(mock(Passenger.class));",
    "        when(ticket.getCabin()).thenReturn(cabinMock);",
    "        when(ticket.fareCents()).thenReturn(4500);",
    "        assertFalse(new BoardingGate().admits(ticket));",
    "    }",
    "}",
  ];

  // when
  const friction = frictionOf(JAVA_TEST, lines, classAbstractionOf("BoardingGate", JAVA_CLASS, JAVA_TEST));

  // then
  assert.deepEqual(kindsAndTextsOf(friction), [
    ["SUBSTITUTE_RETURNS_SUBSTITUTE", "private final Sailing sailing = mock(Sailing.class, RETURNS_DEEP_STUBS);"],
    ["SUBSTITUTE_RETURNS_SUBSTITUTE", "when(ticket.getSailing().getVessel().getCapacity()).thenReturn(120);"],
    ["SUBSTITUTE_RETURNS_SUBSTITUTE", "when(ticket.getPassenger()).thenReturn(mock(Passenger.class));"],
    ["SUBSTITUTE_RETURNS_SUBSTITUTE", "when(ticket.getCabin()).thenReturn(cabinMock);"],
  ]);
});

test("should mark a TypeScript spec whose substitute returns an object of substitutes", () => {
  // given
  const lines = [
    "describe(\"BoardingGate\", () => {",
    "  it(\"refuses boarding when the vessel is full\", () => {",
    "    ticket.sailing = jest.fn().mockReturnValue({ vessel: jest.fn() });",
    "    ticket.fareCents = jest.fn().mockReturnValue(4500);",
    "    expect(new BoardingGate().admits(ticket)).toBe(false);",
    "  });",
    "});",
  ];

  // when
  const friction = frictionOf(TS_TEST, lines, classAbstractionOf("BoardingGate", TS_CLASS, TS_TEST));

  // then
  assert.deepEqual(kindsAndTextsOf(friction), [
    ["SUBSTITUTE_RETURNS_SUBSTITUTE", "ticket.sailing = jest.fn().mockReturnValue({ vessel: jest.fn() });"],
  ]);
});

test("should mark a pytest file that reaches through the return value of a substitute", () => {
  // given
  const lines = [
    "def test_refuses_boarding_when_the_vessel_is_full(mocker):",
    "    ticket = mocker.Mock()",
    "    ticket.sailing.return_value.vessel.capacity = 120",
    "    ticket.passenger.return_value = mocker.MagicMock()",
    "    ticket.fare_cents.return_value = 4500",
    "    assert not BoardingGate().admits(ticket)",
  ];

  // when
  const friction = frictionOf(PY_TEST, lines, classAbstractionOf("BoardingGate", PY_CLASS, PY_TEST));

  // then
  assert.deepEqual(kindsAndTextsOf(friction), [
    ["SUBSTITUTE_RETURNS_SUBSTITUTE", "ticket.sailing.return_value.vessel.capacity = 120"],
    ["SUBSTITUTE_RETURNS_SUBSTITUTE", "ticket.passenger.return_value = mocker.MagicMock()"],
  ]);
});

test("should give the method judge the substitutes that return substitutes beside the partial substitutes, and no other friction", () => {
  // given
  const classFriction = [
    { kind: "SETUP_GREW", path: JAVA_TEST, line: 4, text: "ticket = mock(Ticket.class);" },
    { kind: "PARTIAL_SUBSTITUTE", path: JAVA_TEST, line: 5, text: "gate = spy(new BoardingGate());" },
    { kind: "SUBSTITUTE_RETURNS_SUBSTITUTE", path: JAVA_TEST, line: 9, text: "when(ticket.getSailing().getVessel().getCapacity()).thenReturn(120);" },
    { kind: "PRIVATE_METHOD_REACHED", path: JAVA_TEST, line: 12, text: "Method seats = BoardingGate.class.getDeclaredMethod(\"freeSeats\");" },
  ];

  // when
  const kinds = selectMethodFriction(classFriction).map(frictionFact => frictionFact.kind);

  // then
  assert.deepEqual(kinds, ["PARTIAL_SUBSTITUTE", "SUBSTITUTE_RETURNS_SUBSTITUTE"]);
});

test("should write a substitute that returns a substitute under the words substitute returns substitute", () => {
  // given
  const codeUnderReview = {
    id: "U4",
    displayName: "BoardingGate#admits",
    scale: "METHOD",
    judgeType: "judge-simplicity-method",
    checks: [{ id: "S2" }, { id: "S5" }],
    facts: {},
    testFriction: [{ kind: "SUBSTITUTE_RETURNS_SUBSTITUTE", path: JAVA_TEST, line: 9, text: "when(ticket.getSailing().getVessel().getCapacity()).thenReturn(120);" }],
    slice: { need: "THE_MEMBER_AND_ITS_TYPE_HEADS", sections: [] },
  };

  // when
  const written = formatCodeUnderReviewText(selectSectionsReadByTheChecks(codeUnderReview));

  // then
  assert.ok(written.includes([
    "Test friction:",
    `- substitute returns substitute · ${JAVA_TEST}:9: when(ticket.getSailing().getVessel().getCapacity()).thenReturn(120);`,
  ].join("\n")));
});
