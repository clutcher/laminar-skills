import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { planTheCallsOfTheLoops } from "./planned-relations-fixture.mjs";
import { scripts } from "./scratch-change.mjs";

const { listEndMethodsOfTheRun, listIdsOfTheIoCalls, listUnknownEndMethods } = await import(path.join(scripts, "review/judges/io/EndMethodsOfTheRun.mjs"));
const { buildCostPlan } = await import(path.join(scripts, "review/judges/cost/CostPlan.mjs"));

const IO_PATHS = "judge-performance-io-paths";

const MANIFESTS = "ferries/src/main/java/org/harbour/ferries/manifest";

const placeIn = (file, line, text) => ({ path: `${MANIFESTS}/${file}`, line, text });

const hopIn = (file, line, method, call) => ({ ...placeIn(file, line, `${call}(passenger);`), method, call });

const THE_MANIFEST_STORE = { path: `${MANIFESTS}/ManifestStore.java`, from: 20, to: 26, method: "ManifestStore#append" };

const THE_APPEND_CALL = { line: 22, col: 8, call: "jdbc.update", callee: "update", on: ["org.harbour.jdbc.Database"], text: "jdbc.update(APPEND, passenger.name());" };

const loopIn = (file, line) => ({ ...placeIn(file, line, "for (Passenger passenger : passengers) {"), form: "for" });

const THROUGH_THE_CLERK = hopIn("ManifestClerk.java", 31, "ManifestClerk#enter", "store.append");

const ioChainAbstractionOf = (displayName, loops) => ({
  abstraction: { displayName, path: `${MANIFESTS}/Boarding.java`, ioReach: { walk: "repository", up: [], down: loops.map(({ loop, hops }) => ({ direction: "down", loop, ends: [{ hops, end: THE_MANIFEST_STORE, endCalls: [THE_APPEND_CALL] }] })) } },
});

const THE_MANIFEST_IO_CHAIN_ABSTRACTIONS = [
  ioChainAbstractionOf("Boarding#boardAll", [
    { loop: loopIn("Boarding.java", 40), hops: [hopIn("Boarding.java", 41, "Boarding#boardAll", "clerk.enter"), THROUGH_THE_CLERK] },
    { loop: loopIn("Boarding.java", 60), hops: [hopIn("Boarding.java", 61, "Boarding#boardAll", "desk.check"), hopIn("CheckDesk.java", 12, "CheckDesk#check", "clerk.enter"), THROUGH_THE_CLERK] },
  ]),
  ioChainAbstractionOf("Boarding#reboard", [
    { loop: loopIn("Boarding.java", 80), hops: [hopIn("Boarding.java", 81, "Boarding#reboard", "store.append")] },
  ]),
];

const ioPathsFileOf = ioChainAbstractions => planTheCallsOfTheLoops(ioChainAbstractions).judgeCalls[0].text;

const MANIFEST_RULES = [
  { id: "R1", on: "org.harbour.jdbc.*", callee: ["update", "query"], answer: "io" },
  { id: "R2", on: "java.lang.String", callee: ["format"], answer: "not_io" },
];

const createEndCall = (line, callee, on) => ({ line, col: 8, call: callee, callee, on: [on], text: `${callee}(passenger);` });

const THE_UPDATE = createEndCall(22, "update", "org.harbour.jdbc.Database");

const THE_QUERY = createEndCall(23, "query", "org.harbour.jdbc.Database");

const THE_FORMAT = createEndCall(24, "format", "java.lang.String");

const AN_END_CALL_OF_NO_RULE = createEndCall(25, "note", "org.harbour.audit.AuditTrail");

const createReachedEnd = (endCalls, index) => ({
  hops: [hopIn("Boarding.java", 41 + index, "Boarding#boardAll", "store.append")],
  end: { path: `${MANIFESTS}/Store${index + 1}.java`, from: 20, to: 26, method: `Store${index + 1}#append` },
  endCalls,
});

const THE_FOUR_END_METHODS = [{
  abstraction: { displayName: "Boarding#boardAll", path: `${MANIFESTS}/Boarding.java`, ioReach: { walk: "repository", up: [], down: [{
    direction: "down", loop: loopIn("Boarding.java", 40), ends: [[THE_UPDATE], [THE_QUERY, THE_FORMAT], [THE_FORMAT, AN_END_CALL_OF_NO_RULE], [THE_FORMAT]].map(createReachedEnd),
  }] } },
}];

const listIoCallsOfEachEndMethod = ({ given }) => listEndMethodsOfTheRun(given).map(endMethod => `${endMethod.id}: ${listIdsOfTheIoCalls(endMethod, given).join(", ")}`);

const listUnknown = ({ given }) => listUnknownEndMethods(given).map(({ endMethod, endCalls }) => `${endMethod.id}: ${endCalls.map(({ id }) => id).join(", ")}`);

test("should name to the judge only the end calls a rule marks io, so an end method with none of them is not judged", () => {
  // when
  const review = planTheCallsOfTheLoops(THE_FOUR_END_METHODS, { ioCachedRules: MANIFEST_RULES });

  // then
  assert.equal(review.judgeCalls.length, 4);
  assert.deepEqual(listIoCallsOfEachEndMethod(review), ["E1: E1.1", "E2: E2.1", "E3: ", "E4: "]);
});

