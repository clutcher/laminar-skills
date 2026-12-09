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

const temporaryFolder = prefix => createTemporaryFolder(prefix);
const leftovers = [];

test.after(() => {
  for (const folder of leftovers) fs.rmSync(folder, { recursive: true, force: true });
});

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = temporaryFolder("laminar-io-reach-");
  leftovers.push(repository);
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

const cacheFolder = temporaryFolder("laminar-io-reach-cache-");
leftovers.push(cacheFolder);

const treeOf = (repository, options = {}) => {
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []), { indexCacheFolder: cacheFolder, ...options });
  return { step, tree: step.run() };
};

const methodNamed = (tree, name) => tree.listEveryAbstraction().find(abstraction => abstraction.scale === "METHOD" && abstraction.name === name);

const hopsAsText = result => result.hops.map(hop => `${hop.method} ${hop.call}`);

const endCallsAsText = result => result.endCalls.map(call => `${call.line} ${call.call}`);

const pairsOf = loops => loops.flatMap(loopReach => loopReach.ends.map(reached => ({ direction: loopReach.direction, loop: loopReach.loop, ...reached })));

const chainEndingIn = (chains, method) => chains.find(chain => chain.end.method === method);

const JAVA_MAIN = "lockers/src/main/java/com/example/lockers";

const javaFile = (folder, lines) => [`package com.example.lockers.${folder};`, "", ...lines];

const LOCKER_BASE = {
  [`${JAVA_MAIN}/assign/Parcel.java`]: javaFile("assign", ["public record Parcel(int size) {", "}"]),
  [`${JAVA_MAIN}/assign/LockerAssignment.java`]: javaFile("assign", [
    "import java.util.List;",
    "",
    "public class LockerAssignment {",
    "",
    "    private final LockerPlanner planner;",
    "    private final SizeLimitCache sizeLimits;",
    "",
    "    public LockerAssignment(LockerPlanner planner, SizeLimitCache sizeLimits) {",
    "        this.planner = planner;",
    "        this.sizeLimits = sizeLimits;",
    "    }",
    "",
    "    public int assignAll(List<Parcel> parcels) {",
    "        int assigned = 0;",
    "        return assigned;",
    "    }",
    "",
    "    private int pickLocker(Parcel parcel) {",
    "        return planner.planFor(parcel);",
    "    }",
    "}",
  ]),
  [`${JAVA_MAIN}/assign/LockerPlanner.java`]: javaFile("assign", [
    "public class LockerPlanner {",
    "",
    "    private final SlotFinder slotFinder;",
    "",
    "    public LockerPlanner(SlotFinder slotFinder) {",
    "        this.slotFinder = slotFinder;",
    "    }",
    "",
    "    public int planFor(Parcel parcel) {",
    "        return slotFinder.freeSlotFor(parcel.size());",
    "    }",
    "}",
  ]),
  [`${JAVA_MAIN}/assign/SlotFinder.java`]: javaFile("assign", ["public interface SlotFinder {", "    int freeSlotFor(int size);", "}"]),
  [`${JAVA_MAIN}/assign/DatabaseSlotFinder.java`]: javaFile("assign", [
    "public class DatabaseSlotFinder implements SlotFinder {",
    "",
    "    private final LockerSlotRepository lockerSlots;",
    "",
    "    public DatabaseSlotFinder(LockerSlotRepository lockerSlots) {",
    "        this.lockerSlots = lockerSlots;",
    "    }",
    "",
    "    @Override",
    "    public int freeSlotFor(int size) {",
    "        return lockerSlots.findFirstBySizeAndOccupiedFalse(size).number();",
    "    }",
    "}",
  ]),
  [`${JAVA_MAIN}/assign/LockerSlotRepository.java`]: javaFile("assign", [
    "public interface LockerSlotRepository extends JpaRepository<LockerSlot, Long> {",
    "    LockerSlot findFirstBySizeAndOccupiedFalse(int size);",
    "}",
  ]),
  [`${JAVA_MAIN}/assign/SlotQuery.java`]: javaFile("assign", [
    "public class SlotQuery {",
    "",
    "    private final StringBuilder text = new StringBuilder(\"select * from slots\");",
    "",
    "    public static SlotQuery forSize(int size) {",
    "        SlotQuery query = new SlotQuery();",
    "        query.text.append(\" where size = \").append(size);",
    "        return query;",
    "    }",
    "",
    "    public SlotQuery where(String column, boolean value) {",
    "        text.append(\" and \").append(column).append(\" = \").append(value);",
    "        return this;",
    "    }",
    "",
    "    public String toSql() {",
    "        return text.toString();",
    "    }",
    "}",
  ]),
  [`${JAVA_MAIN}/assign/SizeLimitCache.java`]: javaFile("assign", [
    "import java.util.HashMap;",
    "import java.util.Map;",
    "",
    "public class SizeLimitCache {",
    "",
    "    private final Map<Integer, Integer> limits = new HashMap<>();",
    "",
    "    public int get(int size) {",
    "        return limits.getOrDefault(size, 0);",
    "    }",
    "}",
  ]),
};

