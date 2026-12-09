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

const callText = call => `${call.receiver ? `${call.receiver}.` : ""}${call.callee}`;

const callsOf = (graph, name) => graph.methods.find(method => method.name === name).calls;

const readingOf = (graph, name, callee) => {
  const call = callsOf(graph, name).find(methodCall => methodCall.callee === callee);
  if (!call) return "not read";
  if (call.targets.length) return `resolved to ${call.targets.map(id => `${graph.methods[id].enclosingTypeName ? `${graph.methods[id].enclosingTypeName}#` : ""}${graph.methods[id].name}`).join(", ")}`;
  return call.end ? `end on ${(call.on || []).join(" + ") || "nothing"}` : "no end";
};

const endsOf = (graph, name) => callsOf(graph, name)
  .filter(call => call.end)
  .map(call => `${callText(call)} on ${(call.on || []).join(" + ") || "nothing"}`);

test("should carry the result of a Go call that ends a line in a dot to the first call of the next line", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/store.go": [
      "package ferries",
      "",
      "type Query struct{}",
      "",
      "func (q *Query) Where(condition string) *Query { return q }",
      "",
      "func (q *Query) Fetch() error { return nil }",
      "",
      "func NewQuery() *Query { return &Query{} }",
      "",
      "func LoadSailings(ports []string) {",
      "\tfor _, port := range ports {",
      "\t\tNewQuery().",
      "\t\t\tWhere(port).",
      "\t\t\tFetch()",
      "\t}",
      "}",
    ],
  });

  // when
  const fetch = readingOf(graph, "LoadSailings", "Fetch");

  // then
  assert.equal(fetch, "resolved to Query#Fetch");
});

test("should read a Java line that starts with a dot as the next call of the chain above it", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour {",
      "    private final BerthPlanner planner;",
      "    public void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            planner.plan(ferry)",
      "                .confirm();",
      "        }",
      "    }",
      "}",
    ],
    "berths/BerthPlanner.java": [
      "package org.harbour.berths;",
      "public class BerthPlanner {",
      "    public BerthPlan plan(String ferry) { return new BerthPlan(); }",
      "}",
    ],
    "berths/BerthPlan.java": [
      "package org.harbour.berths;",
      "public class BerthPlan {",
      "    public void confirm() { }",
      "}",
    ],
  });

  // when
  const confirm = readingOf(graph, "moor", "confirm");

  // then
  assert.equal(confirm, "resolved to BerthPlan#confirm");
});

test("should type a Java call made on a cast of its receiver", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour {",
      "    public void moor(java.util.List<Object> berths) {",
      "        for (Object berth : berths) {",
      "            ((Berth) berth).reserve();",
      "        }",
      "    }",
      "}",
    ],
    "berths/Berth.java": [
      "package org.harbour.berths;",
      "public class Berth {",
      "    public void reserve() { }",
      "}",
    ],
  });

  // when
  const reserve = readingOf(graph, "moor", "reserve");

  // then
  assert.equal(reserve, "resolved to Berth#reserve");
});

test("should name a Go call chained on a method of an interface by the result the interface declares for that method", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/db.go": [
      "package ferries",
      "",
      "import \"github.com/example/orm\"",
      "",
      "type Engine interface {",
      "\tScope(condition string) *orm.Session",
      "}",
      "",
      "func CountSailings(engine Engine, ports []string) {",
      "\tfor _, port := range ports {",
      "\t\tengine.Scope(port).Count()",
      "\t}",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "CountSailings");

  // then
  assert.deepEqual(names, ["engine.Scope on ferries.Engine", "Count on github.com/example/orm.Session"]);
});

