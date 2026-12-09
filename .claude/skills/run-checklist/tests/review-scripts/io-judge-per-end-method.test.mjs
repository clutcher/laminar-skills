import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { codeUnderReviewOfThePrepareReturn, ioPathsOfThePrepareReturn } from "./prepare-return.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.resolve(here, "../../../../../plugins/laminar");
const scripts = path.join(plugin, "skills/review/scripts");

const { buildIoPaths } = await import(path.join(scripts, "review/prepare/io/IoPaths.mjs"));
const { formatIoPathsText } = await import(path.join(scripts, "review/prepare/io/IoReachText.mjs"));
const { buildCostPlan } = await import(path.join(scripts, "review/prepare/agents/CostPlan.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { CHECK_NAMES } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));

const A_META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;

const JUDGE_BODY = fs.readFileSync(path.join(plugin, "workflows/review-judge.js"), "utf8").replace(A_META_BLOCK, "");

async function runTheJudgeWorkflow(args, answer) {
  const spawned = [];
  const agent = async (prompt, options) => {
    spawned.push({ prompt, options });
    return answer(options);
  };
  const parallel = thunks => Promise.all(thunks.map(thunk => thunk()));
  const made = new Function("args", "agent", "parallel", "phase", "log", `return (async () => { ${JUDGE_BODY} })()`);
  const out = await made(args, agent, parallel, () => {}, () => {});
  return { out, spawned };
}

const RUN_FOLDER = "/runs/harbour-ferry-manifest";

const IO_PATHS = "judge-performance-io-paths";

const numberOf = id => Number(id.replace(/^[A-Z]+/, ""));

const MANIFEST_RULES = [
  { on: "org.harbour.jdbc.*", callee: ["update", "query"], answer: "io" },
  { on: "java.lang.String", callee: ["format"], answer: "not_io" },
];

const preparedOf = ioPaths => ({
  fileForm: "code-under-review/{id}-{judgeType}.md",
  codeUnderReview: { judgeTypes: [IO_PATHS], checkSets: [["P1", "P2"]], list: ioPaths.map(ioPath => [numberOf(ioPath.id), 0, 0, 0]) },
  screenBatches: [],
  gate: {},
  checkNames: CHECK_NAMES,
  ioRuleScreenCall: { file: "io-summary.md", groups: 2, endCalls: 5 },
  ioCachedRules: null,
  ioGroups: [
    [["org.harbour.jdbc.Database"], [["update", ["E1.1"]], ["query", ["E2.1"]]]],
    [["java.lang.String"], [["format", ["E2.2", "E3.1", "E4.1"]]]],
  ],
  ioPaths: ioPaths.map(ioPath => [numberOf(ioPath.id), numberOf(ioPath.endMethod), ioPath.endCalls.length]),
});

const THE_FOUR_END_METHODS = [
  { id: "U1", endMethod: "E1", endCalls: ["E1.1"] },
  { id: "U2", endMethod: "E2", endCalls: ["E2.1", "E2.2"] },
  { id: "U3", endMethod: "E3", endCalls: ["E3.1", "E3.2"] },
  { id: "U4", endMethod: "E4", endCalls: ["E4.1"] },
];

const answerWith = rules => options => {
  if (options.label === "screen-io rules") return rules ? { rules } : null;
  return { findings: [] };
};

const ioPathsJudgeCallsOf = spawned => spawned.filter(spawnedAgent => spawnedAgent.options.label.startsWith("judge performance-io-paths "));

test("should judge only the end methods that hold an end call a rule marks io, with 1 call for each of them", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(THE_FOUR_END_METHODS) };

  // when
  const { spawned } = await runTheJudgeWorkflow(args, answerWith(MANIFEST_RULES));

  // then
  assert.deepEqual(ioPathsJudgeCallsOf(spawned).map(ioPathsJudgeCall => ioPathsJudgeCall.prompt), [
    `${RUN_FOLDER}/code-under-review/U1-${IO_PATHS}.md\nChecks to answer: P1 Looped I/O, P2 Repeated Retrieval\nI/O ends: E1.1`,
    `${RUN_FOLDER}/code-under-review/U2-${IO_PATHS}.md\nChecks to answer: P1 Looped I/O, P2 Repeated Retrieval\nI/O ends: E2.1`,
  ]);
});

test("should hand back as unknown each end method with no io end call and an end call no rule answers, with those end calls", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(THE_FOUR_END_METHODS) };

  // when
  const { out } = await runTheJudgeWorkflow(args, answerWith(MANIFEST_RULES));

  // then
  assert.deepEqual(out.ioScreen.unknown, [{ endMethod: "E3", endCalls: ["E3.2"] }]);
});

test("should close the checks of an end method that is not judged with the reason that says whether it is unknown or not io", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(THE_FOUR_END_METHODS) };

  // when
  const { out } = await runTheJudgeWorkflow(args, answerWith(MANIFEST_RULES));

  // then
  assert.deepEqual(out.notRun.filter(notRunCheck => notRunCheck.check === "P1").map(notRunCheck => `${notRunCheck.codeUnderReviewId} ${notRunCheck.reason}`), [
    "U3 no rule answered an end call of this end method and no end call of it is io, so it is listed as unknown",
    "U4 the I/O rules marked no end call of this end method io",
  ]);
});