const LOCKER_CHANGE = {
  [`${JAVA_MAIN}/assign/LockerAssignment.java`]: javaFile("assign", [
    "import java.util.List;",
    "",
    "public class LockerAssignment {",
    "",
    "    private final LockerPlanner planner;",
    "    private final SizeLimitCache sizeLimits;",
    "",
    "    public LockerAssignment(LockerPlanner planner, SizeLimitCache sizeLimits) {",
    "        this.planner = planner;",
    "        this.sizeLimits = sizeLimits;",
    "    }",
    "",
    "    public int assignAll(List<Parcel> parcels) {",
    "        int assigned = 0;",
    "        for (Parcel parcel : parcels) {",
    "            String sql = SlotQuery.forSize(parcel.size()).where(\"occupied\", false).toSql();",
    "            int limit = sizeLimits.get(parcel.size());",
    "            if (pickLocker(parcel) > 0 && sql.length() < limit) {",
    "                assigned++;",
    "            }",
    "        }",
    "        return assigned;",
    "    }",
    "",
    "    private int pickLocker(Parcel parcel) {",
    "        return planner.planFor(parcel);",
    "    }",
    "}",
  ]),
};

const lockers = repositoryOf(LOCKER_BASE, LOCKER_CHANGE);

test("should follow a call in a changed loop through a planner and an interface down to the repository call that leaves the repository's own code", () => {
  // given
  const { tree } = treeOf(lockers);

  // when
  const reach = methodNamed(tree, "assignAll").ioReach;
  const chain = chainEndingIn(pairsOf(reach.down), "DatabaseSlotFinder#freeSlotFor");

  // then
  assert.equal(reach.walk, "repository");
  assert.equal(pairsOf(reach.down).length, 1);
  assert.deepEqual(hopsAsText(chain), [
    "LockerAssignment#assignAll pickLocker",
    "LockerAssignment#pickLocker planner.planFor",
    "LockerPlanner#planFor slotFinder.freeSlotFor",
  ]);
  assert.deepEqual(chain.loop, { path: `${JAVA_MAIN}/assign/LockerAssignment.java`, line: 17, form: "for", text: "for (Parcel parcel : parcels) {" });
  assert.deepEqual(chain.end, { path: `${JAVA_MAIN}/assign/DatabaseSlotFinder.java`, from: 12, to: 14, method: "DatabaseSlotFinder#freeSlotFor" });
  assert.deepEqual(endCallsAsText(chain), ["13 lockerSlots.findFirstBySizeAndOccupiedFalse", "13 number"]);
  assert.equal(chain.endCalls[0].text, "return lockerSlots.findFirstBySizeAndOccupiedFalse(size).number();");
});

test("should list no end call for a query builder of the repository, a cache over a map and a record accessor in the same loop", () => {
  // given
  const { tree } = treeOf(lockers);

  // when
  const reach = methodNamed(tree, "assignAll").ioReach;
  const firstCalls = pairsOf(reach.down).map(result => result.hops[0].call);

  // then
  assert.deepEqual(firstCalls, ["pickLocker"]);
  assert.ok(!pairsOf(reach.down).some(chain => ["SlotQuery", "SizeLimitCache"].some(typeName => chain.end.method.startsWith(typeName))));
});

const AUDIT_CHAIN = [
  ["intake", "Batch", "intake", "Intake", "accept"],
  ["intake", "Intake", "router", "Router", "route"],
  ["intake", "Router", "dispatcher", "Dispatcher", "dispatch"],
  ["intake", "Dispatcher", "handler", "ParcelHandler", "handle"],
  ["intake", "ParcelHandler", "audit", "AuditTrail", "record"],
];

const passingClass = ([folder, name, field, type, called], own) => javaFile(folder, [
  `public class ${name} {`,
  "",
  `    private final ${type} ${field};`,
  "",
  `    public ${name}(${type} ${field}) {`,
  `        this.${field} = ${field};`,
  "    }",
  "",
  ...own(field, called),
  "}",
]);

const passOn = (method) => (field, called) => [`    public void ${method}(Parcel parcel) {`, `        ${field}.${called}(parcel);`, "    }"];

