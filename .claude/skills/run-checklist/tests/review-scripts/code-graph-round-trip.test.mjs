import crypto from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import util from "node:util";
import { execFileSync } from "node:child_process";
import { scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { ChangeReader, CodeGraph, ExtractOutput, ExtractStep, buildCallGraphs, findHeadOfRevisions, ReviewWorktree } = await import(path.join(scripts, "code/index.mjs"));

const { MAX_TARGETS_PER_CALL } = await import(path.join(scripts, "code/extract/calls/resolution/CallTargets.mjs"));

const EVALS = path.resolve(scripts, "../../../evals/review");
const GRADER = path.resolve(scripts, "../../../evals/grade.mjs");
const SCRATCH = createTemporaryFolder("laminar-round-trip-");

test.after(() => fs.rmSync(SCRATCH, { recursive: true, force: true }));

const FORM_SWITCH = "CODE_GRAPH_ROUND_TRIP";

const FULL_FORM = "full";

const COMMAND_OF_THE_FULL_FORM = `${FORM_SWITCH}=${FULL_FORM} node --test .claude/skills/run-checklist/tests/review-scripts/code-graph-round-trip.test.mjs`;

const CASES_FOR_EACH_SAMPLED_ONE = 12;

// Each of these cases runs lines of the languages that no sampled case and no other test runs.
const CASES_BESIDE_THE_SAMPLE = new Map([
  ["shell-functions-file-named-for-its-subject", "SQL declarations, a change that only a patch gives, and a comment above every declaration"],
  ["domain-imports-an-out-adapter", "FastAPI routes"],
  ["hive-and-topbar-folders-beside-each-other", "Kotlin modules"],
  ["flat-root-of-mixed-kinds", "a type that a chain of calls gives"],
  ["bin-record-beside-the-bin", "a Python method whose body may be a placeholder"],
  ["core-port-takes-its-own-results-back-in-python", "a Python loop on 1 line"],
  ["exposed-type-mapped-from-the-domain-class-in-typescript", "a cast with as"],
  ["certificate-controllers-in-a-folder-beside-the-course-controller", "a parenthesis that closes on another line"],
  ["order-summary-that-the-order-implements", "a field that every implementation declares"],
]);

const isSampled = caseName => crypto.createHash("sha256").update(caseName).digest().readUInt32BE() % CASES_FOR_EACH_SAMPLED_ONE === 0;

function chooseCases(everyCase, form) {
  if (form === FULL_FORM) return everyCase;
  if (form !== undefined) throw new Error(`${FORM_SWITCH} takes only ${FULL_FORM}, and not ${form}`);

  const unknownCases = [...CASES_BESIDE_THE_SAMPLE.keys()].filter(caseName => !everyCase.includes(caseName));
  if (unknownCases.length > 0) throw new Error(`no eval case has the name ${unknownCases.join(", ")}; choose another case that runs the same lines`);
  return everyCase.filter(caseName => isSampled(caseName) || CASES_BESIDE_THE_SAMPLE.has(caseName));
}

const listEvalCases = () => fs.readdirSync(EVALS, { withFileTypes: true })
  .filter(child => child.isDirectory())
  .filter(child => fs.existsSync(path.join(EVALS, child.name, "expected.md")) && fs.existsSync(path.join(EVALS, child.name, "change.diff")))
  .map(child => child.name)
  .sort();

function changeOfTheCase(caseName) {
  const fixture = path.join(SCRATCH, caseName);
  const printed = execFileSync("node", [GRADER, "--build", fixture, path.join(EVALS, caseName)], { encoding: "utf8" }).trim().split("\n").pop();
  if (printed.endsWith(".diff")) return ChangeReader.createFromPatch(printed, null, []);
  return ChangeReader.createFromRevisions(fixture, printed, [], [], new ReviewWorktree(fixture, findHeadOfRevisions(printed)).prepareAtTheHead());
}

const asSavedJson = graph => JSON.parse(JSON.stringify(graph.toJSON()));

const withoutTheExitRoles = saved => ({
  ...saved,
  methods: saved.methods.map(method => ({ ...method, calls: method.calls.map(({ exit, ...call }) => call) })),
  files: saved.files.map(({ exit, ...file }) => file),
});

const isANarrowingOf = (narrowed, every) => narrowed.length > 0 && narrowed.every(target => every.includes(target));

const withTheOverloadsTheViewNarrowed = (built, view) => ({
  ...built,
  methods: built.methods.map((method, position) => ({
    ...method,
    calls: method.calls.map((call, index) => {
      const viewed = view.methods[position].calls[index];
      return call.args !== undefined && viewed && isANarrowingOf(viewed.targets, call.targets) ? { ...call, targets: viewed.targets } : call;
    }),
  })),
});

const everyCase = listEvalCases();

const chosenCases = chooseCases(everyCase, process.env[FORM_SWITCH]);

const leftOutCount = everyCase.length - chosenCases.length;

if (leftOutCount > 0) {
  test(`should read back the code graph of the ${leftOutCount} eval cases outside the sample`, { skip: `this run read ${chosenCases.length} of ${everyCase.length} cases; every case runs with ${COMMAND_OF_THE_FULL_FORM}` });
}

for (const caseName of chosenCases) {
  test(`should read back the code graph of the ${caseName} case as the graph extract wrote, with every call graph it was built from, the exit roles the graph adds and the overloads the argument count of a call narrows`, () => {
    // given
    const step = new ExtractStep(changeOfTheCase(caseName), { indexCacheFolder: path.join(SCRATCH, "cache") });
    const written = asSavedJson(new ExtractOutput(step, step.run()).getOrBuildCodeGraph());

    // when
    const readBack = CodeGraph.createFromJSON(written);

    // then
    assert.deepEqual(asSavedJson(readBack), written);
    const views = buildCallGraphs(readBack, { nameMatchedTargets: MAX_TARGETS_PER_CALL });
    for (const built of step.callGraphs.listEveryCallGraph()) {
      const viewed = withoutTheExitRoles(views.get(built.family).convertToSaved());
      assert.ok(util.isDeepStrictEqual(viewed, withTheOverloadsTheViewNarrowed(built.convertToSaved(), viewed)), `the ${built.family} call graph differs`);
      assert.deepEqual(views.get(built.family).methodReferences, built.methodReferences);
    }
  });
}