test("should type a Go value made by a composite literal or by new, and read an assignment as no declaration", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/manifest.go": [
      "package ferries",
      "",
      "type Manifest struct{}",
      "",
      "func (m *Manifest) Seal() {}",
      "",
      "type Ledger struct{}",
      "",
      "func (l *Ledger) Close() {}",
      "",
      "func SealAll(names []string) {",
      "\tfor _, name := range names {",
      "\t\tmanifest := &Manifest{}",
      "\t\tledger := new(Ledger)",
      "\t\tmanifest.Seal()",
      "\t\tledger.Close()",
      "\t}",
      "}",
    ],
  });

  // when
  const seal = readingOf(graph, "SealAll", "Seal");
  const close = readingOf(graph, "SealAll", "Close");

  // then
  assert.equal(seal, "resolved to Manifest#Seal");
  assert.equal(close, "resolved to Ledger#Close");
});

test("should keep the type of a Java field when a method assigns the field from an untyped call", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour {",
      "    private BerthLedger ledger;",
      "    public void moor(java.util.List<String> ferries) {",
      "        ledger = LedgerFactory.open();",
      "        for (String ferry : ferries) {",
      "            ledger.record(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "berths/BerthLedger.java": [
      "package org.harbour.berths;",
      "public class BerthLedger {",
      "    public void record(String ferry) { }",
      "}",
    ],
  });

  // when
  const resolution = readingOf(graph, "moor", "record");

  // then
  assert.equal(resolution, "resolved to BerthLedger#record");
});

test("should type a lambda parameter by the element type of the collection the lambda walks", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "import java.util.List;",
      "public class Harbour {",
      "    public void moor(List<Berth> berths) {",
      "        berths.forEach(berth -> berth.reserve());",
      "    }",
      "}",
    ],
    "berths/Berth.java": [
      "package org.harbour.berths;",
      "public class Berth {",
      "    public void reserve() { }",
      "}",
    ],
  });

  // when
  const reserve = readingOf(graph, "moor", "reserve");

  // then
  assert.equal(reserve, "resolved to Berth#reserve");
});

test("should resolve a call chained on an element taken from a collection of the repository type", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "import java.util.Map;",
      "public class Harbour {",
      "    public void moor(Map<String, Berth> berthsByCode, java.util.List<String> codes) {",
      "        for (String code : codes) {",
      "            berthsByCode.get(code).reserve();",
      "        }",
      "    }",
      "}",
    ],
    "berths/Berth.java": [
      "package org.harbour.berths;",
      "public class Berth {",
      "    public void reserve() { }",
      "}",
    ],
  });

  // when
  const reserve = readingOf(graph, "moor", "reserve");

  // then
  assert.equal(reserve, "resolved to Berth#reserve");
});

test("should name a call chained on a generic method result by the type argument the receiver declares", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "import org.example.tide.TideGauge;",
      "public class Harbour {",
      "    private final Holder<TideGauge> gauge;",
      "    public void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            gauge.get().measure(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "berths/Holder.java": [
      "package org.harbour.berths;",
      "public abstract class Holder<Type> {",
      "    public Type get() { return held; }",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "moor");

  // then
  assert.deepEqual(names, ["measure on org.example.tide.TideGauge"]);
});

test("should type a receiver reached through a path of fields of any depth", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour {",
      "    private final Pier pier;",
      "    public void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            this.pier.dock.crane.lift(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "berths/Pier.java": [
      "package org.harbour.berths;",
      "public class Pier {",
      "    public Dock dock;",
      "}",
    ],
    "berths/Dock.java": [
      "package org.harbour.berths;",
      "public class Dock {",
      "    public Crane crane;",
      "}",
    ],
    "berths/Crane.java": [
      "package org.harbour.berths;",
      "public class Crane {",
      "    public void lift(String ferry) { }",
      "}",
    ],
  });

  // when
  const lift = readingOf(graph, "moor", "lift");

  // then
  assert.equal(lift, "resolved to Crane#lift");
});