const AUDIT_BASE = {
  [`${JAVA_MAIN}/intake/Parcel.java`]: javaFile("intake", ["public record Parcel(int size) {", "}"]),
  [`${JAVA_MAIN}/intake/Batch.java`]: passingClass(AUDIT_CHAIN[0], (field, called) => [
    "    public void processAll(java.util.List<Parcel> batch) {",
    "        for (Parcel parcel : batch) {",
    `            ${field}.${called}(parcel);`,
    "        }",
    "    }",
  ]),
  [`${JAVA_MAIN}/intake/Intake.java`]: passingClass(AUDIT_CHAIN[1], passOn("accept")),
  [`${JAVA_MAIN}/intake/Router.java`]: passingClass(AUDIT_CHAIN[2], passOn("route")),
  [`${JAVA_MAIN}/intake/Dispatcher.java`]: passingClass(AUDIT_CHAIN[3], passOn("dispatch")),
  [`${JAVA_MAIN}/intake/ParcelHandler.java`]: passingClass(AUDIT_CHAIN[4], passOn("handle")),
  [`${JAVA_MAIN}/intake/AuditRepository.java`]: javaFile("intake", ["public interface AuditRepository {", "    void save(AuditEntry entry);", "}"]),
  [`${JAVA_MAIN}/intake/AuditTrail.java`]: javaFile("intake", [
    "public class AuditTrail {",
    "",
    "    private final java.util.List<String> entries = new java.util.ArrayList<>();",
    "    private final AuditRepository auditRepository;",
    "",
    "    public AuditTrail(AuditRepository auditRepository) {",
    "        this.auditRepository = auditRepository;",
    "    }",
    "",
    "    public void record(Parcel parcel) {",
    "        entries.add(String.valueOf(parcel.size()));",
    "    }",
    "}",
  ]),
};

const AUDIT_CHANGE = {
  [`${JAVA_MAIN}/intake/AuditTrail.java`]: javaFile("intake", [
    "public class AuditTrail {",
    "",
    "    private final java.util.List<String> entries = new java.util.ArrayList<>();",
    "    private final AuditRepository auditRepository;",
    "",
    "    public AuditTrail(AuditRepository auditRepository) {",
    "        this.auditRepository = auditRepository;",
    "    }",
    "",
    "    public void record(Parcel parcel) {",
    "        entries.add(String.valueOf(parcel.size()));",
    "        auditRepository.save(new AuditEntry(parcel.size()));",
    "    }",
    "}",
  ]),
};

const audit = repositoryOf(AUDIT_BASE, AUDIT_CHANGE);

test("should find the loop five callers above a changed method that adds a call, and lay the chain from that loop down to the call that leaves the repository", () => {
  // given
  const { tree } = treeOf(audit);

  // when
  const reach = methodNamed(tree, "record").ioReach;

  // then
  assert.deepEqual(reach.down, []);
  assert.equal(pairsOf(reach.up).length, 1);
  assert.deepEqual(pairsOf(reach.up)[0].loop, { path: `${JAVA_MAIN}/intake/Batch.java`, line: 12, form: "for", text: "for (Parcel parcel : batch) {" });
  assert.deepEqual(hopsAsText(pairsOf(reach.up)[0]), [
    "Batch#processAll intake.accept",
    "Intake#accept router.route",
    "Router#route dispatcher.dispatch",
    "Dispatcher#dispatch handler.handle",
    "ParcelHandler#handle audit.record",
    "AuditTrail#record auditRepository.save",
  ]);
  assert.equal(pairsOf(reach.up)[0].end.method, "AuditTrail#record");
  assert.deepEqual(endCallsAsText(pairsOf(reach.up)[0]), ["14 auditRepository.save", "14 AuditEntry"]);
});

const PYTHON_BASE = {
  "bikes/__init__.py": [""],
  "bikes/counters.py": [
    "from abc import ABC, abstractmethod",
    "import sqlite3",
    "",
    "",
    "class DockCounter(ABC):",
    "    @abstractmethod",
    "    def count_free(self, station_id):",
    "        ...",
    "",
    "",
    "class SqliteDockCounter(DockCounter):",
    "    def __init__(self, path):",
    "        self.conn = sqlite3.connect(path)",
    "",
    "    def count_free(self, station_id):",
    "        return self._dock_counts(station_id)",
    "",
    "    def _dock_counts(self, station_id):",
    "        return self.conn.execute(\"SELECT count(*) FROM docks WHERE station_id = ?\", (station_id,)).fetchone()",
  ],
  "bikes/filters.py": [
    "class DockFilter:",
    "    def __init__(self):",
    "        self.parts = []",
    "",
    "    def where(self, **conditions):",
    "        self.parts.append(conditions)",
    "        return self",
    "",
    "    def order_by(self, column):",
    "        self.parts.append(column)",
    "        return self",
  ],
  "bikes/rebalance.py": [
    "from bikes.counters import DockCounter",
    "from bikes.filters import DockFilter",
    "",
    "",
    "class Rebalancer:",
    "    def __init__(self, counter: DockCounter):",
    "        self.counter = counter",
    "        self.station_cache = {}",
    "",
    "    def rebalance(self, stations):",
    "        plans = []",
    "        return plans",
    "",
    "    def plan_for(self, station):",
    "        return self.counter.count_free(station.id)",
  ],
};

