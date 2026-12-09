import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

test.after(removeScratchRepositories);

const MODEL = "observatory/src/main/java/com/example/observatory/model";
const TELESCOPE_SLOT = `${MODEL}/TelescopeSlot.java`;
const NIGHT_PLAN = `${MODEL}/NightPlan.java`;
const SLOT_SCHEDULER = "observatory/src/main/java/com/example/observatory/booking/SlotScheduler.java";

const telescopeSlot = [
  "package com.example.observatory.model;",
  "",
  "public record TelescopeSlot(",
  "    String telescopeId,",
  "    int queuePosition,",
  "    int minutes",
  ") {",
  "",
  "    public boolean isLong() {",
  "        return minutes > 60;",
  "    }",
  "}",
];

const nightPlan = [
  "package com.example.observatory.model;",
  "",
  "import java.time.LocalDate;",
  "",
  "public class NightPlan {",
  "",
  "    private final LocalDate night;",
  "    private final String siteCode;",
  "",
  "    public NightPlan(LocalDate night, String siteCode) {",
  "        this.night = night;",
  "        this.siteCode = siteCode;",
  "    }",
  "}",
];

const slotScheduler = [
  "package com.example.observatory.booking;",
  "",
  "import com.example.observatory.model.NightPlan;",
  "import com.example.observatory.model.TelescopeSlot;",
  "import java.util.HashMap;",
  "import java.util.Map;",
  "",
  "public class SlotScheduler {",
  "",
  "    private final Map<BookingKey, Integer> bookedMinutes = new HashMap<>();",
  "",
  "    public void book(NightPlan plan, TelescopeSlot slot) {",
  "        bookedMinutes.merge(new BookingKey(plan, slot), slot.minutes(), Integer::sum);",
  "    }",
  "",
  "    private record BookingKey(NightPlan plan, TelescopeSlot slot) {}",
  "}",
];

const THE_BASE = { [TELESCOPE_SLOT]: telescopeSlot, [NIGHT_PLAN]: nightPlan };

const sliceSectionOf = (tree, name, sectionName) => {
  const abstraction = tree.listEveryAbstraction().find(given => given.name === name && given.scale === "CLASS");
  return (abstraction.slice.sections.find(section => section.section === sectionName) || { lines: [] }).lines;
};

test("should show the components of the slot and the fields of the plan that a booking key holds", () => {
  // given
  const tree = extractedChange(THE_BASE, { [SLOT_SCHEDULER]: slotScheduler });

  // when
  const shown = sliceSectionOf(tree, "BookingKey", "fieldTypeHeads");

  // then
  assert.deepEqual(shown, [
    `${NIGHT_PLAN}:5: public class NightPlan {`,
    `${NIGHT_PLAN}:7: private final LocalDate night;`,
    `${NIGHT_PLAN}:8: private final String siteCode;`,
    `${TELESCOPE_SLOT}:3: public record TelescopeSlot(`,
    `${TELESCOPE_SLOT}:4: String telescopeId,`,
    `${TELESCOPE_SLOT}:5: int queuePosition,`,
    `${TELESCOPE_SLOT}:6: int minutes`,
    `${TELESCOPE_SLOT}:7: ) {`,
  ]);
});

test("should show no field type a booking key holds when its types are declared in no file of the repository", () => {
  // given
  const keyOfOutsideTypes = slotScheduler.map(line => line.replace("private record BookingKey(NightPlan plan, TelescopeSlot slot) {}", "private record BookingKey(java.time.LocalDate night, String siteCode) {}"));

  // when
  const tree = extractedChange(THE_BASE, { [SLOT_SCHEDULER]: keyOfOutsideTypes });

  // then
  assert.deepEqual(sliceSectionOf(tree, "BookingKey", "fieldTypeHeads"), []);
});

test("should show no type the head of a booking key names outside its components", () => {
  // given
  const keyThatImplementsAPlan = slotScheduler.map(line => line.replace("private record BookingKey(NightPlan plan, TelescopeSlot slot) {}", "private record BookingKey(String telescopeId, int minutes) implements Comparable<NightPlan> {}"));

  // when
  const tree = extractedChange(THE_BASE, { [SLOT_SCHEDULER]: keyThatImplementsAPlan });

  // then
  assert.deepEqual(sliceSectionOf(tree, "BookingKey", "fieldTypeHeads"), []);
});

test("should give the types a booking key holds to the class judge and to no decision judge", () => {
  // given
  const tree = extractedChange(THE_BASE, { [SLOT_SCHEDULER]: slotScheduler });
  const bookingKey = tree.listEveryAbstraction().find(given => given.name === "BookingKey" && given.scale === "CLASS");
  const readBy = (judgeType, checkId) => selectSectionsReadByTheChecks({ judgeType, checks: [{ id: checkId }], slice: bookingKey.slice }).slice.sections.some(section => section.section === "fieldTypeHeads");

  // when
  const readByTheClassJudge = readBy("judge-simplicity-class", "S2");
  const readByThePerformanceJudge = readBy("judge-performance-abstraction", "P2");
  const readByTheDecisionJudge = readBy("judge-simplicity-decision", "S1");

  // then
  assert.equal(readByTheClassJudge, true);
  assert.equal(readByThePerformanceJudge, true);
  assert.equal(readByTheDecisionJudge, false);
});
