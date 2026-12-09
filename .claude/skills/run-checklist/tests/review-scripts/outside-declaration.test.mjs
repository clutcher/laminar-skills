import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolvedGraphOfFiles, WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader, CHANGE_MODES } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { RepositoryText } = await import(path.join(scripts, "code/index.mjs"));
const { OutsideDeclarations } = await import(path.join(scripts, "review/prepare/abstractions/OutsideDeclarations.mjs"));
const { ReferencePlaces } = await import(path.join(scripts, "review/prepare/abstractions/references/ReferencePlaces.mjs"));
const { CodeGraph } = await import(path.join(scripts, "code/graph/CodeGraph.mjs"));
const { SliceLines } = await import(path.join(scripts, "review/merge/lines/SliceLines.mjs"));

const JAVA = "bikes/src/main/java/com/example/bikes";

const DOCK_NOTICE_JAVA = [
  "package com.example.bikes.notice;",
  "",
  "public sealed interface DockNotice {",
  "",
  "    record DockFull(String dockId)",
  "        implements DockNotice {}",
  "",
  "    record DockEmpty(String dockId)",
  "        implements DockNotice {}",
  "}",
];

const STATION_JAVA = [
  "package com.example.bikes.station;",
  "",
  "public class Station {",
  "    public static class Bay {",
  "        public record Slot(int number) {}",
  "    }",
  "}",
];

const RIDE_SERVICE_JAVA_BASE = [
  "package com.example.bikes.ride;",
  "",
  "import java.util.List;",
  "import com.example.bikes.notice.DockNotice;",
  "",
  "public class RideService {",
  "    public boolean canReturn(List<DockNotice> notices) {",
  "        return true;",
  "    }",
  "}",
];

const RIDE_SERVICE_JAVA_CHANGED = [
  "package com.example.bikes.ride;",
  "",
  "import java.util.List;",
  "import com.example.bikes.notice.DockNotice;",
  "import com.example.bikes.notice.DockNotice.DockFull;",
  "import com.example.bikes.station.Station.Bay.Slot;",
  "",
  "public class RideService {",
  "    public boolean canReturn(List<DockNotice> notices) {",
  "        return notices.stream().noneMatch(DockFull.class::isInstance);",
  "    }",
  "",
  "    public Slot firstSlot() {",
  "        return new Slot(1);",
  "    }",
  "}",
];

const DOCK_NOTICE_KOTLIN = [
  "package com.example.bikes.warning",
  "",
  "sealed interface DockWarning {",
  "    data class DockJammed(val dockId: String) : DockWarning",
  "}",
];

const RETURN_POLICY_KOTLIN_BASE = [
  "package com.example.bikes.ride",
  "",
  "class ReturnPolicy {",
  "    fun accepts(warnings: List<Any>): Boolean = true",
  "}",
];

const RETURN_POLICY_KOTLIN_CHANGED = [
  "package com.example.bikes.ride",
  "",
  "import com.example.bikes.warning.DockWarning.DockJammed",
  "",
  "class ReturnPolicy {",
  "    fun accepts(warnings: List<Any>): Boolean = warnings.none { it is DockJammed }",
  "}",
];

const RENTAL_PLAN_TS = [
  "export class DayPass {",
  "  constructor(readonly riderId: string) {}",
  "}",
  "",
  "export namespace RentalPlan {",
  "  export class MonthPass {",
  "    constructor(readonly riderId: string) {}",
  "  }",
  "}",
];

const CHECKOUT_TS_BASE = [
  "export function priceOf(plans: unknown[]): number {",
  "  return 0;",
  "}",
];

const CHECKOUT_TS_CHANGED = [
  "import { DayPass } from \"./RentalPlan\";",
  "",
  "export function priceOf(plans: unknown[]): number {",
  "  return plans.some(plan => plan instanceof DayPass) ? 5 : 0;",
  "}",
];

const TARIFFS_PY = [
  "class NightTariff:",
  "    def __init__(self, rate):",
  "        self.rate = rate",
  "",
  "",
  "class Tariffs:",
  "    class PeakTariff:",
  "        def __init__(self, rate):",
  "            self.rate = rate",
];

const FARE_PY_BASE = [
  "def fare_of(tariffs):",
  "    return 0",
];

const FARE_PY_CHANGED = [
  "from bikes.fares.Tariffs import NightTariff",
  "",
  "",
  "def fare_of(tariffs):",
  "    return 1 if any(isinstance(tariff, NightTariff) for tariff in tariffs) else 0",
];

const DOCK_ALERT_CS = [
  "namespace Bikes.Alerts",
  "{",
  "    public abstract record DockAlert",
  "    {",
  "        public sealed record DockOffline(string DockId) : DockAlert;",
  "    }",
  "",
  "    public sealed record DockOnline(string DockId);",
  "}",
];