test("should run no I/O paths judge and list every end method as unknown where the rule call returns nothing", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(THE_FOUR_END_METHODS) };

  // when
  const { out, spawned } = await runTheJudgeWorkflow(args, answerWith(null));

  // then
  assert.deepEqual(ioPathsJudgeCallsOf(spawned), []);
  assert.deepEqual(out.ioScreen.unknown.map(unknownEndMethod => unknownEndMethod.endMethod), ["E1", "E2", "E3", "E4"]);
});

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

const A_CHANGED_BOARDING = {
  id: "A1", displayName: "Boarding#reboard", name: "reboard", enclosingTypeName: "Boarding", scale: "METHOD", changeKind: "INTERNALS_CHANGED",
  path: `${MANIFESTS}/Boarding.java`, lines: { from: 78, to: 84 }, isTest: false, boundaryRank: "DOMAIN_MODEL", visibility: "PUBLIC",
  measures: { stepCount: 1 },
  facts: { hiddenDependency: false, interactionAssertion: false, trivialHunk: false },
  sameDecisionAt: [], comments: [], testFriction: [], children: [],
  slice: { need: "THE_MEMBER_AND_ITS_TYPE_HEADS", bytes: 0, sections: [{ section: "ownLines", lines: ["80: for (Passenger passenger : passengers) {", "81: store.append(passenger);"] }] },
  ioReach: { walk: "repository", up: [], down: [{ direction: "down", loop: loopIn("Boarding.java", 80), ends: [{
    hops: [hopIn("Boarding.java", 81, "Boarding#reboard", "store.append")],
    end: THE_MANIFEST_STORE,
    endCalls: [THE_APPEND_CALL, { line: 24, col: 8, call: "audit.note", callee: "note", on: [], text: "audit.note(passenger);" }],
  }] }] },
};

test("should write no batch of end calls for the I/O screen, and hand the workflow every end call of each end method", () => {
  // given
  const runFolder = createTemporaryFolder("laminar-io-per-end-method-");
  const cacheFolder = createTemporaryFolder("laminar-io-per-end-method-rules-");

  // when
  const step = new PrepareStep({ mode: "REPOSITORY", target: "/repo", abstractions: [A_CHANGED_BOARDING] }, { ruleCache: new IoRuleCache(cacheFolder) }).run();
  const prepared = step.buildPreparedReturn(step.writeTo(runFolder));

  // then
  const ioPathsId = codeUnderReviewOfThePrepareReturn(prepared).find(judgeCall => judgeCall.judgeType === IO_PATHS).id;
  assert.equal(fs.existsSync(path.join(runFolder, "io-ends")), false);
  assert.ok(!("ioScreenBatches" in prepared));
  assert.deepEqual(ioPathsOfThePrepareReturn(prepared), [{ id: ioPathsId, endMethod: "E1", endCalls: ["E1.1", "E1.2"] }]);
  fs.rmSync(runFolder, { recursive: true, force: true });
  fs.rmSync(cacheFolder, { recursive: true, force: true });
});

const ioPathsFileOf = ioChainAbstractions => {
  const ioPathsCodeUnderReview = buildIoPaths(ioChainAbstractions).judgeCalls[0];
  return formatIoPathsText({ ...ioPathsCodeUnderReview, id: "U7", displayName: ioPathsCodeUnderReview.end.method }, { repositoryRoot: "/repo" });
};

test("should write the file of 1 end method with its end calls and 1 entry for each method of the repository that calls it", () => {
  // given
  const ioChainAbstractions = THE_MANIFEST_IO_CHAIN_ABSTRACTIONS;

  // when
  const text = ioPathsFileOf(ioChainAbstractions);

  // then
  assert.ok(text.startsWith([
    "### U7 · end method `ManifestStore#append`",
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
  const endMethodCodeUnderReview = number => ({ id: `U${number}`, abstractionId: `io-paths:${MANIFESTS}/Store${number}.java:10`, judgeType: IO_PATHS, scale: "METHOD", path: `${MANIFESTS}/Store${number}.java`, isTest: false, checks: [{ id: "P1", fields: [] }, { id: "P2", fields: [] }] });
  const performanceCodeUnderReview = { id: "U9", abstractionId: "A9", judgeType: "judge-performance-abstraction", scale: "METHOD", path: `${MANIFESTS}/Boarding.java`, isTest: false, checks: [{ id: "P4", fields: [] }] };

  // when
  const plan = buildCostPlan({ codeUnderReview: [endMethodCodeUnderReview(1), endMethodCodeUnderReview(2), endMethodCodeUnderReview(3), performanceCodeUnderReview], screens: { presence: [], ioRules: [] } });

  // then
  const ioPathsCostLine = plan.byJudgeType.find(costLine => costLine.judgeType === IO_PATHS);
  const oneEndMethodPlan = buildCostPlan({ codeUnderReview: [endMethodCodeUnderReview(1)], screens: { presence: [], ioRules: [] } });
  assert.equal(ioPathsCostLine.judgeCalls, 3);
  assert.equal(ioPathsCostLine.newTokens, 3 * oneEndMethodPlan.byJudgeType[0].newTokens);
});
