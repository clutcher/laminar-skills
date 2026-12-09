import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildIoSummary, buildWorkflowGroups } = await import(path.join(scripts, "review/prepare/io/IoSummary.mjs"));
const { formatIoSummaryText } = await import(path.join(scripts, "review/prepare/io/IoReachText.mjs"));

const endCall = (id, callee, on) => ({ id, callee, on, call: callee, line: 1, col: 1, text: callee });

const TIMETABLE_ENDS = [
  { id: "E1", path: "ferries/Timetable.java", calls: [
    endCall("E1.1", "findBySailing", ["org.example.store.CrudStore", "ferries.SailingRepository"]),
    endCall("E1.2", "save", ["org.example.store.CrudStore", "ferries.SailingRepository"]),
    endCall("E1.3", "format", []),
  ] },
  { id: "E2", path: "ferries/Tickets.java", calls: [
    endCall("E2.1", "findBySailing", ["org.example.store.CrudStore", "ferries.TicketRepository"]),
    endCall("E2.2", "post", ["org.example.http.Client"]),
  ] },
  { id: "E3", path: "ferries/fares.py", calls: [endCall("E3.1", "post", ["remote"])] },
];

const DEPENDENCIES = { identity: "/repo/.git", files: [
  { path: "ferries/pom.xml", sha256: "a", lineCount: 90, dependencyLines: 2, lines: ["org.example:store", "org.example:http"] },
  { path: "fares/requirements.txt", sha256: "b", lineCount: 3, dependencyLines: 2, lines: ["org.example:http", "remote==2.1"] },
] };

test("should group the end calls by the language family and the first type or module they resolve to, with the other names and each callee counted", () => {
  // given
  const ends = TIMETABLE_ENDS;

  // when
  const summary = buildIoSummary(ends, DEPENDENCIES);

  // then
  assert.deepEqual(summary.groups.map(group => `${group.id} ${group.family} ${group.name} ${group.count} [${group.names.join(", ")}] ${group.callees.map(callee => `${callee.text}:${callee.count}`).join(" ")}`), [
    "G1 jvm org.example.store.CrudStore 3 [ferries.SailingRepository, ferries.TicketRepository] findBySailing:2 save:1",
    "G2 jvm org.example.http.Client 1 [] post:1",
    "G3 python remote 1 [] post:1",
  ]);
  assert.equal(summary.endCalls, 5);
  assert.equal(summary.leftOver, 1);
});

test("should list each dependency line once, in the first file that declares it, and count the lines a later file repeats", () => {
  // given
  const ends = TIMETABLE_ENDS;

  // when
  const text = formatIoSummaryText(buildIoSummary(ends, DEPENDENCIES), { repositoryRoot: "/repo" });

  // then
  assert.ok(text.includes([
    "Dependency files: 2",
    "- `ferries/pom.xml` · lines: 90 · dependency lines: 2",
    "  - org.example:store",
    "  - org.example:http",
    "- `fares/requirements.txt` · lines: 3 · dependency lines: 2 · repeated: 1",
    "  - remote==2.1",
  ].join("\n")), text);
  assert.ok(text.startsWith("I/O summary: 3 groups · End calls: 5 · left over: 1\n\nRepository root: /repo\n\nGroups:\n- G1 · `org.example.store.CrudStore` · jvm · end calls: 3\n  - also on: `ferries.SailingRepository`, `ferries.TicketRepository`\n  - `findBySailing` · 2\n  - `save` · 1"), text);
  assert.ok(text.endsWith("  - remote==2.1\n"), text);
});

const TYPES_PAST_THE_OLD_GROUP_LIMIT = 302;
const CALLEES_PAST_THE_OLD_CALLEE_LIMIT = 43;

test("should list every group and every callee of a group, with no limit on either", () => {
  // given
  const manyTypes = Array.from({ length: TYPES_PAST_THE_OLD_GROUP_LIMIT }, (_, at) => endCall(`E1.${at + 1}`, "save", [`org.example.Type${at}`]));
  const manyCallees = Array.from({ length: CALLEES_PAST_THE_OLD_CALLEE_LIMIT }, (_, at) => endCall(`E2.${at + 1}`, `call${at}`, ["org.example.Wide"]));
  const ends = [{ id: "E1", path: "a/A.java", calls: manyTypes }, { id: "E2", path: "a/B.java", calls: manyCallees }];

  // when
  const summary = buildIoSummary(ends, { files: [] });

  // then
  assert.equal(summary.groups.length, TYPES_PAST_THE_OLD_GROUP_LIMIT + 1);
  assert.equal(summary.groups[0].callees.length, CALLEES_PAST_THE_OLD_CALLEE_LIMIT);
  assert.ok(!("stops" in summary));
});

const DOCK_COUNTER_ENDS = [
  { id: "E1", path: "docks/counter.py", calls: [
    endCall("E1.1", "len", ["bare:python"]),
    endCall("E1.2", "open", ["bare:python"]),
    endCall("E1.3", "len", ["bare:python"]),
  ] },
  { id: "E2", path: "docks/ledger.go", calls: [endCall("E2.1", "append", ["bare:golang"])] },
];

test("should give the bare calls of each language family a group of their own, marked unresolved in the summary", () => {
  // given
  const ends = DOCK_COUNTER_ENDS;

  // when
  const text = formatIoSummaryText(buildIoSummary(ends, { files: [] }), { repositoryRoot: "/repo" });

  // then
  assert.ok(text.includes("- G1 · `bare:python` · python · unresolved · end calls: 3\n  - `len` · 2\n  - `open` · 1"), text);
  assert.ok(text.includes("- G2 · `bare:golang` · golang · unresolved · end calls: 1\n  - `append` · 1"), text);
});

test("should hand the workflow 1 group per exact set of names with the id of its group in the summary, so the workflow covers each end call by every name it has", () => {
  // given
  const ends = TIMETABLE_ENDS;

  // when
  const groups = buildWorkflowGroups(ends);

  // then
  assert.deepEqual(groups, [
    [["org.example.store.CrudStore", "ferries.SailingRepository"], [["findBySailing", ["E1.1"]], ["save", ["E1.2"]]], "G1"],
    [["org.example.store.CrudStore", "ferries.TicketRepository"], [["findBySailing", ["E2.1"]]], "G1"],
    [["org.example.http.Client"], [["post", ["E2.2"]]], "G2"],
    [["remote"], [["post", ["E3.1"]]], "G3"],
  ]);
});
