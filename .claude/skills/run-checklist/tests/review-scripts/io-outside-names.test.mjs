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

const namesOfEnds = (graph, name) => graph.methods.find(method => method.name === name).calls
  .filter(call => call.end)
  .map(call => `${callText(call)} on ${(call.on || []).join(" + ") || "nothing"}`);

test("should name the outside type of a Java end call from its import, and a method an interface of the repository declares by that interface before the outside types it extends", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/Harbour.java": [
      "package org.harbour.berths;",
      "import org.example.store.jdbc.JdbcBerthStore;",
      "import java.nio.file.Files;",
      "public class Harbour {",
      "    private final JdbcBerthStore store;",
      "    private final BerthRepository berths;",
      "    public void moor(java.util.List<Ferry> ferries) {",
      "        for (Ferry ferry : ferries) {",
      "            store.reserve(ferry);",
      "            berths.findFreeBerth(ferry);",
      "            Files.write(ferry);",
      "            logbook.write(ferry);",
      "        }",
      "    }",
      "}",
    ],
    "berths/BerthRepository.java": [
      "package org.harbour.berths;",
      "import org.example.store.CrudStore;",
      "public interface BerthRepository extends CrudStore<Berth, Long> {",
      "    Berth findFreeBerth(Ferry ferry);",
      "}",
    ],
  });

  // when
  const names = namesOfEnds(graph, "moor");

  // then
  assert.deepEqual(names, [
    "store.reserve on org.example.store.jdbc.JdbcBerthStore",
    "berths.findFreeBerth on berths.BerthRepository + org.example.store.CrudStore",
    "Files.write on java.nio.file.Files",
    "logbook.write on nothing",
  ]);
});

test("should name a Go end call by the import path of its package and carry the name of a chain's first call to the calls chained on it, the first call included", () => {
  // given
  const graph = graphOf("golang", {
    "ferries/sailings.go": [
      "package ferries",
      "",
      "import (",
      "\t\"database/sql\"",
      "\tsq \"github.com/example/querybuilder\"",
      ")",
      "",
      "type SailingStore struct {",
      "\tdb *sql.DB",
      "}",
      "",
      "func (s *SailingStore) OpenAll(ids []string) {",
      "\tfor _, id := range ids {",
      "\t\ts.db.ExecContext(id)",
      "\t\tsq.Select(\"count(*)\").From(id)",
      "\t}",
      "}",
    ],
  });

  // when
  const names = namesOfEnds(graph, "OpenAll");

  // then
  assert.deepEqual(names, [
    "db.ExecContext on database/sql.DB",
    "sq.Select on github.com/example/querybuilder",
    "From on github.com/example/querybuilder",
  ]);
});

test("should name a Python end call by the module it is imported from, and read a class of the repository called by its bare name as its constructor", () => {
  // given
  const graph = graphOf("python", {
    "bikeshare/docks.py": [
      "import requests",
      "from bikeshare.dock_query import DockQuery",
      "from outside.mail import send_notice",
      "",
      "def refresh(stations):",
      "    for station in stations:",
      "        requests.post(station)",
      "        DockQuery(station)",
      "        send_notice(station)",
    ],
    "bikeshare/dock_query.py": [
      "class DockQuery:",
      "    def __init__(self, station):",
      "        self.station = station",
    ],
  });

  // when
  const names = namesOfEnds(graph, "refresh");

  // then
  assert.deepEqual(names, [
    "requests.post on requests",
    "send_notice on outside.mail",
  ]);
});

test("should name a JavaScript end call by the module it is required or imported from, and leave a relative import unnamed", () => {
  // given
  const graph = graphOf("javascript", {
    "lockers/sync.js": [
      "const fetcher = require('remote-fetch');",
      "import { pool as db } from 'pg-pool';",
      "const helpers = require('./helpers');",
      "",
      "function syncAll(lockers) {",
      "    for (const locker of lockers) {",
      "        fetcher.post(locker);",
      "        db.query(locker);",
      "        helpers.push(locker);",
      "        helpers.mark(locker);",
      "    }",
      "}",
    ],
  });

  // when
  const names = namesOfEnds(graph, "syncAll");

  // then
  assert.deepEqual(names, [
    "fetcher.post on remote-fetch",
    "db.query on pg-pool.pool",
    "helpers.mark on nothing",
  ]);
});

