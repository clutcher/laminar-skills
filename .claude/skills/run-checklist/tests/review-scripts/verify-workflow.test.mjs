import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const workflows = path.resolve(here, "../../../../../plugins/laminar/workflows");
const agents = path.resolve(here, "../../../../../plugins/laminar/agents/review");
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { VerifyReturns } = await import(path.join(scripts, "review/render/verdicts/VerifyReturns.mjs"));

const VERIFY_BODY = fs.readFileSync(path.join(workflows, "review-verify.js"), "utf8").replace(/^export const meta = \{[\s\S]*?\n\}\n/, "");

const RUN_FOLDER = "/runs/parcel-locker-booking";

const LOCKER_ITEM = [3, [7, 8]];
const DOOR_ITEM = [4, [9]];
const PRICING_ITEM = [5, [10]];

const mergedOf = (list, waves) => ({
  counts: { items: list.length, refuterCalls: list.reduce((sum, [, possibleFindings]) => sum + possibleFindings.length, 0) },
  verify: {
    fileForms: { refute: "refute/{number}.md", verifier: "verify/{item}.md" },
    list,
    ...(waves ? { waves } : {}),
  },
});

const refutedAt = (line, reason) => ({ answer: "refuted", line, rule: "A size is no finding on its own", reason });
const notRefutedAt = line => ({ answer: "not refuted", line, rule: "", reason: "line 31 assigns a locker and also sends the pickup code" });

const ASSIGN_LINE = "parcel-locker/src/main/java/com/example/lockerpost/locker/LockerAssignment.java:31 · notifier.sendPickupCode(parcel);";
const SIZE_LINE = "parcel-locker/src/main/java/com/example/lockerpost/locker/LockerAssignment.java:18 · LockerSize sizeFor(Parcel parcel) {";

async function run(args, answer, workflowReturnByScriptPath = {}) {
  const spawned = [];
  const notes = [];
  const workflow = async ({ scriptPath }) => {
    if (!(scriptPath in workflowReturnByScriptPath)) throw new Error(`cannot read ${scriptPath}`);
    return workflowReturnByScriptPath[scriptPath];
  };
  const agent = async (prompt, options) => {
    spawned.push({ prompt, options });
    return answer(options, spawned.filter(earlier => earlier.options.label === options.label).length);
  };
  const parallel = thunks => Promise.all(thunks.map(thunk => thunk()));
  const pipeline = (items, ...stages) => Promise.all(items.map(async (item, index) => {
    let carried = item;
    for (const stage of stages) carried = await stage(carried, item, index);
    return carried;
  }));
  const made = new Function("args", "agent", "parallel", "pipeline", "phase", "log", "workflow", `return (async () => { ${VERIFY_BODY} })()`);
  const out = await made(args, agent, parallel, pipeline, () => {}, message => notes.push(message), workflow);
  return { out, spawned, notes };
}

const refuterCallsOf = spawned => spawned.filter(spawnedAgent => spawnedAgent.options.agentType === "laminar:review-refuter");
const verifierCallsOf = spawned => spawned.filter(spawnedAgent => spawnedAgent.options.agentType === "laminar:review-verifier");

const answering = ({ refutations = {}, verdicts = {} }) => options => {
  if (options.label.startsWith("refute ")) {
    const refutation = refutations[options.label.split(" ")[1]];
    return refutation === undefined ? notRefutedAt(ASSIGN_LINE) : refutation;
  }
  const answer = verdicts[options.label.split(" ")[2]];
  return answer === undefined ? { verdicts: [] } : answer;
};

test("should spawn 1 refuter per possible finding on Sonnet at medium effort with only the path of its refute file as the message, whatever judge type raised it", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM, DOOR_ITEM]) };

  // when
  const { spawned } = await run(args, answering({}));

  // then
  assert.deepEqual(refuterCallsOf(spawned).map(spawnedAgent => [spawnedAgent.prompt, spawnedAgent.options.model, spawnedAgent.options.effort]).sort(), [
    [`${RUN_FOLDER}/refute/7.md`, "sonnet", "medium"],
    [`${RUN_FOLDER}/refute/8.md`, "sonnet", "medium"],
    [`${RUN_FOLDER}/refute/9.md`, "sonnet", "medium"],
  ]);
});

