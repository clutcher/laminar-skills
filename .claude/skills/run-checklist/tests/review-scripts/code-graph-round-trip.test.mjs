import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import util from "node:util";
import { execFileSync } from "node:child_process";
import { scripts } from "./scratch-change.mjs";

const { ChangeReader, CodeGraph, ExtractOutput, ExtractStep, buildCallGraphs, findHeadOfRevisions, ReviewWorktree } = await import(path.join(scripts, "code/index.mjs"));

const { MAX_TARGETS_PER_CALL } = await import(path.join(scripts, "code/extract/calls/resolution/CallTargets.mjs"));

const EVALS = path.resolve(scripts, "../../../evals/review");
const GRADER = path.resolve(scripts, "../../../evals/grade.mjs");
const SCRATCH = createTemporaryFolder("laminar-round-trip-");

test.after(() => fs.rmSync(SCRATCH, { recursive: true, force: true }));

const evalCases = () => fs.readdirSync(EVALS, { withFileTypes: true })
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

for (const caseName of evalCases()) {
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