test("should name an attribute read on a class of the repository by the outside type the class extends", () => {
  // given
  const graph = graphOf("python", {
    "docks/models.py": [
      "from framework.orm import Model",
      "",
      "class Dock(Model):",
      "    def label(self):",
      "        return self.code",
      "",
      "def free_docks(stations):",
      "    for station in stations:",
      "        Dock.objects.count(station)",
    ],
  });

  // when
  const names = namesOfEnds(graph, "free_docks");

  // then
  assert.deepEqual(names, ["objects.count on framework.orm.Model.objects + docks.Dock.objects"]);
});

test("should name a receiver that a call on an outside module or type made by that call, and leave a receiver the repository made unnamed", () => {
  // given
  const graph = graphOf("python", {
    "docks/store.py": [
      "import dockdb",
      "",
      "class DockStore:",
      "    def __init__(self, path):",
      "        self.conn = dockdb.connect(path)",
      "        self.cache = make_cache(path)",
      "",
      "    def count_all(self, stations):",
      "        for station in stations:",
      "            self.conn.execute(station)",
      "            self.cache.lookup(station)",
      "",
      "def make_cache(path):",
      "    return path",
    ],
  });

  // when
  const names = namesOfEnds(graph, "count_all");

  // then
  assert.deepEqual(names, ["conn.execute on dockdb.connect()", "cache.lookup on nothing"]);
});

test("should name a bare Python call of a built-in function by the bare group of its family, and name nothing on a call chained on its result", () => {
  // given
  const graph = graphOf("python", {
    "bikeshare/counts.py": [
      "from outside.mail import send_notice",
      "",
      "def count_docks(stations):",
      "    for station in stations:",
      "        len(station.docks)",
      "        open(station.log_path).read()",
      "        send_notice(station)",
    ],
  });

  // when
  const names = namesOfEnds(graph, "count_docks");

  // then
  assert.deepEqual(names, [
    "len on bare:python",
    "open on bare:python",
    "read on nothing",
    "send_notice on outside.mail",
  ]);
});

test("should name the built-in calls of Go and a global JavaScript call by the bare group of their family", () => {
  // given
  const goGraph = graphOf("golang", {
    "ferries/manifest.go": [
      "package ferries",
      "",
      "func Manifest(names []string) int {",
      "\tseats := make(map[string]int)",
      "\ttotal := 0",
      "\tfor _, name := range names {",
      "\t\ttotal += len(name)",
      "\t}",
      "\treturn total + len(seats)",
      "}",
    ],
  });
  const javascriptGraph = graphOf("javascript", {
    "harbour/tides.js": [
      "export async function tidesOf(ports) {",
      "  for (const port of ports) {",
      "    await fetch(port.tideUrl);",
      "  }",
      "}",
    ],
  });

  // when
  const goNames = namesOfEnds(goGraph, "Manifest");
  const javascriptNames = namesOfEnds(javascriptGraph, "tidesOf");

  // then
  assert.deepEqual(goNames, ["make on bare:golang", "len on bare:golang", "len on bare:golang"]);
  assert.deepEqual(javascriptNames, ["fetch on bare:javascript"]);
});

test("should name a bare Java call by the outside type its class extends, follow it into a supertype of the repository that declares it, and leave the rest in the bare group", () => {
  // given
  const graph = graphOf("jvm", {
    "berths/BerthLedger.java": [
      "package org.harbour.berths;",
      "import org.example.jdbc.JdbcSupport;",
      "public class BerthLedger extends JdbcSupport {",
      "    public void close(java.util.List<Berth> berths) {",
      "        for (Berth berth : berths) {",
      "            template().update(berth);",
      "        }",
      "    }",
      "}",
    ],
    "berths/HarbourBase.java": [
      "package org.harbour.berths;",
      "public class HarbourBase {",
      "    protected void stamp(Berth berth) {",
      "        berth.touch();",
      "    }",
      "}",
    ],
    "berths/Pilot.java": [
      "package org.harbour.berths;",
      "public class Pilot extends HarbourBase {",
      "    public void guide(java.util.List<Berth> berths) {",
      "        for (Berth berth : berths) {",
      "            stamp(berth);",
      "            signal(berth);",
      "        }",
      "    }",
      "}",
    ],
  });

  // when
  const ledgerNames = namesOfEnds(graph, "close");
  const pilotNames = namesOfEnds(graph, "guide");
  const stamp = graph.methods.find(method => method.name === "guide").calls.find(call => call.callee === "stamp");

  // then
  assert.deepEqual(ledgerNames.filter(name => name.startsWith("template")), ["template on org.example.jdbc.JdbcSupport"]);
  assert.deepEqual(pilotNames, ["signal on bare:jvm"]);
  assert.deepEqual(stamp.targets.map(id => graph.methods[id].enclosingTypeName), ["HarbourBase"]);
});