const RIDE_CS_BASE = [
  "namespace Bikes.Rides",
  "{",
  "    public class Ride",
  "    {",
  "        public bool CanEnd(object alert) => true;",
  "    }",
  "}",
];

const RIDE_CS_CHANGED = [
  "using DockOffline = Bikes.Alerts.DockAlert.DockOffline;",
  "",
  "namespace Bikes.Rides",
  "{",
  "    public class Ride",
  "    {",
  "        public bool CanEnd(object alert) => alert is not DockOffline;",
  "    }",
  "}",
];

const DOCK_STATE_RS = [
  "pub struct DockOpen {",
  "    pub dock_id: String,",
  "}",
  "",
  "pub mod faults {",
  "    pub struct DockLocked {",
  "        pub dock_id: String,",
  "    }",
  "}",
];

const DOCK_EVENT_GO = [
  "package alerts",
  "",
  "type DockCharging struct {",
  "\tDockID string",
  "}",
];

const BASE = {
  [`${JAVA}/notice/DockNotice.java`]: DOCK_NOTICE_JAVA,
  [`${JAVA}/station/Station.java`]: STATION_JAVA,
  [`${JAVA}/ride/RideService.java`]: RIDE_SERVICE_JAVA_BASE,
  [`${JAVA}/warning/DockWarning.kt`]: DOCK_NOTICE_KOTLIN,
  [`${JAVA}/ride/ReturnPolicy.kt`]: RETURN_POLICY_KOTLIN_BASE,
  "web/src/plans/RentalPlan.ts": RENTAL_PLAN_TS,
  "web/src/plans/checkout.ts": CHECKOUT_TS_BASE,
  "bikes/fares/Tariffs.py": TARIFFS_PY,
  "bikes/fares/fare.py": FARE_PY_BASE,
  "Bikes/Alerts/DockAlert.cs": DOCK_ALERT_CS,
  "Bikes/Rides/Ride.cs": RIDE_CS_BASE,
  "docks/src/dock_state.rs": DOCK_STATE_RS,
  "alerts/dock_event.go": DOCK_EVENT_GO,
};