const PYTHON_CHANGE = {
  "bikes/rebalance.py": [
    "from bikes.counters import DockCounter",
    "from bikes.filters import DockFilter",
    "",
    "",
    "class Rebalancer:",
    "    def __init__(self, counter: DockCounter):",
    "        self.counter = counter",
    "        self.station_cache = {}",
    "",
    "    def rebalance(self, stations):",
    "        plans = []",
    "        for station in stations:",
    "            dock_filter = DockFilter().where(station=station.id).order_by(\"slot\")",
    "            known = self.station_cache.get(station.id)",
    "            plans.append(self.plan_for(station))",
    "        return plans",
    "",
    "    def plan_for(self, station):",
    "        return self.counter.count_free(station.id)",
  ],
};

const bikes = repositoryOf(PYTHON_BASE, PYTHON_CHANGE);

test("should follow a Python loop through an abstract base class to the SQL a subclass runs, and read a class of the repository called by its bare name in the loop itself as its constructor", () => {
  // given
  const { tree } = treeOf(bikes);

  // when
  const reach = methodNamed(tree, "rebalance").ioReach;
  const sql = chainEndingIn(pairsOf(reach.down), "SqliteDockCounter#_dock_counts");

  // then
  assert.deepEqual(pairsOf(reach.down).map(chain => chain.end.method), ["SqliteDockCounter#_dock_counts"]);
  assert.deepEqual(hopsAsText(sql), [
    "Rebalancer#rebalance self.plan_for",
    "Rebalancer#plan_for counter.count_free",
    "SqliteDockCounter#count_free self._dock_counts",
  ]);
  assert.deepEqual(sql.loop, { path: "bikes/rebalance.py", line: 12, form: "for", text: "for station in stations:" });
  assert.deepEqual(endCallsAsText(sql), ["19 conn.execute", "19 fetchone"]);
});

const GO_BASE = {
  "ferries/go.mod": ["module example.com/ferries"],
  "ferries/ferry.go": ["package ferries", "", "type Ferry struct {", "\tID    string", "\tRoute string", "}"],
  "ferries/schedule.go": [
    "package ferries",
    "",
    "import (",
    "\t\"context\"",
    "\t\"sync\"",
    "",
    "\tsq \"github.com/example/squirrel\"",
    ")",
    "",
    "type Scheduler struct {",
    "\tplanner   *BerthPlanner",
    "\ttideCache sync.Map",
    "}",
    "",
    "func (s *Scheduler) ScheduleCrossings(ctx context.Context, ferries []Ferry) error {",
    "\treturn nil",
    "}",
  ],
  "ferries/planner.go": [
    "package ferries",
    "",
    "import \"context\"",
    "",
    "type BerthPlanner struct {",
    "\tberths BerthStore",
    "}",
    "",
    "func (p *BerthPlanner) Plan(ctx context.Context, f Ferry, note string) error {",
    "\treturn p.berths.Reserve(ctx, f.ID)",
    "}",
  ],
  "ferries/store.go": [
    "package ferries",
    "",
    "import (",
    "\t\"context\"",
    "\t\"database/sql\"",
    ")",
    "",
    "type BerthStore interface {",
    "\tReserve(ctx context.Context, id string) error",
    "}",
    "",
    "type sqlBerthStore struct {",
    "\tdb *sql.DB",
    "}",
    "",
    "func (b *sqlBerthStore) Reserve(ctx context.Context, id string) error {",
    "\treturn b.db.QueryRowContext(ctx, \"UPDATE berths SET ferry = $1\", id).Err()",
    "}",
  ],
};

