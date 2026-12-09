import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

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

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const ferryRepository = () => {
  const repository = createTemporaryFolder("laminar-class-decision-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, BASE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, CHANGE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const flatten = abstractions => {
  const found = [];
  const visit = abstraction => { found.push(abstraction); for (const child of abstraction.children) visit(child); };
  for (const root of abstractions) visit(root);
  return found;
};

const repository = ferryRepository();
const runFolder = createTemporaryFolder("laminar-class-decision-run-");
const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
const extracted = step.writeTo(runFolder, step.run());
const prepared = new PrepareStep(extracted).run();
const abstractionNamed = name => flatten(extracted.abstractions).find(abstraction => abstraction.name === name);
const decisionCodeUnderReviewOf = name => prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.track === "DECISION" && codeUnderReview.name === name);

test.after(() => {
  fs.rmSync(repository, { recursive: true, force: true });
  fs.rmSync(runFolder, { recursive: true, force: true });
});

test("should schedule no decision call for a class when only the names of other classes share words with its name", () => {
  // given
  const searchedKinds = abstractionNamed("VehiclePriceCalculator").sameDecisionAt.map(occurrence => occurrence.kind);

  // when
  const everyDecisionCodeUnderReview = decisionCodeUnderReviewOf("VehiclePriceCalculator");

  // then
  assert.deepEqual(searchedKinds, ["NAME_STEMS"]);
  assert.deepEqual(everyDecisionCodeUnderReview, []);
});

test("should still schedule a decision call for a method when only its name shares words with another method", () => {
  // given
  const searchedKinds = abstractionNamed("calculateVehiclePrice").sameDecisionAt.map(occurrence => occurrence.kind);

  // when
  const everyDecisionCodeUnderReview = decisionCodeUnderReviewOf("calculateVehiclePrice");

  // then
  assert.deepEqual(searchedKinds, ["NAME_STEMS"]);
  assert.equal(everyDecisionCodeUnderReview.length, 1);
  assert.ok(everyDecisionCodeUnderReview[0].sameDecisionAt[0].places.some(place => place.path === CABIN_PRICES));
});

test("should give a class its decision call without the names of other classes when its lines hold a literal found elsewhere", () => {
  // given
  const searchedKinds = abstractionNamed("GateClosingNotices").sameDecisionAt.map(occurrence => occurrence.kind);

  // when
  const everyDecisionCodeUnderReview = decisionCodeUnderReviewOf("GateClosingNotices");

  // then
  assert.ok(searchedKinds.includes("NAME_STEMS"));
  assert.equal(everyDecisionCodeUnderReview.length, 1);
  assert.deepEqual(everyDecisionCodeUnderReview[0].sameDecisionAt.map(occurrence => occurrence.kind), ["LITERAL"]);
  assert.ok(everyDecisionCodeUnderReview[0].sameDecisionAt[0].places.some(place => place.path === GATE_RULES));
});

test("should schedule no decision call for a type when another file declares the same name and its lines hold nothing found elsewhere", () => {
  // given
  const searchedPaths = abstractionNamed("TideWarning").sameDecisionAt.flatMap(occurrence => occurrence.places).map(place => place.path);

  // when
  const everyDecisionCodeUnderReview = decisionCodeUnderReviewOf("TideWarning");

  // then
  assert.ok(searchedPaths.includes(HARBOUR_TIDE_BOARD));
  assert.ok(!searchedPaths.includes(HARBOUR_TIDE_WARNING));
  assert.deepEqual(everyDecisionCodeUnderReview, []);
});
