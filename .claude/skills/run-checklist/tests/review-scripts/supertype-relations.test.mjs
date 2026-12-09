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

const supertypesOfTheType = (graph, name) => graph.types.find(type => type.name === name).supertypes;

const targetsCalledOn = (graph, caller, line) => {
  const method = graph.methods.find(method => method.name === caller);
  return method.calls.filter(call => call.line === line).flatMap(call => call.targets.map(id => `${graph.methods[id].enclosingTypeName}.${graph.methods[id].name}`));
};

const DECLARED_FARES = {
  "fares/Fare.java": [
    "package fares;",
    "public interface Fare {",
    "    int priceInCents();",
    "}",
  ],
  "fares/SeasonFare.java": [
    "package fares;",
    "public class SeasonFare implements Fare {",
    "    public int priceInCents() {",
    "        return 12000;",
    "    }",
    "}",
  ],
  "fares/Checkout.java": [
    "package fares;",
    "public class Checkout {",
    "    public int totalFor(Fare fare) {",
    "        return fare.priceInCents();",
    "    }",
    "}",
  ],
};

const STRUCTURAL_FARES = {
  "fares/fare.go": [
    "package fares",
    "",
    "type Fare interface {",
    "\tPriceInCents() int",
    "}",
    "",
    "type SeasonFare struct {",
    "\tzone string",
    "}",
    "",
    "func (fare SeasonFare) PriceInCents() int {",
    "\treturn 12000",
    "}",
  ],
};

test("should record the interface a class declares as a supertype of that class", () => {
  // given
  const graph = graphOf("jvm", DECLARED_FARES);

  // when
  const supertypes = supertypesOfTheType(graph, "SeasonFare");

  // then
  assert.deepEqual(supertypes, ["Fare"]);
});

test("should reach the implementation of a declared interface from a call on that interface", () => {
  // given
  const graph = graphOf("jvm", DECLARED_FARES);

  // when
  const targets = targetsCalledOn(graph, "totalFor", 4);

  // then
  assert.deepEqual(targets, ["SeasonFare.priceInCents"]);
});

test("should record an interface as a supertype of every type that holds all of its methods without declaring it", () => {
  // given
  const graph = graphOf("golang", STRUCTURAL_FARES);

  // when
  const supertypes = supertypesOfTheType(graph, "SeasonFare");

  // then
  assert.deepEqual(supertypes, ["Fare"]);
});
