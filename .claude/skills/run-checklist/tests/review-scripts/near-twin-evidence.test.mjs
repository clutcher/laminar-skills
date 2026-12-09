import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

const runFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const runFolder of runFolders) fs.rmSync(runFolder, { recursive: true, force: true });
});

const placeListOfTheNearTwin = (base, change) => {
  const { repository } = scratchChange(base, change);
  const runFolder = createTemporaryFolder("laminar-near-twin-evidence-run-");
  runFolders.push(runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  new PrepareStep(extracted).run().writeTo(runFolder);
  const folder = path.join(runFolder, "code-under-review");
  const texts = fs.readdirSync(folder).filter(name => name.endsWith("-judge-simplicity-decision.md")).map(name => fs.readFileSync(path.join(folder, name), "utf8"));
  const text = texts.find(written => written.includes("\nNear twin "));
  return text ? text.slice(text.indexOf("Near twin "), text.indexOf("Repository root: ")).trimEnd().split("\n") : [];
};

const isAGroupHead = line => !line.startsWith("-") && !line.startsWith(" ");

const orderTheTypeNamesOfTheHead = head => head.replace(/^Mapped between `(.+)` and `(.+)`/, (_, left, right) => `Mapped between ${[left, right].sort().map(name => `\`${name}\``).join(" and ")}`);

const evidenceGroupsOf = placeList => {
  const groups = [];
  for (const line of placeList.slice(placeList.findIndex(line => line.startsWith("Named in other modules")))) {
    if (isAGroupHead(line)) groups.push([orderTheTypeNamesOfTheHead(line)]);
    else groups[groups.length - 1].push(line);
  }
  return groups.sort((left, right) => (left[0] < right[0] ? -1 : 1));
};

const NURSERY = "greenhouse/src/greenhouse/nursery";
const MARKET = "greenhouse/src/greenhouse/market";

const greenhouseBase = {
  "greenhouse/pyproject.toml": ["[project]", "name = \"greenhouse\"", "version = \"1.0.0\""],
  "greenhouse/src/greenhouse/__init__.py": [""],
  [`${NURSERY}/__init__.py`]: [""],
  [`${MARKET}/__init__.py`]: [""],
};

const seedTray = [
  "from dataclasses import dataclass",
  "",
  "",
  "@dataclass",
  "class SeedTray:",
  "    code: str",
  "    variety: str",
  "    sown: str",
  "    count: int",
  "",
  "    def is_full(self) -> bool:",
  "        return self.count >= 48",
];

const seedTraySummary = [
  "from dataclasses import dataclass",
  "",
  "",
  "@dataclass(frozen=True)",
  "class SeedTraySummary:",
  "    code: str",
  "    variety: str",
  "    sown: str",
  "    count: int",
];

const nurseryApi = [
  "from greenhouse.nursery.trays import SeedTray",
  "from greenhouse.nursery.summaries import SeedTraySummary",
  "",
  "",
  "def summary_of(tray: SeedTray) -> SeedTraySummary:",
  "    return SeedTraySummary(code=tray.code, variety=tray.variety, sown=tray.sown, count=tray.count)",
  "",
  "",
  "def tray_of(summary: SeedTraySummary) -> SeedTray:",
  "    return SeedTray(code=summary.code, variety=summary.variety, sown=summary.sown, count=summary.count)",
];

const marketStall = [
  "from greenhouse.nursery.summaries import SeedTraySummary",
  "",
  "",
  "def seedlings_for_sale(summaries: list[SeedTraySummary]) -> int:",
  "    return sum(summary.count for summary in summaries)",
];

test("should show the file of another module that imports the summary and both functions that map between the tray and its summary", () => {
  // given
  const change = {
    [`${NURSERY}/trays.py`]: seedTray,
    [`${NURSERY}/summaries.py`]: seedTraySummary,
    [`${NURSERY}/api.py`]: nurseryApi,
    [`${MARKET}/stall.py`]: marketStall,
  };

  // when
  const evidence = evidenceGroupsOf(placeListOfTheNearTwin(greenhouseBase, change));

  // then
  assert.deepEqual(evidence, [
    ["Mapped between `SeedTray` and `SeedTraySummary`:",
      `- same module · ${NURSERY}/api.py:5: def summary_of(tray: SeedTray) -> SeedTraySummary:`,
      "  6: return SeedTraySummary(code=tray.code, variety=tray.variety, sown=tray.sown, count=tray.count)",
      `- same module · ${NURSERY}/api.py:9: def tray_of(summary: SeedTraySummary) -> SeedTray:`,
      "  10: return SeedTray(code=summary.code, variety=summary.variety, sown=summary.sown, count=summary.count)"],
    ["Named in other modules · `SeedTraySummary`:",
      `- module \`${MARKET}\` · ${MARKET}/stall.py:1: from greenhouse.nursery.summaries import SeedTraySummary`],
    ["Named in other modules · `SeedTray`: none"],
  ]);
});

