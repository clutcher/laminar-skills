import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { findMethodRelationFinder } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));
const referencesIn = source => findMethodRelationFinder(source.driver.diffDriver).findReferencesIn(null, source);
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { AbstractionWalker } = await import(path.join(scripts, "code/extract/walk/AbstractionWalker.mjs"));
const { resolveTheWalkedReferences } = await import(path.join(scripts, "code/extract/walk/WalkedReferenceResolution.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { CodeGraph } = await import(path.join(scripts, "code/graph/CodeGraph.mjs"));
const { Scale } = await import(path.join(scripts, "code/graph/abstractions/Scale.mjs"));

const FARE_DESK = "ferry/src/main/java/com/example/ferry/FareDesk.java";

const FARE_DESK_JAVA = [
  "public class FareDesk {",
  "    private static final int CHILD_AGE_LIMIT = 12;",
  "",
  "    public Fare fareFor(Passenger passenger) {",
  "        // the tariff applies a child discount below the age limit",
  "        if (passenger.age < CHILD_AGE_LIMIT) {",
  "            passenger.discounted = tariffs.childFare(\"CHILD\");",
  "        }",
  "        return new Fare(passenger.age);",
  "    }",
  "}",
];

const sourceOf = (filePath, lines) => SourceText.createForFile(filePath, lines, findDriver(filePath));

const asText = reference => `${reference.line} ${reference.kind} ${reference.receiver || "-"} ${reference.name}`;

test("should record what a line of code names as calls, field reads, field writes, type uses and literals, and nothing a comment names", () => {
  // given
  const source = sourceOf(FARE_DESK, FARE_DESK_JAVA);

  // when
  const named = referencesIn(source).filter(reference => reference.line >= 5 && reference.line <= 9).map(asText);

  // then
  assert.deepEqual(named, [
    "6 READS_FIELD - passenger",
    "6 READS_FIELD passenger age",
    "6 READS_FIELD - CHILD_AGE_LIMIT",
    "7 READS_FIELD - passenger",
    "7 WRITES_FIELD passenger discounted",
    "7 READS_FIELD - tariffs",
    "7 CALLS tariffs childFare",
    "7 USES_LITERAL - CHILD",
    "9 CALLS - Fare",
    "9 READS_FIELD - passenger",
    "9 READS_FIELD passenger age",
  ]);
});

test("should place every reference under the innermost abstraction that holds its line, a constant's own line under the constant, and read it back from the saved graph", () => {
  // given
  const source = sourceOf(FARE_DESK, FARE_DESK_JAVA);
  const graph = new AbstractionWalker(new CodeGraph()).walk([{ path: FARE_DESK, declarations: readDeclarations(source), references: referencesIn(source) }]).graph;

  // when
  const readBack = CodeGraph.createFromJSON(JSON.parse(JSON.stringify(graph.toJSON())));

  // then
  assert.deepEqual(readBack.findWalkedReferencesNamed("childFare").map(reference => `${reference.from.qualifiedName} ${reference.place.startLine} ${reference.form}`), ["FareDesk#fareFor 7 dotted"]);
  assert.deepEqual(readBack.findWalkedReferencesNamed("CHILD_AGE_LIMIT").map(reference => `${reference.from.qualifiedName} ${reference.place.startLine}`), ["FareDesk#CHILD_AGE_LIMIT 2", "FareDesk#fareFor 6"]);
});

const DOCK_CLIENT = "rider-web/src/dock/dockClient.ts";

const DOCK_CLIENT_TS = [
  "export const DockQuery = gql`",
  "  query dock($id: ID!) {",
  "    dock(id: $id) { freeSlots }",
  "  }",
  "`;",
  "export async function dockOf(bikeId) {",
  "  // calls `/api/fleet/bikes/${bikeId}/dock` once",
  "  const response = await fetch(`/api/fleet/bikes/${bikeId}/dock`);",
  "  return response.json();",
  "}",
];

test("should record the words of a query string as query reads and a path in a template string as a route, and no text a comment holds", async () => {
  // given
  const { findQueryReferences } = await import(path.join(scripts, "code/extract/abstractions/method/generic/references/QueryReferences.mjs"));
  const source = sourceOf(DOCK_CLIENT, DOCK_CLIENT_TS);

  // when
  const queried = findQueryReferences(source).filter(reference => reference.name === "freeSlots").map(reference => `${reference.line} ${reference.form}`);
  const routes = referencesIn(source).filter(reference => reference.form === "route").map(reference => `${reference.line} ${reference.name}`);

  // then
  assert.deepEqual(queried, ["3 query"]);
  assert.deepEqual(routes, ["8 /api/fleet/bikes/${bikeId}/dock"]);
});

test("should relate a type reference to the only class of its name and leave a name two classes or two constants share unresolved with both", () => {
  // given
  const files = {
    "ferry/src/main/java/com/example/ferry/FareDesk.java": FARE_DESK_JAVA,
    "ferry/src/main/java/com/example/ferry/Fare.java": ["public class Fare {", "    public static final int CHILD_AGE_LIMIT = 12;", "}"],
    "ferry/src/main/java/com/example/ferry/Passenger.java": ["public class Passenger {", "}"],
    "ferry/src/main/java/com/example/ferry/kids/Passenger.java": ["public class Passenger {", "}"],
  };
  const walker = new AbstractionWalker(new CodeGraph()).walk(Object.entries(files).map(([filePath, lines]) => {
    const source = sourceOf(filePath, lines);
    return { path: filePath, declarations: readDeclarations(source), references: referencesIn(source) };
  }));

  // when
  const graph = CodeGraph.createFromJSON(JSON.parse(JSON.stringify(resolveTheWalkedReferences(walker.graph).toJSON())));
  const fareDesk = graph.listAbstractionsAt(Scale.METHOD).find(abstraction => abstraction.qualifiedName === "FareDesk#fareFor");

  // then
  assert.deepEqual(graph.findRelationsFrom(fareDesk).map(relation => `${relation.kind} ${relation.to.qualifiedName} ${relation.place.startLine}`), ["USES_TYPE Fare 4", "USES_TYPE Fare 9"]);
  assert.deepEqual(graph.findUnresolvedFrom(fareDesk).map(unresolvedReference => `${unresolvedReference.reference.name} ${unresolvedReference.possibleTargets.length}`), ["Passenger 2", "CHILD_AGE_LIMIT 2"]);
});

test("should declare every field and constant of a Java class and of a Kotlin file, and no local of a method", () => {
  // given
  const java = sourceOf("ferry/src/main/java/com/example/ferry/FareTable.java", [
    "public class FareTable {",
    "    private static final int CHILD_AGE_LIMIT = 12;",
    "    private final Tariffs tariffs;",
    "    private final Map<String, Integer> faresByRoute = new HashMap<>();",
    "",
    "    public int fareOf(String route) {",
    "        int base = faresByRoute.get(route);",
    "        return base;",
    "    }",
    "}",
  ]);
  const kotlin = sourceOf("ferry/src/main/kotlin/com/example/ferry/FareTable.kt", [
    "const val DEFAULT_ROUTE = \"harbour\"",
    "class FareTable(private val tariffs: Tariffs) {",
    "    private val faresByRoute = mutableMapOf<String, Int>()",
    "    companion object {",
    "        const val CHILD_AGE_LIMIT = 12",
    "    }",
    "    fun fareOf(route: String): Int {",
    "        val base = faresByRoute.getValue(route)",
    "        return base",
    "    }",
    "}",
  ]);

  // when
  const variablesOf = source => readDeclarations(source).filter(declaration => declaration.scale === "VARIABLE").map(declaration => `${declaration.line} ${declaration.name}`).sort();

  // then
  assert.deepEqual(variablesOf(java), ["2 CHILD_AGE_LIMIT", "3 tariffs", "4 faresByRoute"]);
  assert.deepEqual(variablesOf(kotlin), ["1 DEFAULT_ROUTE", "3 faresByRoute", "5 CHILD_AGE_LIMIT"]);
});

test("should relate a type reference to the class of its own application where another application declares a class of the same name", () => {
  // given
  const files = {
    "ticket-office/src/main/java/org/harbour/ticketoffice/notice/BookingNotices.java": ["public class BookingNotices {", "    public PassengerNoticeSeverity severity() { return null; }", "}"],
    "ticket-office/src/main/java/org/harbour/ticketoffice/notice/PassengerNoticeSeverity.java": ["public enum PassengerNoticeSeverity {", "    INFO", "}"],
    "crossing-schedule/src/main/java/org/harbour/crossingschedule/notice/PassengerNoticeSeverity.java": ["public enum PassengerNoticeSeverity {", "    INFO", "}"],
  };
  const walker = new AbstractionWalker(new CodeGraph(), { roots: ["ticket-office/pom.xml", "crossing-schedule/pom.xml"] }).walk(Object.entries(files).map(([filePath, lines]) => {
    const source = sourceOf(filePath, lines);
    return { path: filePath, declarations: readDeclarations(source), references: referencesIn(source) };
  }));

  // when
  const graph = resolveTheWalkedReferences(walker.graph);
  const severity = graph.listAbstractionsAt(Scale.METHOD).find(abstraction => abstraction.qualifiedName === "BookingNotices#severity");

  // then
  assert.deepEqual(graph.findRelationsFrom(severity).map(relation => `${relation.kind} ${relation.to.place.file.split("/")[0]}`), ["USES_TYPE ticket-office"]);
  assert.deepEqual(graph.findUnresolvedFrom(severity), []);
});