test("should list as unknown each end method with no io end call and an end call no rule answers, with those end calls", () => {
  // when
  const review = planTheCallsOfTheLoops(THE_FOUR_END_METHODS, { ioCachedRules: MANIFEST_RULES });

  // then
  assert.deepEqual(listUnknown(review), ["E3: E3.2"]);
});

test("should name no end call to the judge and list every end method as unknown where the rule call returns nothing", () => {
  // when
  const review = planTheCallsOfTheLoops(THE_FOUR_END_METHODS);

  // then
  assert.deepEqual(listIoCallsOfEachEndMethod(review), ["E1: ", "E2: ", "E3: ", "E4: "]);
  assert.deepEqual(listUnknown(review), ["E1: E1.1", "E2: E2.1, E2.2", "E3: E3.1, E3.2", "E4: E4.1"]);
});

test("should write the file of 1 end method with its end calls and 1 entry for each method of the repository that calls it", () => {
  // given
  const ioChainAbstractions = THE_MANIFEST_IO_CHAIN_ABSTRACTIONS;

  // when
  const text = ioPathsFileOf(ioChainAbstractions);

  // then
  assert.ok(text.startsWith([
    "### U1 · end method `ManifestStore#append`",
    "Repository root: /repo",
    "",
    `End method: E1 · ${MANIFESTS}/ManifestStore.java:20-26 · \`ManifestStore#append\``,
    "Reaching calls: 2 · Loops: 3 · End calls: 1",
    "",
    "End calls:",
    "- E1.1 · line 22 · `jdbc.update` · code: jdbc.update(APPEND, passenger.name());",
  ].join("\n")), text);
  assert.deepEqual(text.split("\n").filter(line => line.startsWith("- ferries")), [
    `- ${MANIFESTS}/Boarding.java:81 · \`Boarding#reboard\` · \`store.append\` · code: store.append(passenger);`,
    `- ${MANIFESTS}/ManifestClerk.java:31 · \`ManifestClerk#enter\` · \`store.append\` · code: store.append(passenger);`,
  ]);
});

test("should write 1 line for each loop that reaches the end method through an entry, with its place, its form, its first hop and its depth", () => {
  // given
  const ioChainAbstractions = THE_MANIFEST_IO_CHAIN_ABSTRACTIONS;

  // when
  const text = ioPathsFileOf(ioChainAbstractions);

  // then
  assert.ok(text.includes([
    "  - Loops: 2",
    `    - down · ${MANIFESTS}/Boarding.java:40 · loop \`for\` · first hop: line 41 \`clerk.enter\` · depth: 2 · changed method \`Boarding#boardAll\``,
    `    - down · ${MANIFESTS}/Boarding.java:60 · loop \`for\` · first hop: line 61 \`desk.check\` · depth: 3 · changed method \`Boarding#boardAll\``,
  ].join("\n")), text);
});

test("should write 1 full example path for each entry, the shortest, and repeat no middle hop of the other loops", () => {
  // given
  const ioChainAbstractions = THE_MANIFEST_IO_CHAIN_ABSTRACTIONS;

  // when
  const text = ioPathsFileOf(ioChainAbstractions);

  // then
  assert.equal(text.split("\n").filter(line => line === "  - Example path:").length, 2);
  assert.ok(text.includes([
    "  - Example path:",
    `    - ${MANIFESTS}/Boarding.java:40 · loop \`for\` · code: for (Passenger passenger : passengers) {`,
    `    - ${MANIFESTS}/Boarding.java:41 · \`Boarding#boardAll\` · \`clerk.enter\` · code: clerk.enter(passenger);`,
    `    - ${MANIFESTS}/ManifestClerk.java:31 · \`ManifestClerk#enter\` · \`store.append\` · code: store.append(passenger);`,
  ].join("\n")), text);
  assert.ok(!text.includes("CheckDesk.java:12"), text);
});

test("should plan the I/O paths judge as 1 call for each end method, each at the measured cost of 1 I/O paths call", () => {
  // given
  const createEndMethodCall = number => ({ judgeType: IO_PATHS, scale: "METHOD", path: `${MANIFESTS}/Store${number}.java`, canBeClosedByTheScreen: false });
  const performanceCall = { judgeType: "judge-performance-abstraction", scale: "METHOD", path: `${MANIFESTS}/Boarding.java`, canBeClosedByTheScreen: false };

  // when
  const plan = buildCostPlan({ plannedCalls: [createEndMethodCall(1), createEndMethodCall(2), createEndMethodCall(3), performanceCall], screens: { presence: [], ioRules: [] } });

  // then
  const ioPathsCostLine = plan.byJudgeType.find(costLine => costLine.judgeType === IO_PATHS);
  const oneEndMethodPlan = buildCostPlan({ plannedCalls: [createEndMethodCall(1)], screens: { presence: [], ioRules: [] } });
  assert.equal(ioPathsCostLine.judgeCalls, 3);
  assert.equal(ioPathsCostLine.newTokens, 3 * oneEndMethodPlan.byJudgeType[0].newTokens);
});