const GO_CHANGE = {
  "ferries/schedule.go": [
    ...GO_BASE["ferries/schedule.go"].slice(0, 15),
    "\tfor _, f := range ferries {",
    "\t\tquery, _, _ := sq.Select(\"id\").From(\"berths\").Where(sq.Eq{\"ferry\": f.ID}).ToSql()",
    "\t\ts.tideCache.Load(f.Route)",
    "\t\tif err := s.planner.Plan(ctx, f, query); err != nil {",
    "\t\t\treturn err",
    "\t\t}",
    "\t}",
    "\treturn nil",
    "}",
  ],
};

const ferries = repositoryOf(GO_BASE, GO_CHANGE);

test("should follow a Go range loop through a struct field and an interface met by method names to a database call, and pass the map cache", () => {
  // given
  const { tree } = treeOf(ferries);

  // when
  const reach = methodNamed(tree, "ScheduleCrossings").ioReach;
  const database = chainEndingIn(pairsOf(reach.down), "sqlBerthStore#Reserve");

  // then
  assert.deepEqual(pairsOf(reach.down).map(chain => chain.end.method), ["Scheduler#ScheduleCrossings", "sqlBerthStore#Reserve"]);
  assert.deepEqual(hopsAsText(database), [
    "Scheduler#ScheduleCrossings planner.Plan",
    "BerthPlanner#Plan berths.Reserve",
  ]);
  assert.deepEqual(database.loop, { path: "ferries/schedule.go", line: 16, form: "for", text: "for _, f := range ferries {" });
  assert.deepEqual(endCallsAsText(database), ["17 db.QueryRowContext", "17 Err"]);
  assert.deepEqual(endCallsAsText(chainEndingIn(pairsOf(reach.down), "Scheduler#ScheduleCrossings")), ["17 sq.Select", "17 From", "17 Where"]);
});

test("should read the call graph from the cache on the second extract of the same commit and find the same chains", () => {
  // given
  const first = treeOf(ferries);

  // when
  const second = treeOf(ferries);

  // then
  assert.deepEqual(second.step.callGraphs.loading.read, ["golang"]);
  assert.deepEqual(methodNamed(second.tree, "ScheduleCrossings").ioReach, methodNamed(first.tree, "ScheduleCrossings").ioReach);
});




const { buildCallGraph } = await import(path.join(scripts, "code/extract/calls/CallGraphBuilder.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const graphOf = files => buildCallGraph("fixture", Object.entries(files).map(([given, lines]) => ({
  path: given,
  lines,
  declarations: findDriver(given) ? readDeclarations(SourceText.createForFile(given, lines, findDriver(given))) : [],
})));

const callsIn = (graph, name) => graph.methods.find(method => method.name === name).calls
  .map(call => `${call.receiver ? `${call.receiver}.` : ""}${call.callee} ${call.loop ? call.loop.form : "once"}`);

const TOLL_BOOTH = {
  "tolls/TollBooth.java": [
    "package tolls;",
    "",
    "public class TollBooth {",
    "",
    "    private final PassRepository passes;",
    "",
    "    public void settle(java.util.List<Pass> queued) {",
    "        for (Pass pass : passes.findOpen()) {",
    "            charge(pass);",
    "        }",
    "        queued.stream().map(pass -> charge(pass)).forEach(receipt -> print(receipt));",
    "        while (passes.hasMore()) {",
    "            print(null);",
    "        }",
    "    }",
    "",
    "    private int charge(Pass pass) {",
    "        return 1;",
    "    }",
    "",
    "    private void print(Object receipt) {",
    "    }",
    "}",
  ],
};

test("should run the iterable of a for loop once and the lambdas of a stream per item", () => {
  // given
  const graph = graphOf(TOLL_BOOTH);

  // when
  const calls = callsIn(graph, "settle");

  // then
  assert.deepEqual(calls, [
    "passes.findOpen once",
    "charge for",
    "queued.stream once",
    "map once",
    "charge map",
    "forEach once",
    "print forEach",
    "passes.hasMore while",
    "print while",
  ]);
});

const FARE_DESK = {
  "fares/desk.py": [
    "class FareDesk:",
    "    def __init__(self, helper, rider_gateway):",
    "        self.helper = helper",
    "        self.rider_gateway = rider_gateway",
    "",
    "    def settle(self, riders):",
    "        for rider in riders:",
    "            self.helper.round_fare(rider)",
    "            self.rider_gateway.notify_rider(rider)",
  ],
};

const fareDesk = repositoryOf({ "fares/desk.py": FARE_DESK["fares/desk.py"].slice(0, 6).concat(["        return riders"]) }, FARE_DESK);

