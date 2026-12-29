import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";
import { planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const CABIN_PRICES = "ferry/src/main/java/com/example/ferry/cabins/CabinPriceCalculator.java";
const VEHICLE_PRICES = "ferry/src/main/java/com/example/ferry/vehicles/VehiclePriceCalculator.java";
const GATE_RULES = "ferry/src/main/java/com/example/ferry/boarding/GateClosingRules.java";
const GATE_NOTICES = "ferry/src/main/java/com/example/ferry/notices/GateClosingNotices.java";
const HARBOUR_TIDE_WARNING = "harbour/src/main/java/com/example/harbour/tides/TideWarning.java";
const HARBOUR_TIDE_BOARD = "harbour/src/main/java/com/example/harbour/tides/TideWarningBoard.java";
const FERRY_TIDE_WARNING = "ferry/src/main/java/com/example/ferry/tides/TideWarning.java";

const BASE = {
  [CABIN_PRICES]: [
    "package com.example.ferry.cabins;",
    "",
    "public class CabinPriceCalculator {",
    "    public int calculateCabinPrice(int nights) {",
    "        return nights * 80;",
    "    }",
    "}",
  ],
  [GATE_RULES]: [
    "package com.example.ferry.boarding;",
    "",
    "public class GateClosingRules {",
    "    public String gateStatus(int minutesBeforeDeparture) {",
    "        return minutesBeforeDeparture < 45 ? \"GATE_CLOSED\" : \"GATE_OPEN\";",
    "    }",
    "}",
  ],
  [HARBOUR_TIDE_WARNING]: [
    "package com.example.harbour.tides;",
    "",
    "public enum TideWarning {",
    "    LOW_WATER,",
    "    HIGH_WATER",
    "}",
  ],
  [HARBOUR_TIDE_BOARD]: [
    "package com.example.harbour.tides;",
    "",
    "public class TideWarningBoard {",
    "    public String headline() {",
    "        return \"Tides today\";",
    "    }",
    "}",
  ],
};

const CHANGE = {
  [VEHICLE_PRICES]: [
    "package com.example.ferry.vehicles;",
    "",
    "public class VehiclePriceCalculator {",
    "    public int calculateVehiclePrice(int lengthInMeters) {",
    "        return lengthInMeters * 12;",
    "    }",
    "}",
  ],
  [GATE_NOTICES]: [
    "package com.example.ferry.notices;",
    "",
    "public class GateClosingNotices {",
    "    private static final String CLOSED = \"GATE_CLOSED\";",
    "",
    "    public String noticeFor(String gateStatus) {",
    "        return CLOSED.equals(gateStatus) ? \"Boarding has ended\" : \"Boarding is open\";",
    "    }",
    "}",
  ],
  [FERRY_TIDE_WARNING]: [
    "package com.example.ferry.tides;",
    "",
    "public enum TideWarning {",
    "    LOW_WATER,",
    "    HIGH_WATER,",
    "    STORM_SURGE",
    "}",
  ],
};

const flatten = abstractions => abstractions.flatMap(abstraction => [abstraction, ...flatten(abstraction.innerAbstractions)]);

const { repository } = scratchChange(BASE, CHANGE);
const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
const extracted = step.writeTo(createTemporaryFolder("laminar-class-decision-run-"), step.run());
const review = planTheReviewOfTheRepository(repository);
const abstractionNamed = name => flatten(extracted.abstractions).find(abstraction => abstraction.name === name);
const listDecisionCalls = name => review.listJudgeCalls("judge-simplicity-decision").filter(call => call.name === name);

test.after(removeScratchRepositories);

test("should schedule no decision call for a class when only the names of other classes share words with its name", () => {
  // given
  const searchedKinds = abstractionNamed("VehiclePriceCalculator").sameDecisionAt.map(occurrence => occurrence.kind);

  // when
  const decisionCalls = listDecisionCalls("VehiclePriceCalculator");

  // then
  assert.deepEqual(searchedKinds, ["NAME_STEMS"]);
  assert.deepEqual(decisionCalls, []);
});

test("should still schedule a decision call for a method when only its name shares words with another method", () => {
  // given
  const searchedKinds = abstractionNamed("calculateVehiclePrice").sameDecisionAt.map(occurrence => occurrence.kind);

  // when
  const decisionCalls = listDecisionCalls("calculateVehiclePrice");

  // then
  assert.deepEqual(searchedKinds, ["NAME_STEMS"]);
  assert.equal(decisionCalls.length, 1);
  assert.ok(decisionCalls[0].text.includes(`${CABIN_PRICES}:`));
});

test("should give a class its decision call without the names of other classes when its lines hold a literal found elsewhere", () => {
  // given
  const searchedKinds = abstractionNamed("GateClosingNotices").sameDecisionAt.map(occurrence => occurrence.kind);

  // when
  const decisionCalls = listDecisionCalls("GateClosingNotices");

  // then
  assert.ok(searchedKinds.includes("NAME_STEMS"));
  assert.equal(decisionCalls.length, 1);
  assert.match(decisionCalls[0].text, /^Literal `/m);
  assert.doesNotMatch(decisionCalls[0].text, /^Name stems of/m);
  assert.ok(decisionCalls[0].text.includes(`${GATE_RULES}:`));
});

test("should schedule no decision call for a type when another file declares the same name and its lines hold nothing found elsewhere", () => {
  // given
  const searchedPaths = abstractionNamed("TideWarning").sameDecisionAt.flatMap(occurrence => occurrence.places).map(place => place.path);

  // when
  const decisionCalls = listDecisionCalls("TideWarning");

  // then
  assert.ok(searchedPaths.includes(HARBOUR_TIDE_BOARD));
  assert.ok(!searchedPaths.includes(HARBOUR_TIDE_WARNING));
  assert.deepEqual(decisionCalls, []);
});