test("should read a possible finding listed with the index of its judge type as the same possible finding", async () => {
  // given
  const merged = mergedOf([[3, [[7, 0], [8, 1]]]]);
  const args = { runFolder: RUN_FOLDER, merged: { ...merged, verify: { ...merged.verify, judgeTypes: ["judge-simplicity-method", "judge-correctness-prevention"] } } };

  // when
  const { spawned } = await run(args, answering({}));

  // then
  assert.deepEqual(refuterCallsOf(spawned).map(spawnedAgent => spawnedAgent.prompt).sort(), [`${RUN_FOLDER}/refute/7.md`, `${RUN_FOLDER}/refute/8.md`]);
});

test("should keep every not refuted possible finding as its judge wrote it and spawn no verifier", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM]) };

  // when
  const { out, spawned } = await run(args, answering({}));

  // then
  assert.equal(verifierCallsOf(spawned).length, 0);
  assert.deepEqual(out.verdicts, []);
  assert.deepEqual(out.notVerified, []);
  assert.deepEqual(out.refutations.map(refutation => [refutation.possibleFinding, refutation.answer]), [[7, "not refuted"], [8, "not refuted"]]);
});

test("should send an item with a refuted possible finding to the verifier with every refutation of the item and only the refuted numbers as needed", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM, DOOR_ITEM]) };
  const answer = answering({
    refutations: { 8: refutedAt(SIZE_LINE, "the method only picks a size\nfrom the parcel dimensions") },
    verdicts: { 3: { verdicts: [{ possibleFinding: 8, decision: "reject", fact: "line 18 only reads the parcel dimensions" }] } },
  });

  // when
  const { out, spawned } = await run(args, answer);

  // then
  const verifierCalls = verifierCallsOf(spawned);
  assert.equal(verifierCalls.length, 1);
  assert.equal(verifierCalls[0].prompt, [
    `${RUN_FOLDER}/verify/3.md`,
    `Refutation: 7 · not refuted · ${ASSIGN_LINE} · none · line 31 assigns a locker and also sends the pickup code`,
    `Refutation: 8 · refuted · ${SIZE_LINE} · A size is no finding on its own · the method only picks a size from the parcel dimensions`,
    "Verdicts needed: 8",
  ].join("\n"));
  assert.deepEqual([verifierCalls[0].options.model, verifierCalls[0].options.effort], ["opus", "medium"]);
  assert.deepEqual(out.verdicts, [{ possibleFinding: 8, decision: "reject", fact: "line 18 only reads the parcel dimensions" }]);
});

test("should start a refuter call once more and list the possible finding as not verified by the refuter when neither attempt answers", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([DOOR_ITEM]) };
  const answer = answering({ refutations: { 9: null } });

  // when
  const { out, spawned } = await run(args, answer);

  // then
  assert.equal(refuterCallsOf(spawned).length, 2);
  assert.equal(verifierCallsOf(spawned).length, 0);
  assert.deepEqual(out.notVerified, [{ possibleFinding: 9, stage: "refuter" }]);
  assert.deepEqual(out.refutations, []);
});

test("should use the refutation of the second attempt when the first refuter attempt answers nothing", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([DOOR_ITEM]) };
  const answer = (options, attempt) => (attempt === 1 ? { answer: "maybe" } : notRefutedAt(ASSIGN_LINE));

  // when
  const { out, spawned } = await run(args, answer);

  // then
  assert.equal(refuterCallsOf(spawned).length, 2);
  assert.deepEqual(out.refutations.map(refutation => refutation.answer), ["not refuted"]);
  assert.deepEqual(out.notVerified, []);
});

test("should start the verifier once more and list every refuted possible finding of the item as not verified by the verifier when neither attempt answers", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM]) };
  const answer = answering({ refutations: { 7: refutedAt(ASSIGN_LINE, "the pickup code is part of assigning"), 8: refutedAt(SIZE_LINE, "only a size") }, verdicts: { 3: null } });

  // when
  const { out, spawned } = await run(args, answer);

  // then
  assert.equal(verifierCallsOf(spawned).length, 2);
  assert.deepEqual(out.verdicts, []);
  assert.deepEqual(out.notVerified, [{ possibleFinding: 7, stage: "verifier" }, { possibleFinding: 8, stage: "verifier" }]);
});