test("should end every call on a receiver of unknown type in the loop, whatever its name, and list both in 1 chain", () => {
  // given
  const { tree } = treeOf(fareDesk);

  // when
  const reach = methodNamed(tree, "settle").ioReach;

  // then
  assert.equal(pairsOf(reach.down).length, 1);
  assert.equal(pairsOf(reach.down)[0].end.method, "FareDesk#settle");
  assert.deepEqual(endCallsAsText(pairsOf(reach.down)[0]), ["8 helper.round_fare", "9 rider_gateway.notify_rider"]);
});

test("should walk only inside the patch and say so when no tree is given", () => {
  // given
  const patch = path.join(temporaryFolder("laminar-io-reach-patch-"), "change.diff");
  leftovers.push(path.dirname(patch));
  const created = PYTHON_CHANGE["bikes/rebalance.py"];
  const counters = PYTHON_BASE["bikes/counters.py"];
  const newFile = (given, lines) => [`diff --git a/${given} b/${given}`, "new file mode 100644", `@@ -0,0 +1,${lines.length} @@`, ...lines.map(line => `+${line}`)];
  fs.writeFileSync(patch, [...newFile("bikes/rebalance.py", created), ...newFile("bikes/counters.py", counters)].join("\n") + "\n");

  // when
  const tree = new WalkedExtract(ChangeReader.createFromPatch(patch, null, []), { indexCacheFolder: cacheFolder }).run();
  const reach = methodNamed(tree, "rebalance").ioReach;

  // then
  assert.equal(reach.walk, "patch");
  assert.deepEqual(hopsAsText(chainEndingIn(pairsOf(reach.down), "SqliteDockCounter#_dock_counts")), [
    "Rebalancer#rebalance self.plan_for",
    "Rebalancer#plan_for counter.count_free",
    "SqliteDockCounter#count_free self._dock_counts",
  ]);
});

const BERTH_TREE_BASE = {
  "berths/tree.py": [
    "class BerthTree:",
    "    def __init__(self, berth_repository):",
    "        self.berth_repository = berth_repository",
    "",
    "    def store(self, node):",
    "        return node",
  ],
  "berths/night.py": [
    "def close_night(tree, nodes):",
    "    tree.store(nodes)",
  ],
};

const BERTH_TREE_CHANGE = {
  "berths/tree.py": [
    "class BerthTree:",
    "    def __init__(self, berth_repository):",
    "        self.berth_repository = berth_repository",
    "",
    "    def store(self, node):",
    "        self.berth_repository.save(node)",
    "        if node.children:",
    "            self.store(node.children)",
  ],
};

const berthTree = repositoryOf(BERTH_TREE_BASE, BERTH_TREE_CHANGE);

test("should read a changed method that calls itself as a loop over its own calls", () => {
  // given
  const { tree } = treeOf(berthTree);

  // when
  const reach = methodNamed(tree, "store").ioReach;

  // then
  assert.deepEqual(pairsOf(reach.down)[0].loop, { path: "berths/tree.py", line: 5, form: "recursion", text: "def store(self, node):" });
  assert.deepEqual(endCallsAsText(pairsOf(reach.down)[0]), ["6 berth_repository.save"]);
});

const DOCK_BASE = {
  "docks/dock_log.py": [
    "class DockLog:",
    "    def __init__(self, dock_store, labeler):",
    "        self.dock_store = dock_store",
    "        self.labeler = labeler",
    "",
    "    def note(self, dock):",
    "        return dock",
    "",
    "    def tag(self, dock):",
    "        return dock",
  ],
  "docks/shift.py": [
    "from docks.dock_log import DockLog",
    "",
    "",
    "class Shift:",
    "    def __init__(self, log: DockLog):",
    "        self.log = log",
    "",
    "    def close_dock(self, dock):",
    "        self.log.note(dock)",
    "",
    "    def tag_all(self, docks):",
    "        for dock in docks:",
    "            self.log.tag(dock)",
  ],
};

const DOCK_CHANGE = {
  "docks/dock_log.py": [
    "class DockLog:",
    "    def __init__(self, dock_store, labeler):",
    "        self.dock_store = dock_store",
    "        self.labeler = labeler",
    "",
    "    def note(self, dock):",
    "        self.dock_store.save(dock)",
    "        return dock",
    "",
    "    def tag(self, dock):",
    "        self.labeler.print_tag(dock)",
    "        return dock",
  ],
};

const docks = repositoryOf(DOCK_BASE, DOCK_CHANGE);