test("should give a Python field the declared type of the constructor parameter it is assigned from", () => {
  // given
  const graph = graphOf("python", {
    "harbour/leases.py": [
      "from harbour.renewals import LeaseRenewal",
      "",
      "class LeaseKeeper:",
      "    def __init__(self, renewal: LeaseRenewal):",
      "        self._renewal = renewal",
      "",
      "    def renew_all(self, leases):",
      "        for lease in leases:",
      "            self._renewal.renew(lease)",
    ],
    "harbour/renewals.py": [
      "import requests",
      "",
      "class LeaseRenewal:",
      "    def renew(self, lease):",
      "        requests.post(lease)",
    ],
  });

  // when
  const renew = readingOf(graph, "renew_all", "renew");

  // then
  assert.equal(renew, "resolved to LeaseRenewal#renew");
});

test("should read a member a repository type does not declare, and the calls chained on it, as generated when the type extends nothing outside", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour {",
      "    public void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            BerthKey.builder().ferry(ferry).build();",
      "        }",
      "    }",
      "}",
    ],
    "berths/BerthKey.java": [
      "package org.harbour.berths;",
      "public class BerthKey {",
      "    private String ferry;",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "moor");

  // then
  assert.deepEqual(names, []);
});

test("should type a receiver that is a field of a call result on the same line", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/remote.go": [
      "package ferries",
      "",
      "import \"github.com/example/tides\"",
      "",
      "type Downloader struct{}",
      "",
      "func (d *Downloader) client() *tides.Client { return nil }",
      "",
      "func (d *Downloader) Fetch(ports []string) {",
      "\tfor _, port := range ports {",
      "\t\td.client().Stations.List(port)",
      "\t}",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "Fetch");

  // then
  assert.deepEqual(names, ["Stations.List on github.com/example/tides.Client.Stations"]);
});

test("should resolve a bare call in a Java inner class to a method of the class that encloses it", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour {",
      "    void refresh(String ferry) { }",
      "    class Watcher {",
      "        void watch(java.util.List<String> ferries) {",
      "            for (String ferry : ferries) {",
      "                refresh(ferry);",
      "            }",
      "        }",
      "    }",
      "}",
    ],
  });

  // when
  const refresh = readingOf(graph, "watch", "refresh");

  // then
  assert.equal(refresh, "resolved to Harbour#refresh");
});

test("should resolve a bare call to a method a static import brings from a class of the repository", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "import static org.harbour.tides.TideTables.highWater;",
      "public class Harbour {",
      "    void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            highWater(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "org/harbour/tides/TideTables.java": [
      "package org.harbour.tides;",
      "public class TideTables {",
      "    public static String highWater(String ferry) { return ferry; }",
      "}",
    ],
  });

  // when
  const highWater = readingOf(graph, "moor", "highWater");

  // then
  assert.equal(highWater, "resolved to TideTables#highWater");
});

test("should type a field a Java class inherits from a superclass of the repository", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour extends Port {",
      "    void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            ledger.record(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "berths/Port.java": [
      "package org.harbour.berths;",
      "public class Port {",
      "    protected BerthLedger ledger;",
      "}",
    ],
    "berths/BerthLedger.java": [
      "package org.harbour.berths;",
      "public class BerthLedger {",
      "    public void record(String ferry) { }",
      "}",
    ],
  });

  // when
  const resolution = readingOf(graph, "moor", "record");

  // then
  assert.equal(resolution, "resolved to BerthLedger#record");
});

test("should resolve a Java call to a method the receiver type inherits, and end a call on a member it inherits from outside", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "public class Harbour {",
      "    void moor(java.util.List<String> ferries, BerthRequest request, TideSocket socket) {",
      "        for (String ferry : ferries) {",
      "            request.send(ferry);",
      "            socket.connect(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "berths/BerthRequest.java": [
      "package org.harbour.berths;",
      "public class BerthRequest extends HarbourRequest {",
      "}",
    ],
    "berths/HarbourRequest.java": [
      "package org.harbour.berths;",
      "public class HarbourRequest {",
      "    public void send(String ferry) { }",
      "}",
    ],
    "berths/TideSocket.java": [
      "package org.harbour.berths;",
      "import org.example.net.Socket;",
      "public class TideSocket extends Socket {",
      "}",
    ],
  });

  // when
  const send = readingOf(graph, "moor", "send");
  const connect = readingOf(graph, "moor", "connect");

  // then
  assert.equal(send, "resolved to HarbourRequest#send");
  assert.equal(connect, "end on org.example.net.Socket + berths.TideSocket");
});