const ORCHARD = "orchard/src/main/java/com/example/orchard";
const PICKING = `${ORCHARD}/picking`;

const orchardBase = {
  "orchard/pom.xml": ["<project><artifactId>orchard</artifactId></project>"],
  [`${ORCHARD}/OrchardApplication.java`]: [
    "package com.example.orchard;",
    "",
    "public class OrchardApplication {",
    "}",
  ],
};

test("should say that no module names either record and that nothing maps between them when 2 records of 1 crate sit in the same module", () => {
  // given
  const change = {
    [`${PICKING}/model/FruitCrate.java`]: [
      "package com.example.orchard.picking.model;",
      "",
      "public record FruitCrate(String crateCode, String fruitVariety, int weightGrams, String pickedOn) {",
      "",
      "    public boolean isHeavy() {",
      "        return weightGrams > 20000;",
      "    }",
      "}",
    ],
    [`${PICKING}/model/CrateEntry.java`]: [
      "package com.example.orchard.picking.model;",
      "",
      "public record CrateEntry(String crateCode, String fruitVariety, int weightGrams, String pickedOn) {",
      "}",
    ],
    [`${PICKING}/CrateLog.java`]: [
      "package com.example.orchard.picking;",
      "",
      "import com.example.orchard.picking.model.CrateEntry;",
      "import com.example.orchard.picking.model.FruitCrate;",
      "import java.util.List;",
      "",
      "public interface CrateLog {",
      "",
      "    void save(FruitCrate crate);",
      "",
      "    List<CrateEntry> entriesOfDay(String pickedOn);",
      "}",
    ],
  };

  // when
  const evidence = evidenceGroupsOf(placeListOfTheNearTwin(orchardBase, change));

  // then
  assert.deepEqual(evidence, [
    ["Mapped between `CrateEntry` and `FruitCrate`: none"],
    ["Named in other modules · `CrateEntry`: none"],
    ["Named in other modules · `FruitCrate`: none"],
  ]);
});

const FERRIES = "harbour/src/ferries";
const TICKETS = "harbour/src/tickets";

const harbourBase = {
  "harbour/package.json": ["{ \"name\": \"harbour\", \"version\": \"1.0.0\" }"],
  "harbour/tsconfig.json": ["{ \"compilerOptions\": { \"strict\": true } }"],
  [`${FERRIES}/index.ts`]: ["export const FERRIES_MODULE = \"ferries\";"],
  [`${TICKETS}/index.ts`]: ["export const TICKETS_MODULE = \"tickets\";"],
};

test("should show the file of another module that names the crossing note and say that nothing maps between the note and the crossing", () => {
  // given
  const change = {
    [`${FERRIES}/crossing.ts`]: [
      "export class Crossing {",
      "  readonly crossingCode: string;",
      "  readonly departsAt: Date;",
      "  readonly vesselName: string;",
      "  readonly passengerCount: number;",
      "",
      "  constructor(crossingCode: string, departsAt: Date, vesselName: string, passengerCount: number) {",
      "    this.crossingCode = crossingCode;",
      "    this.departsAt = departsAt;",
      "    this.vesselName = vesselName;",
      "    this.passengerCount = passengerCount;",
      "  }",
      "",
      "  isCrowded(): boolean {",
      "    return this.passengerCount > 400;",
      "  }",
      "}",
    ],
    [`${FERRIES}/crossing-note.ts`]: [
      "export class CrossingNote {",
      "  readonly crossingCode: string;",
      "  readonly departsAt: Date;",
      "  readonly vesselName: string;",
      "  readonly passengerCount: number;",
      "",
      "  constructor(crossingCode: string, departsAt: Date, vesselName: string, passengerCount: number) {",
      "    this.crossingCode = crossingCode;",
      "    this.departsAt = departsAt;",
      "    this.vesselName = vesselName;",
      "    this.passengerCount = passengerCount;",
      "  }",
      "}",
    ],
    [`${TICKETS}/boarding-desk.ts`]: [
      "import { CrossingNote } from \"../ferries/crossing-note\";",
      "",
      "export function seatsLeft(note: CrossingNote, seats: number): number {",
      "  return seats - note.passengerCount;",
      "}",
    ],
  };

  // when
  const evidence = evidenceGroupsOf(placeListOfTheNearTwin(harbourBase, change));

  // then
  assert.deepEqual(evidence, [
    ["Mapped between `Crossing` and `CrossingNote`: none"],
    ["Named in other modules · `CrossingNote`:",
      `- module \`${TICKETS}\` · ${TICKETS}/boarding-desk.ts:1: import { CrossingNote } from "../ferries/crossing-note";`],
    ["Named in other modules · `Crossing`: none"],
  ]);
});