test("should walk up from any call a changed method adds, whatever its name, and list the chain only where a loop above runs the method", () => {
  // given
  const { tree } = treeOf(docks);

  // when
  const noted = methodNamed(tree, "note").ioReach;
  const tagged = methodNamed(tree, "tag").ioReach;

  // then
  assert.deepEqual(noted.up, []);
  assert.equal(pairsOf(tagged.up).length, 1);
  assert.deepEqual(pairsOf(tagged.up)[0].loop, { path: "docks/shift.py", line: 12, form: "for", text: "for dock in docks:" });
  assert.deepEqual(hopsAsText(pairsOf(tagged.up)[0]), ["Shift#tag_all log.tag", "DockLog#tag labeler.print_tag"]);
  assert.deepEqual(endCallsAsText(pairsOf(tagged.up)[0]), ["11 labeler.print_tag"]);
});

const ROUND_CHANGE = {
  ...DOCK_CHANGE,
  "docks/shift.py": [
    ...DOCK_BASE["docks/shift.py"],
    "",
    "    def close_all(self, docks):",
    "        for dock in docks:",
    "            self.close_dock(dock)",
  ],
};

const rounds = repositoryOf(DOCK_BASE, ROUND_CHANGE);

test("should list the chain of a loop the change adds once, down from the loop, and not again up from the changed method it reaches", () => {
  // given
  const { tree } = treeOf(rounds);

  // when
  const below = methodNamed(tree, "close_all").ioReach;
  const above = methodNamed(tree, "note").ioReach;

  // then
  assert.deepEqual(hopsAsText(chainEndingIn(pairsOf(below.down), "DockLog#note")), ["Shift#close_all self.close_dock", "Shift#close_dock log.note"]);
  assert.deepEqual(endCallsAsText(chainEndingIn(pairsOf(below.down), "DockLog#note")), ["7 dock_store.save"]);
  assert.deepEqual(above.up, []);
});

const BERTHS_CALLED_IN_THE_LOOP = 22;

const berthNames = Array.from({ length: BERTHS_CALLED_IN_THE_LOOP }, (_, at) => `berth_${at + 1}`);

const HARBOUR_BASE = {
  "harbour/berths.py": berthNames.flatMap(name => [`def ${name}(ship):`, `    return ship.dock_${name}()`, ""]),
  "harbour/pilot.py": ["from harbour import berths", "", "", "def guide(ships):", "    return ships"],
};

const HARBOUR_CHANGE = {
  "harbour/pilot.py": [
    "from harbour import berths",
    "",
    "",
    "def guide(ships):",
    "    for ship in ships:",
    ...berthNames.map(name => `        berths.${name}(ship)`),
    "    return ships",
  ],
};

const harbour = repositoryOf(HARBOUR_BASE, HARBOUR_CHANGE);

test("should list every chain of a loop that calls 22 berths, with no limit on the chains of a walk", () => {
  // given
  const { tree } = treeOf(harbour);

  // when
  const reach = methodNamed(tree, "guide").ioReach;

  // then
  assert.equal(pairsOf(reach.down).length, BERTHS_CALLED_IN_THE_LOOP);
  assert.deepEqual(Object.keys(reach).sort(), ["down", "up", "walk"]);
});

const FERRY_BASE = {
  "ferries/ledger.py": [
    "class FerryLedger:",
    "    def __init__(self, ledger_store):",
    "        self.ledger_store = ledger_store",
    "",
    "    def book(self, ferry):",
    "        return ferry",
    "",
    "    def check_in(self, ferry):",
    "        self.book(ferry)",
    "",
    "    def board(self, ferry):",
    "        self.check_in(ferry)",
  ],
  "ferries/crossing.py": [
    "from ferries.ledger import FerryLedger",
    "",
    "",
    "class Crossing:",
    "    def __init__(self, ledger: FerryLedger):",
    "        self.ledger = ledger",
    "",
    "    def sail(self, ferries):",
    "        return ferries",
  ],
};

const FERRY_CHANGE = {
  "ferries/ledger.py": [
    ...FERRY_BASE["ferries/ledger.py"].slice(0, 5),
    "        self.ledger_store.save(ferry)",
    ...FERRY_BASE["ferries/ledger.py"].slice(5),
  ],
  "ferries/crossing.py": [
    ...FERRY_BASE["ferries/crossing.py"].slice(0, 8),
    "        for ferry in ferries:",
    "            self.ledger.board(ferry)",
    "            self.ledger.book(ferry)",
    "        return ferries",
  ],
};

const ferryCrossings = repositoryOf(FERRY_BASE, FERRY_CHANGE);