test("should read a Go package value declared in another file of the same package", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/storage.go": [
      "package ferries",
      "",
      "var Manifests ManifestStore",
      "",
      "type ManifestStore struct{}",
      "",
      "func (s ManifestStore) Save(name string) {}",
    ],
    "ferries/sealing.go": [
      "package ferries",
      "",
      "func SealAll(names []string) {",
      "\tfor _, name := range names {",
      "\t\tManifests.Save(name)",
      "\t}",
      "}",
    ],
  });

  // when
  const save = readingOf(graph, "SealAll", "Save");

  // then
  assert.equal(save, "resolved to ManifestStore#Save");
});

test("should read a Go call whose callee is a type of the repository as a conversion that ends nothing", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/time.go": [
      "package ferries",
      "",
      "type Stamp int64",
      "",
      "func (s Stamp) Format() string { return \"\" }",
      "",
      "func FormatAll(values []int64) {",
      "\tfor _, value := range values {",
      "\t\tStamp(value).Format()",
      "\t}",
      "}",
    ],
  });

  // when
  const format = readingOf(graph, "FormatAll", "Format");
  const stamp = readingOf(graph, "FormatAll", "Stamp");

  // then
  assert.equal(format, "resolved to Stamp#Format");
  assert.equal(stamp, "no end");
});

test("should place a JavaScript import through a path alias and through a re-export of an index file", () => {
  // given
  const graph = graphOf("javascript", {
    "src/lockers/sync.js": [
      "import { reserveSlot } from '@/lockers/api';",
      "",
      "function syncAll(lockers) {",
      "    for (const locker of lockers) {",
      "        reserveSlot(locker);",
      "    }",
      "}",
    ],
    "src/lockers/api/index.js": [
      "export { reserveSlot } from './slots';",
    ],
    "src/lockers/api/slots.js": [
      "export function reserveSlot(locker) {",
      "    return locker;",
      "}",
    ],
  });

  // when
  const reserveSlot = readingOf(graph, "syncAll", "reserveSlot");

  // then
  assert.equal(reserveSlot, "resolved to reserveSlot");
});

test("should resolve a Python call of super() to the method of the superclass of the repository", () => {
  // given
  const graph = graphOf("python", {
    "harbour/berths.py": [
      "class Berth:",
      "    def reserve(self, ferry):",
      "        return ferry",
      "",
      "class LockedBerth(Berth):",
      "    def reserve_all(self, ferries):",
      "        for ferry in ferries:",
      "            super().reserve(ferry)",
    ],
  });

  // when
  const reserve = readingOf(graph, "reserve_all", "reserve");

  // then
  assert.equal(reserve, "resolved to Berth#reserve");
});

test("should leave vendored files and declaration files out of the call graph", () => {
  // given
  const graph = graphOf("javascript", {
    "src/vendor/tides.js": ["function measure(port) {", "    return port;", "}"],
    "src/types/tides.d.ts": ["declare class Gauge {", "    measure(port: string): number;", "}"],
    "src/harbour.js": ["function moor(port) {", "    return port;", "}"],
  });

  // when
  const paths = [...new Set(graph.methods.map(method => method.path))];

  // then
  assert.deepEqual(paths, ["src/harbour.js"]);
});