test("should read a Go chain continued after a trailing dot as the same calls as the chain written on 1 line", () => {
  // given
  const crossingsOf = body => graphOf("golang", {
    "ferries/crossings.go": [
      "package ferries",
      "",
      "import \"example.org/tidestore\"",
      "",
      "func Crossings(store *tidestore.Session, ports []string) {",
      "\tfor _, port := range ports {",
      ...body,
      "\t}",
      "}",
    ],
  });
  const continued = crossingsOf([
    "\t\tstore.Where(\"port = ?\", port).",
    "\t\t\tAnd(\"open = ?\", true).",
    "\t\t\tFind(&port)",
  ]);
  const onOneLine = crossingsOf([
    "\t\tstore.Where(\"port = ?\", port).And(\"open = ?\", true).Find(&port)",
  ]);

  // when
  const continuedNames = namesOfEnds(continued, "Crossings");
  const oneLineNames = namesOfEnds(onOneLine, "Crossings");

  // then
  assert.deepEqual(continuedNames, oneLineNames);
  assert.ok(continuedNames.every(name => !name.includes("bare:golang")), continuedNames.join(" | "));
});

test("should not read a JavaScript async arrow function as a call", () => {
  // given
  const graph = graphOf("javascript", {
    "harbour/berths.js": [
      "export function berthsOf(ports) {",
      "  for (const port of ports) {",
      "    port.berths.forEach(async (berth) => {",
      "      await fetch(berth.url);",
      "    });",
      "  }",
      "}",
    ],
  });

  // when
  const names = namesOfEnds(graph, "berthsOf");

  // then
  assert.ok(!names.some(name => name.startsWith("async ")), names.join(" | "));
  assert.ok(names.includes("fetch on bare:javascript"), names.join(" | "));
});

test("should never read a language keyword as the type of a name, so a static call after an instanceof test is named by its own type", () => {
  // given
  const graph = graphOf("jvm", {
    "ferries/Manifest.java": [
      "package org.harbour.ferries;",
      "import java.util.Map;",
      "public class Manifest {",
      "    public void record(java.util.List<Object> entries) {",
      "        for (Object entry : entries) {",
      "            if (entry instanceof Map) {",
      "                Map.of(\"cargo\", entry);",
      "            }",
      "        }",
      "    }",
      "}",
    ],
  });

  // when
  const names = namesOfEnds(graph, "record");

  // then
  assert.deepEqual(names, ["Map.of on java.util.Map"]);
});

test("should never read a type parameter of the class or of the method as a type name, whether it declares a field, a parameter or a result", () => {
  // given
  const graph = graphOf("jvm", {
    "ferries/Berth.java": [
      "package org.harbour.ferries;",
      "import org.example.winches.Winch;",
      "public class Berth<T extends Winch> {",
      "    private final T winch;",
      "    public T current() {",
      "        return winch;",
      "    }",
      "    public void moor(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            winch.pull(ferry);",
      "            current().release(ferry);",
      "        }",
      "    }",
      "    public <K> void tie(java.util.List<K> ropes, K spare) {",
      "        for (K rope : ropes) {",
      "            rope.knot(spare);",
      "            spare.check(rope);",
      "        }",
      "    }",
      "}",
    ],
  });

  // when
  const moorNames = namesOfEnds(graph, "moor");
  const tieNames = namesOfEnds(graph, "tie");

  // then
  assert.deepEqual(moorNames, ["winch.pull on nothing", "release on nothing"]);
  assert.deepEqual(tieNames, ["rope.knot on nothing", "spare.check on nothing"]);
});
