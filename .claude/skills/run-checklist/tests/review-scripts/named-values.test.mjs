import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { VALUE_CASES } from "./fixtures/value-cases.mjs";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = valueCase => {
  const repository = createTemporaryFolder("laminar-named-values-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, valueCase.base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, valueCase.change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const placeOf = place => `${place.path}:${place.line}`;

const runs = VALUE_CASES.map(valueCase => {
  const repository = repositoryOf(valueCase);
  const tree = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])).run();
  const reviewAbstraction = tree.listEveryAbstraction().find(abstraction => abstraction.name === valueCase.testMethod);
  return { valueCase, repository, listed: reviewAbstraction && reviewAbstraction.namedDeclarations ? reviewAbstraction.namedDeclarations.declarations : [] };
});

const FAR_AWAY_MEMBER = {
  base: {
    "riders/src/mood.rs": [
      "pub enum RiderMood {",
      "    Idle,",
      "    Riding,",
      "}",
    ],
    "docks/src/dock.rs": [
      "pub fn is_free(slots: u8) -> bool {",
      "    slots > 0",
      "}",
    ],
    "docks/tests/dock.rs": [
      "use docks::dock::is_free;",
    ],
  },
  change: {
    "docks/tests/dock.rs": [
      "use docks::dock::is_free;",
      "",
      "#[test]",
      "fn a_dock_with_one_slot_is_free() {",
      "    let state = Idle;",
      "    assert!(is_free(1));",
      "}",
    ],
  },
};

const farAwayRepository = repositoryOf(FAR_AWAY_MEMBER);

test.after(() => {
  for (const run of runs) fs.rmSync(run.repository, { recursive: true, force: true });
  fs.rmSync(farAwayRepository, { recursive: true, force: true });
});

test("should list no enum member of another folder that a test names bare, with no type before it and no import of it", () => {
  // given
  const tree = new WalkedExtract(ChangeReader.createFromRevisions(farAwayRepository, "main...change", [], [])).run();

  // when
  const reviewAbstraction = tree.listEveryAbstraction().find(abstraction => abstraction.name === "a_dock_with_one_slot_is_free");
  const listedNames = reviewAbstraction.namedDeclarations.declarations.map(declaration => declaration.name);

  // then
  assert.deepEqual(listedNames, ["is_free"]);
});

for (const { valueCase, listed } of runs) {
  test(`should list every enum member and constant a ${valueCase.language} test names by the declaration that holds it, whatever its casing`, () => {
    // given
    const expected = valueCase.values.map(value => `${value.name} · ${value.findDeclaredAt}`);

    // when
    const values = listed.filter(namedDeclaration => namedDeclaration.kind === "VALUE").map(namedDeclaration => `${namedDeclaration.name} · ${placeOf(namedDeclaration)}`);

    // then
    assert.deepEqual(values, expected);
  });

  test(`should find the ${valueCase.language} production line that branches on a value the test names`, () => {
    // given
    const expected = valueCase.values.map(value => ({ name: value.name, readAt: value.readAt }));

    // when
    const found = valueCase.values.map(value => ({
      name: value.name,
      readAt: ((listed.find(namedDeclaration => namedDeclaration.name === value.name) || {}).readAt || []).map(placeOf),
    }));

    // then
    assert.deepEqual(found, expected);
  });
}

test("should list no type name that a test body names, even where the name is written in PascalCase", () => {
  // given
  const typeNames = ["DockFault", "RepairFees", "DockColour", "XCTAssertEqual", "Assert"];

  // when
  const listedTypes = runs.flatMap(run => run.listed).filter(namedDeclaration => typeNames.includes(namedDeclaration.name));

  // then
  assert.deepEqual(listedTypes, []);
});
