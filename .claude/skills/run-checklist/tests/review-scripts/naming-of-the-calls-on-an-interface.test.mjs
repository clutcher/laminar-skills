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

const readingsOf = (graph, name) => graph.methods.find(method => method.name === name).calls.map(call => {
  const targets = call.targets.map(id => `${graph.methods[id].enclosingTypeName}#${graph.methods[id].name}`).join(", ");
  const reached = targets ? `resolved to ${targets}` : "no target";
  return call.end ? `${callText(call)}: ${reached}, end on ${(call.on || []).join(" + ") || "nothing"}` : `${callText(call)}: ${reached}`;
});

const javaIn = lines => ["package org.harbour.ferries;", ...lines];

const THE_MANIFEST = javaIn([
  "import org.harbour.paper.PaperTrail;",
  "public interface Manifest extends PaperTrail {",
  "    void writeLine(String line);",
  "    Page page(int number);",
  "}",
]);

const THE_PAGE = javaIn([
  "public class Page {",
  "    public void stamp(String name) {",
  "        System.out.println(name);",
  "    }",
  "}",
]);

const aClerkCalling = calls => javaIn([
  "public class Clerk {",
  "    private final Manifest manifest;",
  "    public void record(java.util.List<String> names) {",
  "        for (String name : names) {",
  ...calls.map(call => `            ${call}`),
  "        }",
  "    }",
  "}",
]);

test("should name a call on a method that a repository interface declares by that interface before the outside type it extends", () => {
  // given
  const graph = graphOf("jvm", {
    "ferries/Manifest.java": THE_MANIFEST,
    "ferries/Clerk.java": aClerkCalling(["manifest.writeLine(name);"]),
  });

  // when
  const readings = readingsOf(graph, "record");

  // then
  assert.deepEqual(readings, ["manifest.writeLine: no target, end on ferries.Manifest + org.harbour.paper.PaperTrail"]);
});

test("should name a call by the outside supertype only where the repository interface inherits the method and declares nothing of that name", () => {
  // given
  const graph = graphOf("jvm", {
    "ferries/Manifest.java": THE_MANIFEST,
    "ferries/Clerk.java": aClerkCalling(["manifest.writeLine(name);", "manifest.archive(name);"]),
  });

  // when
  const readings = readingsOf(graph, "record");

  // then
  assert.deepEqual(readings, [
    "manifest.writeLine: no target, end on ferries.Manifest + org.harbour.paper.PaperTrail",
    "manifest.archive: no target, end on org.harbour.paper.PaperTrail + ferries.Manifest",
  ]);
});

test("should type the call chained on a method a repository interface declares with no body by the result the declaration names", () => {
  // given
  const graph = graphOf("jvm", {
    "ferries/Manifest.java": THE_MANIFEST,
    "ferries/Page.java": THE_PAGE,
    "ferries/Clerk.java": aClerkCalling(["manifest.page(1).stamp(name);"]),
  });

  // when
  const readings = readingsOf(graph, "record");

  // then
  assert.deepEqual(readings, [
    "manifest.page: no target, end on ferries.Manifest + org.harbour.paper.PaperTrail",
    "stamp: resolved to Page#stamp",
  ]);
});

const aLedgerOf = extraLines => javaIn([
  "import org.harbour.paper.PaperTrail;",
  "public abstract class TextLedger implements PaperTrail {",
  "    protected abstract void writeRow(String row);",
  "    public void writeAll(java.util.List<String> rows) {",
  "        for (String row : rows) {",
  "            writeRow(row);",
  "            archive(row);",
  "        }",
  "    }",
  ...extraLines,
  "}",
]);

test("should name a bare call on an abstract method its class declares by that class, and a bare call its class inherits from outside by the outside type", () => {
  // given
  const graph = graphOf("jvm", { "ferries/TextLedger.java": aLedgerOf([]) });

  // when
  const readings = readingsOf(graph, "writeAll");

  // then
  assert.deepEqual(readings, [
    "writeRow: no target, end on ferries.TextLedger + org.harbour.paper.PaperTrail",
    "archive: no target, end on org.harbour.paper.PaperTrail",
  ]);
});

test("should follow a bare call on an abstract method to the class of the repository that implements it", () => {
  // given
  const graph = graphOf("jvm", {
    "ferries/TextLedger.java": aLedgerOf([]),
    "ferries/CsvLedger.java": javaIn([
      "public class CsvLedger extends TextLedger {",
      "    protected void writeRow(String row) {",
      "        System.out.println(row);",
      "    }",
      "}",
    ]),
  });

  // when
  const readings = readingsOf(graph, "writeAll");

  // then
  assert.equal(readings[0], "writeRow: resolved to CsvLedger#writeRow");
});

const aLedgerNamed = name => javaIn([
  `public class ${name} extends TextLedger {`,
  "    protected void writeRow(String row) {",
  "        System.out.println(row);",
  "    }",
  "}",
]);

test("should list a bare call on an abstract method with more implementations than the walk follows as an end named by the class that declares it", () => {
  // given
  const graph = graphOf("jvm", Object.fromEntries([
    ["ferries/TextLedger.java", aLedgerOf([])],
    ...["CsvLedger", "TsvLedger", "JsonLedger", "XmlLedger", "PdfLedger"].map(name => [`ferries/${name}.java`, aLedgerNamed(name)]),
  ]));

  // when
  const readings = readingsOf(graph, "writeAll");

  // then
  assert.equal(readings[0], "writeRow: no target, end on ferries.TextLedger + org.harbour.paper.PaperTrail");
});

test("should follow a method with a body that an abstract class of the repository declares and no subclass overrides, and list no end call for it", () => {
  // given
  const graph = graphOf("jvm", {
    "ferries/TideTable.java": javaIn([
      "import org.harbour.paper.PaperTrail;",
      "public abstract class TideTable implements PaperTrail {",
      "    public abstract int heightAt(int hour);",
      "    public boolean keepsHistory() {",
      "        return false;",
      "    }",
      "}",
    ]),
    "ferries/Harbour.java": javaIn([
      "public class Harbour {",
      "    private final TideTable tides;",
      "    public void plan(java.util.List<String> ferries) {",
      "        for (String ferry : ferries) {",
      "            tides.keepsHistory();",
      "        }",
      "    }",
      "}",
    ]),
  });

  // when
  const readings = readingsOf(graph, "plan");

  // then
  assert.deepEqual(readings, ["tides.keepsHistory: resolved to TideTable#keepsHistory"]);
});