test("should keep 1 path for a loop and an end method it reaches by 2 calls, the shortest, and not the one the first call finds", () => {
  // given
  const { tree } = treeOf(ferryCrossings);

  // when
  const reach = methodNamed(tree, "sail").ioReach;

  // then
  assert.equal(reach.down.length, 1);
  assert.deepEqual(pairsOf(reach.down).map(chain => chain.end.method), ["FerryLedger#book"]);
  assert.deepEqual(hopsAsText(pairsOf(reach.down)[0]), ["Crossing#sail ledger.book"]);
  assert.deepEqual(endCallsAsText(pairsOf(reach.down)[0]), ["6 ledger_store.save"]);
});

const FERRY_BOOKING_CHANGE = {
  "ferries/ledger.py": FERRY_CHANGE["ferries/ledger.py"],
  "ferries/crossing.py": [
    ...FERRY_BASE["ferries/crossing.py"].slice(0, 8),
    "        for ferry in ferries:",
    "            self.ledger.board(ferry)",
    "            self.ledger.book(ferry)",
    "        return ferries",
  ],
};

const ferryBookings = repositoryOf({ ...FERRY_BASE, "ferries/crossing.py": FERRY_BOOKING_CHANGE["ferries/crossing.py"] }, { "ferries/ledger.py": FERRY_BOOKING_CHANGE["ferries/ledger.py"] });

test("should list a loop above a changed method once, with the shortest path of the callers that reach it", () => {
  // given
  const { tree } = treeOf(ferryBookings);

  // when
  const reach = methodNamed(tree, "book").ioReach;

  // then
  assert.equal(reach.up.length, 1);
  assert.deepEqual(reach.up[0].loop, { path: "ferries/crossing.py", line: 9, form: "for", text: "for ferry in ferries:" });
  assert.deepEqual(hopsAsText(pairsOf(reach.up)[0]), ["Crossing#sail ledger.book", "FerryLedger#book ledger_store.save"]);
  assert.deepEqual(endCallsAsText(pairsOf(reach.up)[0]), ["6 ledger_store.save"]);
});

const TIDE_BASE = {
  [`${JAVA_MAIN}/tides/TideBoard.java`]: javaFile("tides", [
    "import java.util.List;",
    "",
    "public class TideBoard {",
    "",
    "    private final TideClient tides;",
    "",
    "    public TideBoard(TideClient tides) {",
    "        this.tides = tides;",
    "    }",
    "",
    "    public int highestOf(List<String> ports) {",
    "        int highest = 0;",
    "        return highest;",
    "    }",
    "}",
  ]),
  [`${JAVA_MAIN}/tides/TideClient.java`]: javaFile("tides", [
    "import java.net.http.HttpClient;",
    "import java.net.http.HttpRequest;",
    "import java.net.http.HttpResponse;",
    "",
    "public class TideClient {",
    "",
    "    private final HttpClient http;",
    "    private final TideAudit audit;",
    "",
    "    public TideClient(HttpClient http, TideAudit audit) {",
    "        this.http = http;",
    "        this.audit = audit;",
    "    }",
    "",
    "    public int tideAt(String port) {",
    "        audit.record(port);",
    "        return http.send(HttpRequest.newBuilder().build(), HttpResponse.BodyHandlers.ofString()).statusCode();",
    "    }",
    "}",
  ]),
  [`${JAVA_MAIN}/tides/TideAudit.java`]: javaFile("tides", [
    "import java.io.Writer;",
    "",
    "public class TideAudit {",
    "",
    "    private final Writer log;",
    "",
    "    public TideAudit(Writer log) {",
    "        this.log = log;",
    "    }",
    "",
    "    public void record(String port) {",
    "        log.write(port);",
    "    }",
    "}",
  ]),
};

const TIDE_CHANGE = {
  [`${JAVA_MAIN}/tides/TideBoard.java`]: javaFile("tides", [
    "import java.util.List;",
    "",
    "public class TideBoard {",
    "",
    "    private final TideClient tides;",
    "",
    "    public TideBoard(TideClient tides) {",
    "        this.tides = tides;",
    "    }",
    "",
    "    public int highestOf(List<String> ports) {",
    "        int highest = 0;",
    "        for (String port : ports) {",
    "            highest = Math.max(highest, tides.tideAt(port));",
    "        }",
    "        return highest;",
    "    }",
    "}",
  ]),
};

test("should end the reach at the method that calls outside the application and not follow its calls further down", () => {
  // given
  const { tree } = treeOf(repositoryOf(TIDE_BASE, TIDE_CHANGE));

  // when
  const reach = methodNamed(tree, "highestOf").ioReach;
  const ends = pairsOf(reach.down).map(reached => reached.end.method).filter(method => method.startsWith("Tide") && method !== "TideBoard#highestOf");

  // then
  assert.deepEqual(ends, ["TideClient#tideAt"]);
});
