import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runReviewCommand } from "./answered-review-fixture.mjs";
import { ARCHIVE, ARCHIVE_OF_FOLDERS } from "./archive-fixture.mjs";
import { runCommand } from "./asked-stages-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

test.after(removeScratchRepositories);

const readTheStop = async (words, folder) => {
  const { exitCode, errorLines } = await runReviewCommand(words, folder);
  assert.notEqual(exitCode, 0);
  return errorLines.join("\n").split("\n")[0];
};

test("should name the patch that --diff cannot read", async () => {
  // given
  const folder = createTemporaryFolder("stops-");

  // when
  const stop = await readTheStop(["extract", "--run", path.join(folder, "run"), "--diff", "missing.diff"], folder);

  // then
  assert.equal(stop, `extract: no patch stands at ${path.join(folder, "missing.diff")}`);
});

test("should say that the run folder is a file, in each command", async () => {
  // given
  const folder = createTemporaryFolder("stops-");
  const run = path.join(folder, "run");
  fs.writeFileSync(run, "a file of the user\n");
  fs.writeFileSync(path.join(folder, "change.diff"), "");

  // when
  const stops = [];
  for (const words of [["extract", "--run", run, "--diff", "change.diff"], ["plan", "--run", run], ["next", "--run", run], ["results", "--run", run]]) stops.push(await readTheStop(words, folder));

  // then
  assert.match(stops[0], /cannot be used, because .*run is a file; give --run a folder$/);
  for (const stop of stops.slice(1)) assert.match(stop, /^the run folder .*run is a file; a later command needs the folder that the first command printed$/);
});

test("should name the command extract where a later command gets a folder with no extract", async () => {
  // given
  const run = createTemporaryFolder("stops-");

  // when
  const stops = [];
  for (const command of ["plan", "next", "results"]) stops.push(await readTheStop([command, "--run", run], run));

  // then
  assert.deepEqual(stops, ["plan", "next", "results"].map(command => `${command}: ${path.join(run, "run-facts.json")} is missing; run extract first`));
});

async function startTheReviewOfTheArchive() {
  const { repository } = scratchChange({ "README.md": ["# Archive"] }, { [ARCHIVE]: ARCHIVE_OF_FOLDERS });
  const run = path.join(createTemporaryFolder("stops-"), "run");
  const extractTheArchive = () => runCommand(["extract", "--run", run, "--repo", repository, "--files", ARCHIVE], repository);
  await extractTheArchive();
  await runCommand(["plan", "--run", run], repository);
  await runCommand(["next", "--run", run, "--approved"], repository);
  return { repository, run, extractTheArchive };
}

for (const [name, answers] of [["nothing", [null]], ["no object", ["an answer"]], ["no hash of a call", [{ answer: {} }]]]) {
  test(`should stop on a return whose list of answers holds ${name}, and keep the stage open`, async () => {
    // given
    const { repository, run } = await startTheReviewOfTheArchive();
    const returnFile = path.join(run, "return.json");
    fs.writeFileSync(returnFile, JSON.stringify({ answers }));

    // when
    const stop = await readTheStop(["next", "--run", run, "--return", returnFile], repository);

    // then
    assert.equal(stop, `next: the file ${returnFile} holds in "answers" an entry with no "callHash", so no call takes it; give the return as the workflow wrote it`);
    assert.equal((await runCommand(["next", "--run", run], repository)).done, false);
  });
}

test("should name the command plan where the source was extracted again after the plan", async () => {
  // given
  const { repository, run, extractTheArchive } = await startTheReviewOfTheArchive();
  await extractTheArchive();

  // when
  const stops = [];
  for (const words of [["next", "--run", run], ["next", "--run", run, "--approved"], ["results", "--run", run]]) stops.push(await readTheStop(words, repository));

  // then
  for (const stop of stops) assert.match(stop, /^(next|results): extract read the source of the run folder .* again after the last plan; run plan, and then next for the calls it opens$/);
});

test("should name the command plan where a document was extracted again after the plan", async () => {
  // given
  const folder = createTemporaryFolder("stops-");
  const run = path.join(createTemporaryFolder("stops-"), "run");
  fs.writeFileSync(path.join(folder, "orders.md"), "# Orders\n\nThe shop sells tools.\n");
  const extractTheDocument = () => runCommand(["extract", "--by-judges", "--run", run, "--document", path.join(folder, "orders.md")], folder);
  await extractTheDocument();
  await runCommand(["plan", "--run", run], folder);
  await extractTheDocument();

  // when
  const stops = [];
  for (const command of ["next", "results"]) stops.push(await readTheStop([command, "--run", run], folder));

  // then
  for (const stop of stops) assert.match(stop, /again after the last plan; run plan, and then next for the calls it opens$/);
});

const createPatchOfANewFile = (file, lines) => [`diff --git a/${file} b/${file}`, "new file mode 100644", "--- /dev/null", `+++ b/${file}`, `@@ -0,0 +1,${lines.length} @@`, ...lines.map(line => `+${line}`), ""].join("\n");

test("should review a patch whose path leads out of the repository, and read no file outside it", async () => {
  // given
  const folder = createTemporaryFolder("stops-");
  const repository = path.join(folder, "shop", "orders");
  fs.mkdirSync(repository, { recursive: true });
  fs.writeFileSync(path.join(folder, "escape.ts"), "const password = \"kept outside\";\n");
  fs.writeFileSync(path.join(folder, "change.diff"), createPatchOfANewFile("../../escape.ts", ["export function run(a: number) {", "  return a + 1;", "}"]));

  for (const [name, wordsOfTheRepository] of [["patch", []], ["repository", ["--repo", repository]]]) {
    const run = path.join(folder, name);
    await runCommand(["extract", "--run", run, "--diff", "change.diff", ...wordsOfTheRepository], folder);

    // when
    await runCommand(["plan", "--run", run], folder);
    const { calls } = await runCommand(["next", "--run", run, "--approved"], folder);

    // then
    const writtenTexts = fs.readdirSync(run, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8"));
    assert.ok(calls > 0);
    assert.equal(writtenTexts.some(text => text.includes("kept outside")), false);
  }
});
