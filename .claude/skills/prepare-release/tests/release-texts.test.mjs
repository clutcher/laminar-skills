import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const COMPARE_SCRIPT = fileURLToPath(new URL("../scripts/compare-release-texts.mjs", import.meta.url));
const HOMEPAGE = "https://example.com/parcels";
const MANIFEST = { name: "laminar", version: "0.80.2", description: "Checks a parcel.", homepage: HOMEPAGE, license: "MIT AND CC-BY-4.0" };

const README_LINES = [
  "# Parcel Skills",
  "",
  "Ask for `laminar:parcel-check`, and read [the notes](#release-notes).",
  "",
  "The cases stand under `review/`.",
  "",
  "It needs Node.js 22 or later.",
  "",
  "## Release notes",
  "",
  "### 0.80.2",
  "",
  "## Licence",
  "",
  "The code is `plugins/laminar/skills/parcel-check/scripts/` and `plugins/laminar/evals/*.mjs`.",
  "",
];

function createRepository(context, readmeLines = README_LINES) {
  const repository = new FixtureRepository()
    .writeSettingsIntoTheRepository()
    .writeFile("README.md", readmeLines.join("\n"))
    .writeFile(".claude/package.json", JSON.stringify({ engines: { node: ">=22" } }))
    .writeFile("CITATION.cff", `title: "Parcel Skills"\nrepository-code: "${HOMEPAGE}"\nlicense:\n  - MIT\n  - CC-BY-4.0\n`)
    .writeFile("plugins/laminar/.claude-plugin/plugin.json", JSON.stringify(MANIFEST))
    .writeFile("plugins/laminar/plugin.json", JSON.stringify(MANIFEST))
    .writeFile(".claude-plugin/marketplace.json", JSON.stringify({ plugins: [MANIFEST] }))
    .writeFile("plugins/laminar/skills/parcel-check/SKILL.md", "# The parcel check\n")
    .writeFile("plugins/laminar/skills/parcel-check/scripts/checkParcel.mjs", "")
    .writeFile("plugins/laminar/workflows/weigh.js", "export const meta = { name: \"laminar-weigh\" };\n")
    .writeFile("plugins/laminar/evals/grade.mjs", "")
    .writeFile("plugins/laminar/evals/review/README.md", "");
  context.after(() => repository.remove());

  return repository;
}

function compareTexts(repository, extraArguments = []) {
  const run = spawnSync("node", [COMPARE_SCRIPT, "--root", repository.repositoryRoot, ...extraArguments], { encoding: "utf8" });
  assert.notEqual(run.status, 2, run.stderr);
  const defectClasses = run.stdout.split("\n").filter((line) => line.startsWith("DEFECT")).map((line) => line.split("  ")[1]);

  return { defectClasses, status: run.status };
}

test("should report nothing when every text agrees with the plugin", (context) => {
  // given
  const repository = createRepository(context);

  // when
  const { defectClasses, status } = compareTexts(repository);

  // then
  assert.deepEqual(defectClasses, []);
  assert.equal(status, 0);
});

test("should report the skill and its code when the README leaves a new skill out", (context) => {
  // given
  const repository = createRepository(context)
    .writeFile("plugins/laminar/skills/pallet-check/SKILL.md", "# The pallet check\n")
    .writeFile("plugins/laminar/skills/pallet-check/scripts/checkPallet.mjs", "");

  // when
  const { defectClasses, status } = compareTexts(repository);

  // then
  assert.deepEqual(defectClasses, ["skill-not-in-readme", "code-not-in-licence"]);
  assert.equal(status, 1);
});

test("should report each wrong reference when the README names what does not exist", (context) => {
  // given
  const wrongLines = ["Ask for `laminar:crate-check`.", "Read `docs/crates.md`.", "Read [the prices](#prices)."];
  const repository = createRepository(context, [...README_LINES, ...wrongLines, ""]);

  // when
  const { defectClasses } = compareTexts(repository);

  // then
  assert.deepEqual(defectClasses, ["unknown-plugin-name", "path-not-found", "broken-link"]);
});

test("should accept the name of a workflow when the README names it with the prefix", (context) => {
  // given
  const repository = createRepository(context, [...README_LINES, "The session starts `laminar:laminar-weigh`.", ""]);

  // when
  const { defectClasses } = compareTexts(repository);

  // then
  assert.deepEqual(defectClasses, []);
});

test("should report missing release notes when the next version has no section", (context) => {
  // given
  const repository = createRepository(context);

  // when
  const { defectClasses } = compareTexts(repository, ["--next-version", "0.81.0"]);

  // then
  assert.deepEqual(defectClasses, ["release-notes-missing"]);
});

test("should report the Node.js version when the README asks for an older one", (context) => {
  // given
  const readmeLines = README_LINES.map((line) => line.replace("Node.js 22", "Node.js 18"));
  const repository = createRepository(context, readmeLines);

  // when
  const { defectClasses } = compareTexts(repository);

  // then
  assert.deepEqual(defectClasses, ["node-version-differs"]);
});

test("should report the manifest and the citation when they differ from the plugin manifest", (context) => {
  // given
  const repository = createRepository(context)
    .writeFile("plugins/laminar/plugin.json", JSON.stringify({ ...MANIFEST, description: "Checks a crate." }))
    .writeFile("CITATION.cff", "title: \"Parcel Skills\"\nrepository-code: \"https://example.com/crates\"\nlicense:\n  - MIT\n  - CC-BY-4.0\n");

  // when
  const { defectClasses } = compareTexts(repository);

  // then
  assert.deepEqual(defectClasses, ["manifest-description-differs", "citation-differs"]);
});
