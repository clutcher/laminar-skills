import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.resolve(here, "../../../../../plugins/laminar");
const scripts = path.join(plugin, "skills/review/scripts");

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

const A_META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;

const JUDGE_BODY = fs.readFileSync(path.join(plugin, "workflows/review-judge.js"), "utf8").replace(A_META_BLOCK, "");

async function runTheJudgeWorkflow(args, answer) {
  const spawned = [];
  const agent = async (prompt, options) => {
    spawned.push({ prompt, options });
    return answer(prompt, options);
  };
  const parallel = thunks => Promise.all(thunks.map(thunk => thunk()));
  const made = new Function("args", "agent", "parallel", "phase", "log", `return (async () => { ${JUDGE_BODY} })()`);
  const out = await made(args, agent, parallel, () => {}, () => {});
  return { out, spawned };
}

const RUN_FOLDER = "/runs/harbour-ferry-manifest";

const IO_PATHS = "judge-performance-io-paths";

const preparedOf = groups => ({
  fileForm: "code-under-review/{id}-{judgeType}.md",
  codeUnderReview: { judgeTypes: [IO_PATHS], checkSets: [["P1", "P2"]], list: [[1, 0, 0, 0], [2, 0, 0, 0]] },
  screenBatches: [],
  gate: {},
  ioRuleScreenCall: { file: "io-summary.md", groups: 3, endCalls: 4 },
  ioCachedRules: null,
  ioGroups: groups,
  ioPaths: [[1, 1, 2], [2, 2, 2]],
});

const THE_THREE_GROUPS = [
  [["java.lang.String"], [["format", ["E1.2", "E2.2"]]], "G1"],
  [["org.harbour.jdbc.Database"], [["update", ["E1.1"]]], "G2"],
  [["org.harbour.tides.TideService"], [["heightAt", ["E2.1"]]], "G3"],
];

const FIRST_RULES = [{ on: "java.lang.String", callee: ["format"], answer: "not_io" }];

const COMPLETION_RULES = [
  { on: "org.harbour.jdbc.*", callee: ["update"], answer: "io" },
  { on: "org.harbour.tides.TideService", callee: ["heightAt"], answer: "io" },
];

const answerWith = (first, completion) => (prompt, options) => {
  if (options.label === "screen-io rules") return { rules: first };
  if (options.label === "screen-io completion") return completion ? { rules: completion } : null;
  return { findings: [] };
};

const ioRuleScreenCallsOf = spawned => spawned.filter(spawnedAgent => spawnedAgent.options.label.startsWith("screen-io"));

const ioPathsJudgeCallsOf = spawned => spawned.filter(spawnedAgent => spawnedAgent.options.label.startsWith("judge performance-io-paths "));

test("should start 1 more rule call that names the summary and the groups that hold an end call no rule of the first call covers", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(THE_THREE_GROUPS) };

  // when
  const { spawned } = await runTheJudgeWorkflow(args, answerWith(FIRST_RULES, COMPLETION_RULES));

  // then
  assert.deepEqual(ioRuleScreenCallsOf(spawned).map(ruleScreenCall => `${ruleScreenCall.options.label}: ${ruleScreenCall.prompt}`), [
    `screen-io rules: ${RUN_FOLDER}/io-summary.md\nI/O summary: 3 groups`,
    `screen-io completion: ${RUN_FOLDER}/io-summary.md\nI/O summary: 3 groups\nGroups to answer: G2, G3`,
  ]);
});

test("should add the rules of the second rule call to the first ones before it decides which end methods are io", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(THE_THREE_GROUPS) };

  // when
  const { out, spawned } = await runTheJudgeWorkflow(args, answerWith(FIRST_RULES, COMPLETION_RULES));

  // then
  assert.deepEqual(out.ioScreen.rules, [...FIRST_RULES, ...COMPLETION_RULES]);
  assert.deepEqual(out.ioScreen.unknown, []);
  assert.deepEqual(ioPathsJudgeCallsOf(spawned).map(ioPathsJudgeCall => ioPathsJudgeCall.prompt.split("\n").pop()), ["I/O ends: E1.1", "I/O ends: E2.1"]);
});

test("should start the second rule call only where a group holds an end call no rule covers, and list a group that the first call answered in part", async () => {
  // given
  const everyGroupCovered = [...FIRST_RULES, ...COMPLETION_RULES];
  const partlyAnswered = [[["java.lang.String"], [["format", ["E1.2"]], ["intern", ["E2.2"]]], "G1"], ...THE_THREE_GROUPS.slice(1)];

  // when
  const covered = await runTheJudgeWorkflow({ runFolder: RUN_FOLDER, prepared: preparedOf(THE_THREE_GROUPS) }, answerWith(everyGroupCovered, []));
  const leftOpen = await runTheJudgeWorkflow({ runFolder: RUN_FOLDER, prepared: preparedOf(partlyAnswered) }, answerWith([...FIRST_RULES, COMPLETION_RULES[0]], []));

  // then
  assert.deepEqual(ioRuleScreenCallsOf(covered.spawned).map(ruleScreenCall => ruleScreenCall.options.label), ["screen-io rules"]);
  assert.deepEqual(ioRuleScreenCallsOf(leftOpen.spawned).map(ruleScreenCall => ruleScreenCall.prompt.split("\n").pop()), ["I/O summary: 3 groups", "Groups to answer: G1, G3"]);
});

test("should keep the rules of the first call and list the uncovered end methods as unknown where the second rule call returns nothing", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(THE_THREE_GROUPS) };

  // when
  const { out, spawned } = await runTheJudgeWorkflow(args, answerWith(FIRST_RULES, null));

  // then
  assert.equal(ioRuleScreenCallsOf(spawned).length, 2);
  assert.deepEqual(out.ioScreen, { rules: FIRST_RULES, unknown: [{ endMethod: "E1", endCalls: ["E1.1"] }, { endMethod: "E2", endCalls: ["E2.1"] }] });
});
