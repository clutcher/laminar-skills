import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { IoSummary } = await import(path.join(scripts, "review/judges/io/IoSummary.mjs"));

const endCall = (id, callee, on) => ({ id, callee, on });

const createEndMethods = ends => ends.map(({ path: source, calls }) => ({ place: { source }, listEndCalls: () => calls }));

const writeSummary = (ends, dependencies) => new IoSummary(createEndMethods(ends)).writeText({ mode: "REPOSITORY", target: "/repo", dependencies });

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
  const text = writeSummary(ends, DEPENDENCIES);

  // then
  assert.ok(text.startsWith("I/O summary: 3 groups · End calls: 5 · left over: 1\n"), text);
  assert.ok(text.includes([
    "- G1 · `org.example.store.CrudStore` · jvm · end calls: 3",
    "  - also on: `ferries.SailingRepository`, `ferries.TicketRepository`",
    "  - `findBySailing` · 2",
    "  - `save` · 1",
    "- G2 · `org.example.http.Client` · jvm · end calls: 1",
    "  - `post` · 1",
    "- G3 · `remote` · python · end calls: 1",
    "  - `post` · 1",
  ].join("\n")), text);
});

test("should list each dependency line once, in the first file that declares it, and count the lines a later file repeats", () => {
  // given
  const ends = TIMETABLE_ENDS;

  // when
  const text = writeSummary(ends, DEPENDENCIES);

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
  const text = writeSummary(ends, { files: [] });

  // then
  assert.equal(text.match(/^- G\d+ · /gm).length, TYPES_PAST_THE_OLD_GROUP_LIMIT + 1);
  assert.equal(text.match(/^ {2}- `call\d+` · 1$/gm).length, CALLEES_PAST_THE_OLD_CALLEE_LIMIT);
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
  const text = writeSummary(ends, { files: [] });

  // then
  assert.ok(text.includes("- G1 · `bare:python` · python · unresolved · end calls: 3\n  - `len` · 2\n  - `open` · 1"), text);
  assert.ok(text.includes("- G2 · `bare:golang` · golang · unresolved · end calls: 1\n  - `append` · 1"), text);
});

test("should name the groups with an end call that no rule answers, so a second call of the screen is asked about them", () => {
  // given
  const summary = new IoSummary(createEndMethods(TIMETABLE_ENDS));
  const rules = [{ id: "R1", on: "org.example.store.*", callee: ["*"], answer: "io" }, { id: "R2", on: "remote", callee: ["post"], answer: "io" }];

  // when
  const uncovered = summary.listIdsOfTheUncoveredGroups(rules);

  // then
  assert.deepEqual(uncovered, ["G2"]);
});
