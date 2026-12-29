import test from "node:test";
import assert from "node:assert/strict";
import { asText, extractedChange, abstractionsOf, removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const LOCKER_REPORT_TEST = "lockers/src/test/java/com/example/lockers/LockerReportTest.java";

const overweightTest = [
  "    @Test",
  "    void shouldFlagLockerWhenParcelIsOverweight() {",
  "        Parcel parcel = Parcel.builder()",
  "            .weight(40)",
  "            .build();",
  "",
  "        LockerReport report = reporter.reportFor(parcel);",
  "",
  "        assertThat(report.flags())",
  "            .contains(\"Weight limit\")",
  "            .hasSize(1);",
  "    }",
];

const oversizedTest = [
  "    @Test",
  "    void shouldFlagLockerWhenParcelIsOversized() {",
  "        Parcel parcel = Parcel.builder()",
  "            .size(LARGE)",
  "            .build();",
  "",
  "        LockerReport report = reporter.reportFor(parcel);",
  "",
  "        assertThat(report.flags())",
  "            .hasSize(1);",
  "    }",
];

const heavyButFittingTest = [
  "",
  "    @Test",
  "    void shouldNotFlagLockerWhenParcelFitsButIsHeavy() {",
  "        Parcel parcel = Parcel.builder()",
  "            .size(SMALL)",
  "            .weight(40)",
  "            .build();",
  "",
  "        LockerReport report = reporter.reportFor(parcel);",
  "        String text = report.summary();",
  "",
  "        assertThat(report.flags()).isEmpty();",
  "        assertThat(text).isEmpty();",
  "    }",
];

const lockerReportTest = body => [
  "class LockerReportTest {",
  "    private final LockerReporter reporter = new LockerReporter();",
  "",
  ...body,
  "}",
];

const treeOfTheRename = () => extractedChange(
  { [LOCKER_REPORT_TEST]: lockerReportTest(overweightTest) },
  { [LOCKER_REPORT_TEST]: lockerReportTest([...oversizedTest, ...heavyButFittingTest]) },
);

test("should read a method the change renamed and altered inside once, under its new name, as a changed boundary, and make nothing under its old name", () => {
  // given
  const tree = treeOfTheRename();

  // when
  const methods = abstractionsOf(tree, LOCKER_REPORT_TEST).filter(abstraction => abstraction.scale === "METHOD").map(asText);

  // then
  assert.deepEqual(methods, [
    "METHOD LockerReportTest#shouldFlagLockerWhenParcelIsOversized BOUNDARY_CHANGED 5-14",
    "METHOD LockerReportTest#shouldNotFlagLockerWhenParcelFitsButIsHeavy CREATED 17-28",
  ]);
});

test("should keep the range of every local variable of a created method inside that method", () => {
  // given
  const tree = treeOfTheRename();

  // when
  const created = abstractionsOf(tree, LOCKER_REPORT_TEST).find(abstraction => abstraction.name === "shouldNotFlagLockerWhenParcelFitsButIsHeavy");
  const locals = created.innerAbstractions.filter(abstraction => abstraction.scale === "VARIABLE");

  // then
  assert.ok(locals.length > 0);
  for (const local of locals) {
    assert.ok(local.lines.from >= created.lines.from && local.lines.to <= created.lines.to, `${local.name} ${local.lines.from}-${local.lines.to}`);
  }
});