test("should drop a verdict on a possible finding that is not refuted in the item and a decision that is no verdict", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM]) };
  const answer = answering({
    refutations: { 8: refutedAt(SIZE_LINE, "only a size") },
    verdicts: { 3: { verdicts: [
      { possibleFinding: 7, decision: "reject", fact: "line 31 only assigns" },
      { possibleFinding: 8, decision: "keep", fact: "line 18 also reserves the locker" },
      { possibleFinding: 8, decision: "raise", confidence: "high", fact: "line 18 reserves the locker" },
    ] } },
  });

  // when
  const { out, notes } = await run(args, answer);

  // then
  assert.deepEqual(out.verdicts.map(verdict => [verdict.possibleFinding, verdict.decision]), [[8, "keep"]]);
  assert.deepEqual(out.notVerified, []);
  assert.ok(notes.some(note => note.includes("possible finding 7, which is not refuted in this item")));
});

test("should list a refuted possible finding the verifier left without a verdict as not verified by the verifier", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM]) };
  const answer = answering({
    refutations: { 7: refutedAt(ASSIGN_LINE, "the pickup code is part of assigning"), 8: refutedAt(SIZE_LINE, "only a size") },
    verdicts: { 3: { verdicts: [{ possibleFinding: 7, decision: "lower", confidence: "low", fact: "line 31 sends the code only on a free locker", whatWouldConfirm: "whether a parcel waits for a locker" }] } },
  });

  // when
  const { out } = await run(args, answer);

  // then
  assert.deepEqual(out.verdicts.map(verdict => [verdict.possibleFinding, verdict.decision]), [[7, "lower"]]);
  assert.deepEqual(out.notVerified, [{ possibleFinding: 8, stage: "verifier" }]);
});

test("should run only the items of its verify wave and return the wave number", async () => {
  // given
  const waves = [{ number: 1, items: [[3, 4]] }, { number: 2, items: [[5, 5]] }];
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM, DOOR_ITEM, PRICING_ITEM], waves), wave: 2 };

  // when
  const { out, spawned } = await run(args, answering({}));

  // then
  assert.deepEqual(spawned.map(spawnedAgent => spawnedAgent.prompt), [`${RUN_FOLDER}/refute/10.md`]);
  assert.equal(out.wave, 2);
});

test("should run no agent and say why when merged plans several verify waves and the call names none or one it does not plan", async () => {
  // given
  const waves = [{ number: 1, items: [[3, 4]] }, { number: 2, items: [[5, 5]] }];
  const merged = mergedOf([LOCKER_ITEM, DOOR_ITEM, PRICING_ITEM], waves);

  // when
  const runs = await Promise.all([{ runFolder: RUN_FOLDER, merged }, { runFolder: RUN_FOLDER, merged, wave: 3 }].map(args => run(args, answering({}))));

  // then
  assert.deepEqual(runs.map(stopped => stopped.spawned.length), [0, 0]);
  assert.match(runs[0].out.stopped, /make 1 call per wave with wave 1 to 2/);
  assert.match(runs[1].out.stopped, /no verify wave 3/);
  assert.deepEqual([runs[0].out.verdicts, runs[0].out.refutations, runs[0].out.notVerified], [[], [], []]);
});

test("should run no agent and say why when the call names no run folder or its run folder holds no merge return", async () => {
  // given
  const calls = [{ merged: mergedOf([LOCKER_ITEM]) }, { runFolder: RUN_FOLDER }];

  // when
  const runs = await Promise.all(calls.map(args => run(args, answering({}))));

  // then
  assert.deepEqual(runs.map(stopped => stopped.spawned.length), [0, 0]);
  assert.match(runs[0].out.stopped, /run folder/);
  assert.match(runs[1].out.stopped, /merge-return\.workflow\.js/);
});

test("should refute the listed possible finding when the call names only the run folder and the merge wrote its return there", async () => {
  // given
  const args = { runFolder: RUN_FOLDER };
  const mergeReturnInTheRunFolder = { [`${RUN_FOLDER}/merge-return.workflow.js`]: mergedOf([LOCKER_ITEM]) };

  // when
  const { spawned } = await run(args, answering({}), mergeReturnInTheRunFolder);

  // then
  assert.ok(refuterCallsOf(spawned).length > 0);
});

