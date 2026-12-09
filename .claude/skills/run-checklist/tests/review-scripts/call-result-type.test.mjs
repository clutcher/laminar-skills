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

const targetsCalledOn = (graph, caller, line) => {
  const method = graph.methods.find(method => method.name === caller);
  return method.calls.filter(call => call.line === line).map(call => call.targets.map(id => `${graph.methods[id].enclosingTypeName}.${graph.methods[id].name}`)).flat();
};

const HARBOUR = {
  "ferry/Ferry.java": [
    "package ferry;",
    "public class Ferry {",
    "    public void depart() {",
    "        System.out.println(\"departing\");",
    "    }",
    "    public Ferry refuel() {",
    "        return this;",
    "    }",
    "}",
  ],
  "ferry/Fleet.java": [
    "package ferry;",
    "public class Fleet {",
    "    public Ferry ferryNamed(String name) {",
    "        return new Ferry();",
    "    }",
    "}",
  ],
  "ferry/Harbour.java": [
    "package ferry;",
    "public class Harbour {",
    "    private Fleet fleet;",
    "    public void open() {",
    "        Ferry ferry = fleet.ferryNamed(\"Aurora\");",
    "        ferry.depart();",
    "        fleet.ferryNamed(\"Borealis\").refuel().depart();",
    "        new Ferry().depart();",
    "    }",
    "}",
  ],
};

test("should type a local value by the type the called method returns", () => {
  // given
  const graph = graphOf("jvm", HARBOUR);

  // when
  const targets = targetsCalledOn(graph, "open", 6);

  // then
  assert.deepEqual(targets, ["Ferry.depart"]);
});

test("should follow a chain of calls through the type each call returns, its own type included", () => {
  // given
  const graph = graphOf("jvm", HARBOUR);

  // when
  const targets = targetsCalledOn(graph, "open", 7);

  // then
  assert.deepEqual(targets, ["Fleet.ferryNamed", "Ferry.refuel", "Ferry.depart"]);
});

test("should type the result of a constructor call by the type it constructs", () => {
  // given
  const graph = graphOf("jvm", HARBOUR);

  // when
  const targets = targetsCalledOn(graph, "open", 8);

  // then
  assert.ok(targets.includes("Ferry.depart"));
});