test("should read a qualified Java construction of an imported outside type as outside the repository, whatever the repository names the same", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "import org.example.tides.TideApi;",
      "public class Harbour {",
      "    void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            new TideApi.ListStations().process(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "api/ListStations.java": [
      "package org.harbour.api;",
      "public interface ListStations {",
      "    String list();",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "moor");

  // then
  assert.deepEqual(names, ["ListStations on org.example.tides.TideApi.ListStations", "process on org.example.tides.TideApi.ListStations"]);
});

test("should read a Python import of a module outside the repository as outside, even where a file of the repository has the same name", () => {
  // given
  const graph = graphOf("python", {
    "harbour/__init__.py": [""],
    "harbour/serializers/__init__.py": [""],
    "harbour/serializers/json.py": ["def dumps(value):", "    return value"],
    "harbour/report.py": [
      "import json",
      "",
      "def write_all(berths):",
      "    for berth in berths:",
      "        json.dumps(berth)",
    ],
  });

  // when
  const names = endsOf(graph, "write_all");

  // then
  assert.deepEqual(names, ["json.dumps on json"]);
});

test("should name a receiver that no declaration types by the named receiver of the call that made it", () => {
  // given
  const graph = graphOf("javascript", {
    "lockers/sync.js": [
      "import { createPool } from 'pg-pool';",
      "",
      "function syncAll(lockers) {",
      "    const pool = createPool();",
      "    const connection = pool.connect();",
      "    for (const locker of lockers) {",
      "        connection.query(locker);",
      "    }",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "syncAll");

  // then
  assert.deepEqual(names, ["createPool on pg-pool", "pool.connect on pg-pool.createPool", "connection.query on pg-pool.createPool"]);
});

test("should name a call on a global of the JavaScript runtime by its own name", () => {
  // given
  const graph = graphOf("javascript", {
    "lockers/beacon.js": [
      "function reportAll(lockers) {",
      "    for (const locker of lockers) {",
      "        navigator.sendBeacon(locker);",
      "    }",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "reportAll");

  // then
  assert.deepEqual(names, ["navigator.sendBeacon on navigator"]);
});

test("should name a bare call of a function a parameter holds by the function group, and end no call of a function the method declares", () => {
  // given
  const graph = graphOf("javascript", {
    "lockers/each.js": [
      "function eachLocker(lockers, visit) {",
      "    const mark = (locker) => locker;",
      "    for (const locker of lockers) {",
      "        visit(locker);",
      "        mark(locker);",
      "    }",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "eachLocker");
  const mark = readingOf(graph, "eachLocker", "mark");

  // then
  assert.deepEqual(names, ["visit on function:javascript"]);
  assert.equal(mark, "no end");
});

test("should name a Go call on a value of an outside package by the package and the value", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/log.go": [
      "package ferries",
      "",
      "import \"os\"",
      "",
      "func FlushAll(names []string) {",
      "\tfor _, name := range names {",
      "\t\tos.Stderr.Sync()",
      "\t}",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "FlushAll");

  // then
  assert.deepEqual(names, ["Stderr.Sync on os.Stderr"]);
});

test("should read a negated call, and never read a private JavaScript member as a bare call", () => {
  // given
  const graph = graphOf("javascript", {
    "lockers/check.js": [
      "class Checker {",
      "    checkAll(lockers) {",
      "        for (const locker of lockers) {",
      "            if (!isOpen(locker)) this.#skip(locker);",
      "        }",
      "    }",
      "}",
    ],
  });

  // when
  const callees = callsOf(graph, "checkAll").map(callText);

  // then
  assert.deepEqual(callees, ["isOpen", "this.#skip"]);
});

test("should read no call inside a JavaScript regular expression or a template text that spans lines", () => {
  // given
  const graph = graphOf("javascript", {
    "lockers/labels.js": [
      "function labelAll(lockers) {",
      "    for (const locker of lockers) {",
      "        const pattern = /open(ed)?/;",
      "        const text = `locker",
      "            ${locker} print(now)`;",
      "        write(text, pattern);",
      "    }",
      "}",
    ],
  });

  // when
  const callees = callsOf(graph, "labelAll").map(callText);

  // then
  assert.deepEqual(callees, ["write"]);
});

test("should read no qualifier before a spread, and no dotted call inside a qualified construction", () => {
  // given
  const graph = graphOf("javascript", {
    "lockers/merge.js": [
      "function mergeAll(lockers, extra) {",
      "    for (const locker of lockers) {",
      "        merge([...extra.values()], new tides.Gauge(locker));",
      "    }",
      "}",
    ],
  });

  // when
  const calls = callsOf(graph, "mergeAll").map(call => `${call.form} ${callText(call)} ${call.status}`);

  // then
  assert.deepEqual(calls, ["bare merge no declaration", "dotted extra.values unknown type", "new Gauge type outside the repository"]);
});

test("should end a Go type with no body on its own line, so the function after it keeps no owner", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/org.go": [
      "package ferries",
      "",
      "type Fleet Harbour",
      "",
      "func CountFleets(names []string) int {",
      "\treturn len(names)",
      "}",
    ],
  });

  // when
  const enclosingTypeName = graph.methods.find(method => method.name === "CountFleets").enclosingTypeName;

  // then
  assert.equal(enclosingTypeName, "");
});