test("should run no agent when the merge listed no possible finding for the refuter", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([]) };

  // when
  const { out, spawned } = await run(args, answering({}));

  // then
  assert.equal(spawned.length, 0);
  assert.deepEqual(out, { verdicts: [], refutations: [], notVerified: [] });
});

test("should take the word refuter for every refuter call and the word verifier or the older word reader for the verifier", async () => {
  // given
  const answer = answering({ refutations: { 9: refutedAt(SIZE_LINE, "only a size") }, verdicts: { 4: { verdicts: [{ possibleFinding: 9, decision: "keep", fact: "line 18 reserves the locker" }] } } });
  const overrides = [
    { models: { refuter: "haiku", verifier: "sonnet" }, effort: { refuter: "low", verifier: "high" } },
    { models: { reader: "sonnet" }, effort: { reader: "low", judge: "high" } },
  ];

  // when
  const runs = await Promise.all(overrides.map(override => run({ runFolder: RUN_FOLDER, merged: mergedOf([DOOR_ITEM]), ...override }, answer)));

  // then
  assert.deepEqual(runs.map(({ spawned }) => spawned.map(spawnedAgent => [spawnedAgent.options.agentType, spawnedAgent.options.model, spawnedAgent.options.effort])), [
    [["laminar:review-refuter", "haiku", "low"], ["laminar:review-verifier", "sonnet", "high"]],
    [["laminar:review-refuter", "sonnet", "medium"], ["laminar:review-verifier", "sonnet", "low"]],
  ]);
});

test("should ask the refuter for the fields its body returns and the verifier for the fields of a verdict its body returns", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([DOOR_ITEM]) };
  const answer = answering({ refutations: { 9: refutedAt(SIZE_LINE, "only a size") }, verdicts: { 4: { verdicts: [{ possibleFinding: 9, decision: "keep", fact: "line 18 reserves the locker" }] } } });
  const refuterBody = fs.readFileSync(path.join(agents, "refuter.md"), "utf8");
  const verifierBody = fs.readFileSync(path.join(agents, "verifier.md"), "utf8");

  // when
  const { spawned } = await run(args, answer);

  // then
  const refutation = refuterCallsOf(spawned)[0].options.schema;
  assert.deepEqual(refutation.required, ["answer", "line", "rule", "reason"]);
  assert.deepEqual(refutation.properties.answer.enum, ["refuted", "not refuted"]);
  refutation.required.forEach(field => assert.ok(refuterBody.includes(`\`${field}\``), field));
  const verdict = verifierCallsOf(spawned)[0].options.schema.properties.verdicts.items;
  assert.deepEqual(verifierCallsOf(spawned)[0].options.schema.required, ["verdicts"]);
  assert.deepEqual(verdict.required, ["possibleFinding", "decision", "fact"]);
  assert.deepEqual(verdict.properties.decision.enum, ["keep", "lower", "combine", "reject"]);
  Object.keys(verdict.properties).forEach(field => assert.ok(verifierBody.includes(`\`${field}\``), field));
});

test("should return what the render reads: verdicts, refutations and not verified possible findings by number", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, merged: mergedOf([LOCKER_ITEM, DOOR_ITEM]) };
  const answer = answering({
    refutations: { 8: refutedAt(SIZE_LINE, "only a size"), 9: null },
    verdicts: { 3: { verdicts: [{ possibleFinding: 8, decision: "reject", fact: "line 18 only reads the parcel dimensions" }] } },
  });
  const { out } = await run(args, answer);
  const folder = createTemporaryFolder("laminar-verify-workflow-test-");
  const verdictsFile = path.join(folder, "verdicts.json");
  fs.writeFileSync(verdictsFile, JSON.stringify(out));

  // when
  const read = VerifyReturns.readFrom(verdictsFile);
  fs.rmSync(folder, { recursive: true, force: true });

  // then
  assert.deepEqual(Object.keys(out).sort(), ["notVerified", "refutations", "verdicts"]);
  assert.equal(read.findVerdictOf(8).decision, "reject");
  assert.equal(read.findRefutationOf(7).answer, "not refuted");
  assert.equal(read.findNotVerifiedOf(9).stage, "refuter");
  assert.equal(read.holdsRefutations, true);
});
