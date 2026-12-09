import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildCallGraph } = await import(path.join(scripts, "code/extract/calls/CallGraphBuilder.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const graphOf = (family, files) => buildCallGraph(family, Object.entries(files).map(([given, lines]) => ({
  path: given,
  lines,
  declarations: findDriver(given) ? readDeclarations(SourceText.createForFile(given, lines, findDriver(given))) : [],
})));

const methodOf = (graph, name) => graph.methods.find(method => method.name === name);

const callText = call => `${call.receiver ? `${call.receiver}.` : ""}${call.callee}`;

const runsOf = (graph, name) => methodOf(graph, name).calls.map(call => `${call.line} ${callText(call)} ${call.loop ? "per item" : "once"}`);

const targetsOf = (graph, name, line) => methodOf(graph, name).calls
  .filter(call => call.line === line)
  .map(call => `${callText(call)} -> ${call.targets.map(target => `${graph.methods[target].path}#${graph.methods[target].name}`).join(", ") || call.status}`);

const endsOf = (graph, name) => methodOf(graph, name).calls.filter(call => call.end).map(call => `${call.line} ${callText(call)}`);

const PIER = {
  "pier/Pier.java": [
    "package pier;",
    "import com.winches.Winch;",
    "public class Pier {",
    "    private final java.util.Map<String, Integer> berths = new java.util.HashMap<>();",
    "    private final Winch winch;",
    "    private final Gangway gangway;",
    "    private final Bollard bollard;",
    "    public void moor(java.util.List<Ferry> ferries) {",
    "        for (Ferry ferry : ferries) {",
    "            winch.pull(ferry);",
    "            gangway.drop(ferry);",
    "            bollard.tie(ferry);",
    "            tides.forecast(ferry);",
    "            Harbour.announce(ferry);",
    "            new Hawser(ferry);",
    "        }",
    "    }",
    "}",
  ],
  "pier/Gangway.java": ["package pier;", "public interface Gangway {", "    void drop(Ferry ferry);", "}"],
  "pier/Bollard.java": ["package pier;", "public class Bollard {", "    public void tie(Ferry ferry) {", "    }", "}"],
};

test("should end a call on a type from outside the repository, an interface with no implementation, an unknown receiver, an outside static call and an outside constructor, and follow a call the repository declares", () => {
  // given
  const graph = graphOf("jvm", PIER);

  // when
  const ends = endsOf(graph, "moor");

  // then
  assert.deepEqual(ends, ["10 winch.pull", "11 gangway.drop", "13 tides.forecast", "14 Harbour.announce", "15 Hawser"]);
});

const QUAY = {
  "quay/Quay.java": [
    "package quay;",
    "import com.winches.Winch;",
    "public class Quay {",
    "    private final java.util.Map<String, Integer> berths = new java.util.HashMap<>();",
    "    private final Winch winch;",
    "    public void clear(java.util.List<Ferry> ferries) {",
    "        for (Ferry ferry : ferries) {",
    "            winch.close();",
    "            winch.awaitTermination(5);",
    "            winch.getTension();",
    "            winch.setSpeed(3);",
    "            winch.toString();",
    "            berths.put(ferry.name, 1);",
    "            ferry.tags.forEach(tag -> winch.log(tag));",
    "            ferry.name.trim();",
    "        }",
    "    }",
    "}",
  ],
};

test("should never end a call that ends or waits, a getter, a setter, a call on a type held in memory, a loop form or a method of a text or a list", () => {
  // given
  const graph = graphOf("jvm", QUAY);

  // when
  const ends = endsOf(graph, "clear");

  // then
  assert.deepEqual(ends, ["14 winch.log"]);
});

const LOCKS = {
  "locks/Lockkeeper.java": [
    "package locks;",
    "import com.winches.Winch;",
    "public class Lockkeeper {",
    "    private final Winch winch;",
    "    public void cycle(java.util.List<Ferry> ferries) throws Exception {",
    "        for (Ferry ferry : ferries) {",
    "            Thread.sleep(50);",
    "            ferry.gate.unlock();",
    "            ferry.pump.interrupt();",
    "            wait(100);",
    "            winch.stream(ferry).close();",
    "            winch.pull(ferry);",
    "        }",
    "    }",
    "}",
  ],
  "locks/lockkeeper.py": [
    "import time",
    "",
    "def drain(chambers, conn):",
    "    for chamber in chambers:",
    "        time.sleep(1)",
    "        conn.cursor().close()",
    "        chamber.valve.dispose()",
    "        conn.execute(chamber)",
  ],
};

test("should never end a call that ends or waits by its callee, whatever its receiver: a static call, an unknown receiver, a chained call or a bare call, in Java and in Python", () => {
  // given
  const javaGraph = graphOf("jvm", LOCKS);
  const pythonGraph = graphOf("python", LOCKS);

  // when
  const javaEnds = endsOf(javaGraph, "cycle");
  const pythonEnds = endsOf(pythonGraph, "drain");

  // then
  assert.deepEqual(javaEnds, ["11 winch.stream", "12 winch.pull"]);
  assert.deepEqual(pythonEnds, ["6 conn.cursor", "8 conn.execute"]);
});

const GO_WINCH = {
  "winch/winch.go": [
    "package winch",
    "",
    "import \"github.com/example/redis\"",
    "",
    "type Pier struct {",
    "\tstore *redis.Client",
    "}",
    "",
    "func (p *Pier) Moor(ferries []string) {",
    "\tfor _, f := range ferries {",
    "\t\tp.store.Set(f, 1)",
    "\t\tp.store.SetExpiry(f)",
    "\t\tp.store.ToJSON()",
    "\t}",
    "}",
  ],
};

test("should end a bare set call and never a Go setter or converter with a property name", () => {
  // given
  const graph = graphOf("golang", GO_WINCH);

  // when
  const ends = endsOf(graph, "Moor");

  // then
  assert.deepEqual(ends, ["11 store.Set"]);
});

const JAVA_HARBOUR = {
  "harbour/Harbour.java": [
    "package harbour;",
    "public class Harbour {",
    "    private FerryRepository ferries;",
    "    public void sail(java.util.List<Ferry> fleet, java.util.Iterator<Ferry> waiting) {",
    "        for (Ferry ferry : fleet) {",
    "            ferries.save(ferry);",
    "        }",
    "        while (true) {",
    "            ferries.ping();",
    "        }",
    "        while (!stopped) {",
    "            ferries.ping();",
    "        }",
    "        for (int attempt = 0; attempt < 3; attempt++) {",
    "            ferries.ping();",
    "        }",
    "        while (remaining > 0) {",
    "            ferries.upload(chunk);",
    "        }",
    "        for (String kind : new String[]{\"CAR\", \"FOOT\"}) {",
    "            ferries.count(kind);",
    "        }",
    "        do {",
    "            ferries.ping();",
    "        } while (!ready);",
    "        while (waiting.hasNext()) {",
    "            ferries.save(waiting.next());",
    "        }",
    "    }",
    "}",
  ],
};

test("should read retry, poll, chunk and fixed-list loops in Java as running once, and loops over items as running per item", () => {
  // given
  const graph = graphOf("jvm", JAVA_HARBOUR);

  // when
  const runs = runsOf(graph, "sail").filter(run => run.includes("ferries."));

  // then
  assert.deepEqual(runs, [
    "6 ferries.save per item",
    "9 ferries.ping once",
    "12 ferries.ping once",
    "15 ferries.ping once",
    "18 ferries.upload once",
    "21 ferries.count once",
    "24 ferries.ping once",
    "27 ferries.save per item",
  ]);
});

const PYTHON_DOCKS = {
  "docks/rebalance.py": [
    "DOCK_KINDS = [\"street\", \"station\"]",
    "",
    "class Rebalancer:",
    "    def rebalance(self, docks, pending):",
    "        for attempt in range(5):",
    "            self.store.save(attempt)",
    "        for kind in (\"street\", \"station\"):",
    "            self.store.count(kind)",
    "        for kind in DOCK_KINDS:",
    "            self.store.count(kind)",
    "        while True:",
    "            dock = pending.pop()",
    "            self.store.save(dock)",
    "        for dock in docks:",
    "            self.store.save(dock)",
  ],
};

test("should read a counted retry, a literal list and a constant list in Python as running once, and a drained queue as running per item", () => {
  // given
  const graph = graphOf("python", PYTHON_DOCKS);

  // when
  const runs = runsOf(graph, "rebalance").filter(run => run.includes("store."));

  // then
  assert.deepEqual(runs, [
    "6 store.save once",
    "8 store.count once",
    "10 store.count once",
    "13 store.save per item",
    "15 store.save per item",
  ]);
});

const SEARCHING_LOOPS = {
  "berths/finder.go": [
    "package berths",
    "func Assign(ctx context.Context, ferries []Ferry, berths []Berth, db *sql.DB) error {",
    "\tfor _, berth := range berths {",
    "\t\tif berth.Free {",
    "\t\t\tdb.ExecContext(ctx, \"UPDATE berths SET free = false\")",
    "\t\t\tbreak",
    "\t\t}",
    "\t}",
    "\tfor _, ferry := range ferries {",
    "\t\terr := db.ExecContext(ctx, \"UPDATE ferries SET docked = true\")",
    "\t\tif err != nil {",
    "\t\t\tdb.ExecContext(ctx, \"INSERT INTO failures VALUES (1)\")",
    "\t\t\treturn err",
    "\t\t}",
    "\t\tswitch ferry.Kind {",
    "\t\tcase 1:",
    "\t\t\tdb.ExecContext(ctx, \"UPDATE ferries SET kind = 1\")",
    "\t\t\tbreak",
    "\t\t}",
    "\t}",
    "\treturn nil",
    "}",
  ],
  "berths/finder.py": [
    "class Finder:",
    "    def first_free(self, paths):",
    "        for path in paths:",
    "            try:",
    "                self.conn.load_extension(path)",
    "            except OSError:",
    "                continue",
    "            else:",
    "                break",
  ],
};

test("should read a call that ends the loop by a break, a return or an error exit as running once, and a break out of a switch as per item", () => {
  // given
  const graph = graphOf("golang", SEARCHING_LOOPS);

  // when
  const goRuns = runsOf(graph, "Assign").filter(run => run.includes("ExecContext"));
  const pythonRuns = runsOf(graph, "first_free");

  // then
  assert.deepEqual(goRuns, [
    "5 db.ExecContext once",
    "10 db.ExecContext per item",
    "12 db.ExecContext once",
    "17 db.ExecContext per item",
  ]);
  assert.deepEqual(pythonRuns, ["5 conn.load_extension once"]);
});

const GUARDED_CALLS = {
  "timetable/timetable.go": [
    "package timetable",
    "var loaded *Timetable",
    "func Current() *Timetable {",
    "\tif loaded == nil {",
    "\t\tloaded = readTimetable()",
    "\t}",
    "\treturn loaded",
    "}",
    "func Flush(pending []Sailing, batchSize int) {",
    "\tfor _, sailing := range pending {",
    "\t\tif len(pending) >= batchSize {",
    "\t\t\treadTimetable()",
    "\t\t}",
    "\t}",
    "}",
    "func Local(ids []int) {",
    "\tfor _, id := range ids {",
    "\t\tvar found *Timetable",
    "\t\tif found == nil {",
    "\t\t\tfound = readTimetable()",
    "\t\t}",
    "\t}",
    "}",
    "func readTimetable() *Timetable {",
    "\tdata, _ := os.ReadFile(\"timetable.json\")",
    "\treturn parse(data)",
    "}",
  ],
};

test("should read a lazy load and a batch-size flush as running once and not as a caller edge, and a local nil check as per call", () => {
  // given
  const graph = graphOf("golang", GUARDED_CALLS);
  const reader = methodOf(graph, "readTimetable");

  // when
  const callers = graph.readRepeatedCallers(reader.id).map(({ method }) => graph.methods[method].name);
  const flushRuns = runsOf(graph, "Flush");
  const localRuns = runsOf(graph, "Local");

  // then
  assert.deepEqual(callers, ["Local"]);
  assert.deepEqual(flushRuns, ["11 len per item", "12 readTimetable once"]);
  assert.deepEqual(localRuns, ["20 readTimetable per item"]);
});

const JSON_TOKENS = {
  "manifest/ManifestParser.java": [
    "package manifest;",
    "public class ManifestParser {",
    "    private java.io.Reader in;",
    "    private char[] buf;",
    "    private int start, end;",
    "    protected int getChar() throws java.io.IOException {",
    "        if (start >= end) {",
    "            fill();",
    "        }",
    "        return buf[start++];",
    "    }",
    "    protected void fill() throws java.io.IOException {",
    "        end = in.read(buf, 0, buf.length);",
    "    }",
    "}",
  ],
};

test("should read a buffer refill behind a position check as running once per buffer, not once per character", () => {
  // given
  const graph = graphOf("jvm", JSON_TOKENS);

  // when
  const fill = methodOf(graph, "getChar").calls.find(call => call.callee === "fill");

  // then
  assert.equal(fill.once, true);
  assert.deepEqual(graph.readRepeatedCallers(methodOf(graph, "fill").id), []);
});

const GO_PACKAGES = {
  "models/sailing/sailing.go": [
    "package sailing",
    "type Sailing struct {",
    "\tFerryID int64",
    "}",
    "type SailingList []*Sailing",
    "func (s *Sailing) LoadFerry(ctx context.Context) error {",
    "\treturn nil",
    "}",
    "func FindSailings(ctx context.Context) (SailingList, error) {",
    "\treturn nil, nil",
    "}",
  ],
  "routers/sailing/list.go": [
    "package sailing",
    "import sailing_model \"code.example.org/harbour/models/sailing\"",
    "func LoadFerry(ctx context.Context) {",
    "}",
    "func List(ctx context.Context) {",
    "\tsailings, err := sailing_model.FindSailings(ctx)",
    "\tfor i := range sailings {",
    "\t\tsailings[i].LoadFerry(ctx)",
    "\t}",
    "\tfor _, sailing := range sailings {",
    "\t\tsailing.LoadFerry(ctx)",
    "\t}",
    "\tvar later sailing_model.SailingList",
    "\tfor _, sailing := range later {",
    "\t\tsailing.LoadFerry(ctx)",
    "\t}",
    "}",
  ],
};

test("should resolve a Go call through an aliased import, a result of several values, an index, a range value and a named slice", () => {
  // given
  const graph = graphOf("golang", GO_PACKAGES);

  // when
  const found = [6, 8, 11, 15].flatMap(line => targetsOf(graph, "List", line));

  // then
  assert.deepEqual(found, [
    "sailing_model.FindSailings -> models/sailing/sailing.go#FindSailings",
    "LoadFerry -> models/sailing/sailing.go#LoadFerry",
    "sailing.LoadFerry -> models/sailing/sailing.go#LoadFerry",
    "sailing.LoadFerry -> models/sailing/sailing.go#LoadFerry",
  ]);
});

const JAVA_CHAINS = {
  "harbour/Timetable.java": [
    "package harbour;",
    "public class Timetable {",
    "    public Timetable(String day) {",
    "    }",
    "    public Berths berths() {",
    "        return null;",
    "    }",
    "    public void publish() {",
    "    }",
    "}",
  ],
  "harbour/Berths.java": [
    "package harbour;",
    "public class Berths {",
    "    public void reserve(Ferry ferry) {",
    "    }",
    "}",
  ],
  "harbour/Harbour.java": [
    "package harbour;",
    "public class Harbour {",
    "    private Timetable timetable;",
    "    public void plan(String day, Ferry ferry) {",
    "        timetable.berths().reserve(ferry);",
    "        new Timetable(day).publish();",
    "        current().publish();",
    "    }",
    "    private Timetable current() {",
    "        return timetable;",
    "    }",
    "}",
  ],
};

test("should resolve a Java chain through the declared result of a getter, a constructed root and an own method root", () => {
  // given
  const graph = graphOf("jvm", JAVA_CHAINS);

  // when
  const found = [5, 6, 7].flatMap(line => targetsOf(graph, "plan", line).filter(text => !/^(?:timetable\.|berths |current |Timetable )/.test(text)));

  // then
  assert.deepEqual(found, [
    "reserve -> harbour/Berths.java#reserve",
    "publish -> harbour/Timetable.java#publish",
    "publish -> harbour/Timetable.java#publish",
  ]);
});

const VENDORED = {
  "vendor/xorm.io/xorm/session.go": [
    "package xorm",
    "type Session struct {",
    "}",
    "func (s *Session) Find(beans any) error {",
    "\treturn nil",
    "}",
  ],
  "models/berth.go": [
    "package models",
    "import \"xorm.io/xorm\"",
    "func Berths(sess *xorm.Session, list []Berth) {",
    "\tsess.Find(&list)",
    "}",
  ],
};

const VENDORED_PYTHON = {
  "third_party/moorings/client.py": [
    "class MooringClient:",
    "    def book(self, berth):",
    "        pass",
  ],
  "harbour/booking.py": [
    "def book_all(client: MooringClient, berths):",
    "    client.book(berths)",
  ],
};

test("should never resolve a type into a vendored folder", () => {
  // given
  const graph = graphOf("golang", VENDORED);
  const pythonGraph = graphOf("python", VENDORED_PYTHON);

  // when
  const vendored = [...targetsOf(graph, "Berths", 4), ...targetsOf(pythonGraph, "book_all", 2)];

  // then
  assert.deepEqual(vendored, ["sess.Find -> type outside the repository", "client.book -> type outside the repository"]);
});

const JAVA_HARBOUR_OFFICE = {
  "harbour/Berth.java": [
    "package harbour;",
    "public class Berth {",
    "    public Berth(String day) {",
    "        register(day);",
    "    }",
    "    private void register(String day) {",
    "    }",
    "}",
  ],
  "harbour/Dock.java": [
    "package harbour;",
    "public class Dock {",
    "    public void moor(Ferry ferry) {",
    "    }",
    "}",
  ],
  "harbour/ShelteredDock.java": [
    "package harbour;",
    "public class ShelteredDock extends Dock {",
    "    public void moor(Ferry ferry) {",
    "        super.moor(ferry);",
    "    }",
    "}",
  ],
  "harbour/Tides.java": [
    "package harbour;",
    "public class Tides {",
    "    public static int forecast(String day) {",
    "        return 0;",
    "    }",
    "}",
  ],
  "harbour/Signals.java": [
    "package harbour;",
    "interface Signal {",
    "    void raise();",
    "}",
    ...["Red", "Green", "Yellow", "White", "Blue"].flatMap(colour => [
      `class ${colour}Signal implements Signal {`,
      "    public void raise() {",
      "    }",
      "}",
    ]),
  ],
  "harbour/HarbourOffice.java": [
    "package harbour;",
    "public class HarbourOffice {",
    "    private Signal signal;",
    "    private BerthRepository berths;",
    "    private HarbourOffice relief;",
    "    public void open(String day, Ferry ferry) {",
    "        signal.raise();",
    "        new Berth(day);",
    "        Tides.forecast(day);",
    "        relief.berths.save(ferry);",
    "        Weather.today(day);",
    "    }",
    "    public void reroute(Ferry ferry) {",
    "        var berths = pick();",
    "        berths.save(ferry);",
    "    }",
    "    private Object pick() {",
    "        return null;",
    "    }",
    "}",
  ],
};

test("should follow a constructor, a super call, a static call on a class of the repository and a field of a typed name, stop at a static call outside it, and cap an interface with many implementations", () => {
  // given
  const graph = graphOf("jvm", JAVA_HARBOUR_OFFICE);

  // when
  const found = [8, 9, 10, 11].flatMap(line => targetsOf(graph, "open", line));
  const moored = graph.methods.filter(method => method.name === "moor" && method.enclosingTypeName === "ShelteredDock").flatMap(method => method.calls.map(call => graph.methods[call.targets[0]].enclosingTypeName));
  const raised = methodOf(graph, "open").calls.find(call => call.callee === "raise");

  // then
  assert.deepEqual(found, [
    "Berth -> harbour/Berth.java#Berth",
    "Tides.forecast -> harbour/Tides.java#forecast",
    "berths.save -> type outside the repository",
    "Weather.today -> static call outside the repository",
  ]);
  assert.deepEqual(moored, ["Dock"]);
  assert.equal(raised.status, "more than 4 declarations");
  assert.ok(raised.targets.length <= 1);
});

test("should never type a local that is declared in the method by a field of the same name", () => {
  // given
  const graph = graphOf("jvm", JAVA_HARBOUR_OFFICE);

  // when
  const saved = targetsOf(graph, "reroute", 15);

  // then
  assert.deepEqual(saved, ["berths.save -> unknown type"]);
});

const GO_DOCKS = {
  "docks/dock.go": [
    "package docks",
    "type Dock struct {",
    "}",
    "func (d *Dock) Moor() {",
    "}",
    "func BuildDock() *Dock {",
    "\treturn nil",
    "}",
  ],
  "docks/plan.go": [
    "package docks",
    "var spare *Dock",
    "func Plan() {",
    "\tBuildDock()",
    "\tbuilt := BuildDock()",
    "\tbuilt.Moor()",
    "\tfresh := NewDock()",
    "\tfresh.Moor()",
    "\tspare.Moor()",
    "}",
  ],
};

test("should resolve a Go function in another file of the folder, type a local by a function's result or a New constructor, and type a variable of the file", () => {
  // given
  const graph = graphOf("golang", GO_DOCKS);

  // when
  const found = [4, 6, 8, 9].flatMap(line => targetsOf(graph, "Plan", line));

  // then
  assert.deepEqual(found, [
    "BuildDock -> docks/dock.go#BuildDock",
    "built.Moor -> docks/dock.go#Moor",
    "fresh.Moor -> docks/dock.go#Moor",
    "spare.Moor -> docks/dock.go#Moor",
  ]);
});

const PYTHON_HARBOUR = {
  "harbour/tides.py": [
    "def forecast(day):",
    "    return day",
  ],
  "harbour/store.py": [
    "class BerthStore:",
    "    def save(self, day):",
    "        pass",
  ],
  "harbour/planner.py": [
    "import tides",
    "from store import BerthStore",
    "berths = BerthStore()",
    "",
    "def plan(day):",
    "    tides.forecast(day)",
    "    berths.save(day)",
  ],
};

test("should resolve a Python call on an imported module and a call on a variable of the file", () => {
  // given
  const graph = graphOf("python", PYTHON_HARBOUR);

  // when
  const found = [6, 7].flatMap(line => targetsOf(graph, "plan", line));

  // then
  assert.deepEqual(found, [
    "tides.forecast -> harbour/tides.py#forecast",
    "berths.save -> harbour/store.py#save",
  ]);
});