test("should read the result of a one-line Go method, and keep a call on a Go error in memory", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/id.go": [
      "package ferries",
      "",
      "type ID struct{}",
      "",
      "type Code struct{}",
      "",
      "func (c Code) Print() {}",
      "",
      "func (i ID) Code() Code { return Code{} }",
      "",
      "func PrintAll(ids []ID) error {",
      "\tfor _, id := range ids {",
      "\t\tid.Code().Print()",
      "\t}",
      "\tvar err error",
      "\treturn fmt(err.Error())",
      "}",
    ],
  });

  // when
  const print = readingOf(graph, "PrintAll", "Print");
  const message = readingOf(graph, "PrintAll", "Error");

  // then
  assert.equal(print, "resolved to Code#Print");
  assert.equal(message, "no end");
});

test("should read no Python keyword argument and no default of a parameter as a declaration of a field", () => {
  // given
  const graph = graphOf("python", {
    "harbour/command.py": [
      "from harbour.output import Writer",
      "",
      "class Command:",
      "    def __init__(self, stdout=None):",
      "        self.stdout = Writer(stdout)",
      "",
      "    def run_all(self, ferries):",
      "        for ferry in ferries:",
      "            self.stdout.write(ferry)",
    ],
    "harbour/output.py": [
      "class Writer:",
      "    def __init__(self, stream):",
      "        self.stream = stream",
      "",
      "    def write(self, text):",
      "        return text",
    ],
  });

  // when
  const write = readingOf(graph, "run_all", "write");

  // then
  assert.equal(write, "resolved to Writer#write");
});

test("should read the names of Go and TypeScript parameters, and not their types", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/each.go": [
      "package ferries",
      "",
      "func EachFerry(names []string, visit func(string)) {",
      "\tfor _, name := range names {",
      "\t\tvisit(name)",
      "\t}",
      "}",
    ],
  });

  // when
  const names = endsOf(graph, "EachFerry");

  // then
  assert.deepEqual(names, ["visit on function:golang"]);
});

test("should resolve a call chained on a Python method that returns its own object", () => {
  // given
  const graph = graphOf("python", {
    "harbour/filters.py": [
      "class DockFilter:",
      "    def where(self, **conditions):",
      "        return self",
      "",
      "    def order_by(self, column):",
      "        return self",
      "",
      "def plan_all(stations):",
      "    for station in stations:",
      "        DockFilter().where(station=station).order_by(\"slot\")",
    ],
  });

  // when
  const orderBy = readingOf(graph, "plan_all", "order_by");

  // then
  assert.equal(orderBy, "resolved to DockFilter#order_by");
});