const CHANGE = {
  [`${JAVA}/ride/RideService.java`]: RIDE_SERVICE_JAVA_CHANGED,
  [`${JAVA}/ride/ReturnPolicy.kt`]: RETURN_POLICY_KOTLIN_CHANGED,
  "web/src/plans/checkout.ts": CHECKOUT_TS_CHANGED,
  "bikes/fares/fare.py": FARE_PY_CHANGED,
  "Bikes/Rides/Ride.cs": RIDE_CS_CHANGED,
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-outside-declaration-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const runOf = extract => {
  const runFolder = createTemporaryFolder("laminar-outside-declaration-run-");
  const step = new WalkedExtract(extract);
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { runFolder, extracted, prepared };
};

const bikes = repositoryOf(BASE, CHANGE);
const bikesRun = runOf(ChangeReader.createFromRevisions(bikes, "main...change", [], []));
const bikesGraph = CodeGraph.createFromJSON(JSON.parse(fs.readFileSync(path.join(bikesRun.runFolder, "code-graph.json"), "utf8")));
const bikesSearch = new RepositoryText(bikes, CHANGE_MODES.REPOSITORY, [], { graph: bikesGraph });

test.after(() => {
  for (const folder of [bikes, bikesRun.runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});

const classCodeUnderReviewOf = (run, displayName) => run.prepared.codeUnderReview
  .find(codeUnderReview => codeUnderReview.displayName === displayName && codeUnderReview.judgeType === "judge-simplicity-class");

const inputOf = (run, displayName) => {
  const classCodeUnderReview = classCodeUnderReviewOf(run, displayName);
  return fs.readFileSync(path.join(run.runFolder, "code-under-review", `${classCodeUnderReview.id}-judge-simplicity-class.md`), "utf8");
};

const declarationBlockOf = text => {
  const lines = text.split("\n");
  const start = lines.findIndex(line => line.startsWith("Declaration:"));
  if (start < 0) return [];
  const block = [lines[start]];
  for (let at = start + 1; at < lines.length && lines[at].startsWith("- "); at++) block.push(lines[at]);
  return block;
};


test("should list the declaring line and the head of the enclosing type when the change uses a nested Java record by its bare name", () => {
  // given
  const input = inputOf(bikesRun, "DockNotice.DockFull");

  // when
  const block = declarationBlockOf(input);

  // then
  assert.deepEqual(block, [
    "Declaration:",
    `- ${JAVA}/notice/DockNotice.java:5: record DockFull(String dockId)`,
    `- ${JAVA}/notice/DockNotice.java:3: public sealed interface DockNotice {`,
  ]);
});

test("should list every enclosing type outermost first when the Java type sits two types deep", () => {
  // given
  const input = inputOf(bikesRun, "Bay.Slot");

  // when
  const block = declarationBlockOf(input);

  // then
  assert.deepEqual(block, [
    "Declaration:",
    `- ${JAVA}/station/Station.java:5: public record Slot(int number) {}`,
    `- ${JAVA}/station/Station.java:3: public class Station {`,
    `- ${JAVA}/station/Station.java:4: public static class Bay {`,
  ]);
});

test("should list the declaring line and the enclosing interface when the change uses a nested Kotlin class by its bare name", () => {
  // given
  const input = inputOf(bikesRun, "DockWarning.DockJammed");

  // when
  const block = declarationBlockOf(input);

  // then
  assert.deepEqual(block, [
    "Declaration:",
    `- ${JAVA}/warning/DockWarning.kt:4: data class DockJammed(val dockId: String) : DockWarning`,
    `- ${JAVA}/warning/DockWarning.kt:3: sealed interface DockWarning {`,
  ]);
});

test("should list the declaring line and the enclosing type and no namespace line when the change uses a nested C# record by its bare name", () => {
  // given
  const input = inputOf(bikesRun, "DockAlert.DockOffline");

  // when
  const block = declarationBlockOf(input);

  // then
  assert.deepEqual(block, [
    "Declaration:",
    "- Bikes/Alerts/DockAlert.cs:5: public sealed record DockOffline(string DockId) : DockAlert;",
    "- Bikes/Alerts/DockAlert.cs:3: public abstract record DockAlert",
  ]);
});

test("should list only the declaring line when the change imports a top-level TypeScript class by name", () => {
  // given
  const input = inputOf(bikesRun, "RentalPlan.DayPass");

  // when
  const block = declarationBlockOf(input);

  // then
  assert.deepEqual(block, ["Declaration:", "- web/src/plans/RentalPlan.ts:1: export class DayPass {"]);
});

test("should list only the declaring line when the change imports a top-level Python class by name", () => {
  // given
  const input = inputOf(bikesRun, "Tariffs.NightTariff");

  // when
  const block = declarationBlockOf(input);

  // then
  assert.deepEqual(block, ["Declaration:", "- bikes/fares/Tariffs.py:1: class NightTariff:"]);
});

test("should read a listed declaration line back for the call that holds it and for no other call", () => {
  // given
  const prepared = JSON.parse(fs.readFileSync(path.join(bikesRun.runFolder, "prepare.json"), "utf8"));
  const sliceLines = new SliceLines(bikesRun.runFolder, prepared);
  const classCodeUnderReview = classCodeUnderReviewOf(bikesRun, "DockNotice.DockFull");
  const otherCodeUnderReview = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.id !== classCodeUnderReview.id && !(codeUnderReview.outsideDeclaration && codeUnderReview.outsideDeclaration.lines.length));
  const noticeFile = `${JAVA}/notice/DockNotice.java`;

  // when
  const read = sliceLines.readTextOfTheCodeUnderReview(classCodeUnderReview.id, noticeFile, 6);
  const refused = sliceLines.readTextOfTheCodeUnderReview(otherCodeUnderReview.id, noticeFile, 6);

  // then
  assert.equal(read, "implements DockNotice {}");
  assert.equal(refused, "");
});

test("should write no declaration label for any call on a class the change itself declares", () => {
  // given
  const everyCodeUnderReview = bikesRun.prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.changeKind !== "REFERENCE");

  // when
  const labelled = everyCodeUnderReview.filter(codeUnderReview => fs.readFileSync(path.join(bikesRun.runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8").includes("Declaration:"));

  // then
  assert.deepEqual(labelled.map(codeUnderReview => codeUnderReview.displayName), []);
});

test("should write that no declaration was found when the repository declares no type of the used name", () => {
  // given
  const repository = repositoryOf(
    { [`${JAVA}/ride/RideService.java`]: RIDE_SERVICE_JAVA_BASE },
    { [`${JAVA}/ride/RideService.java`]: RIDE_SERVICE_JAVA_CHANGED },
  );
  const run = runOf(ChangeReader.createFromRevisions(repository, "main...change", [], []));

  // when
  const block = declarationBlockOf(inputOf(run, "DockNotice.DockFull"));

  // then
  assert.deepEqual(block, ["Declaration: none"]);
  for (const folder of [repository, run.runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});

test("should write no declaration label when the used type is declared in a file the change touches", () => {
  // given
  const repository = repositoryOf(
    { [`${JAVA}/ride/RideService.java`]: RIDE_SERVICE_JAVA_BASE, [`${JAVA}/notice/DockNotice.java`]: DOCK_NOTICE_JAVA },
    { [`${JAVA}/ride/RideService.java`]: RIDE_SERVICE_JAVA_CHANGED, [`${JAVA}/notice/DockNotice.java`]: [...DOCK_NOTICE_JAVA.slice(0, -1), "", "    record DockRepaired(String dockId)", "        implements DockNotice {}", "}"] },
  );
  const run = runOf(ChangeReader.createFromRevisions(repository, "main...change", [], []));

  // when
  const block = declarationBlockOf(inputOf(run, "DockNotice.DockFull"));

  // then
  assert.deepEqual(block, []);
  for (const folder of [repository, run.runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});

const DECLARED_IN_EVERY_LANGUAGE = {
  "Bikes/Alerts/DockAlert.cs": DOCK_ALERT_CS,
  "Bikes/Rides/Ride.cs": [
    "using DockOffline = Bikes.Alerts.DockAlert.DockOffline;",
    "",
    "namespace Bikes.Rides",
    "{",
    "    public class Ride",
    "    {",
    "        public bool CanEnd(object alert) => alert is not DockOffline && alert is not DockOnline;",
    "    }",
    "}",
  ],
  "web/src/plans/RentalPlan.ts": RENTAL_PLAN_TS,
  "web/src/plans/checkout.ts": [
    "import { RentalPlan } from \"./RentalPlan\";",
    "",
    "export function priceOf(plans: unknown[]): number {",
    "  return plans.some(plan => plan instanceof RentalPlan.MonthPass) ? 5 : 0;",
    "}",
  ],
  "bikes/fares/Tariffs.py": TARIFFS_PY,
  "bikes/fares/fare.py": [
    "from bikes.fares.Tariffs import Tariffs",
    "",
    "",
    "def fare_of(tariffs):",
    "    return 1 if any(isinstance(tariff, Tariffs.PeakTariff) for tariff in tariffs) else 0",
  ],
  "docks/src/dock_state.rs": DOCK_STATE_RS,
  "docks/src/ride.rs": [
    "pub fn can_end(locked: &faults::DockLocked, open: &DockOpen) -> bool {",
    "    true",
    "}",
  ],
  "alerts/dock_event.go": DOCK_EVENT_GO,
  "alerts/ride.go": [
    "package alerts",
    "",
    "func canEnd(state DockCharging) bool {",
    "\treturn true",
    "}",
  ],
};

test("should find the declaration and its enclosing types for a nested and a top-level type in every language that has them, through the references of the file that uses it", () => {
  // given
  const graph = resolvedGraphOfFiles(DECLARED_IN_EVERY_LANGUAGE);
  const declarations = new OutsideDeclarations(graph, new ReferencePlaces(graph, filePath => DECLARED_IN_EVERY_LANGUAGE[filePath] || null));
  const asked = [
    ["nested C#", "DockOffline", "DockAlert", "Bikes/Rides/Ride.cs"],
    ["top-level C#", "DockOnline", "", "Bikes/Rides/Ride.cs"],
    ["nested TypeScript", "MonthPass", "RentalPlan", "web/src/plans/checkout.ts"],
    ["nested Python", "PeakTariff", "Tariffs", "bikes/fares/fare.py"],
    ["nested Rust", "DockLocked", "faults", "docks/src/ride.rs"],
    ["top-level Rust", "DockOpen", "", "docks/src/ride.rs"],
    ["top-level Go", "DockCharging", "", "alerts/ride.go"],
    ["not used by the file", "DockOnline", "", "alerts/ride.go"],
  ];

  // when
  const listed = Object.fromEntries(asked.map(([language, name, enclosingTypeName, usedFrom]) => [language, (declarations.findTypeDeclaration({ name, enclosingTypeName, usedFrom }, new Set()) || { lines: [] })
    .lines.map(place => `${place.path}:${place.line}: ${place.text}`)]));

  // then
  assert.deepEqual(listed, {
    "nested C#": [
      "Bikes/Alerts/DockAlert.cs:5: public sealed record DockOffline(string DockId) : DockAlert;",
      "Bikes/Alerts/DockAlert.cs:3: public abstract record DockAlert",
    ],
    "top-level C#": ["Bikes/Alerts/DockAlert.cs:8: public sealed record DockOnline(string DockId);"],
    "nested TypeScript": ["web/src/plans/RentalPlan.ts:6: export class MonthPass {", "web/src/plans/RentalPlan.ts:5: export namespace RentalPlan {"],
    "nested Python": ["bikes/fares/Tariffs.py:7: class PeakTariff:", "bikes/fares/Tariffs.py:6: class Tariffs:"],
    "nested Rust": ["docks/src/dock_state.rs:6: pub struct DockLocked {"],
    "top-level Rust": ["docks/src/dock_state.rs:1: pub struct DockOpen {"],
    "top-level Go": ["alerts/dock_event.go:3: type DockCharging struct {"],
    "not used by the file": [],
  });
});
