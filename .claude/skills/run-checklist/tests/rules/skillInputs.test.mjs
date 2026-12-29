import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const SKILL_PATH = "plugins/laminar/skills/parcel-check/SKILL.md";
const SOURCE_FILE_PATH = "plugins/laminar/skills/parcel-check/label-source.md";
const DESCRIPTION = "Checks a parcel or a pallet before it leaves the warehouse.";
const PARCEL_ROW = { input: "--parcel", descriptionHolds: ["parcel"] };
const PALLET_ROW = { input: "--pallet", descriptionHolds: ["pallet"] };

function skillFile(body) {
  return `---\nname: parcel-check\ndescription: ${DESCRIPTION}\n---\n${body}\n`;
}

function repositoryWithRows(context, rowsBySkill) {
  const repository = new FixtureRepository()
    .writeConfig((config) => ({ ...config, skillInputs: { rowsBySkill, settingOptions: ["--run"] } }))
    .writeFile(SKILL_PATH, skillFile("```bash\nnode checkParcel.mjs --run \"<run>\" --parcel \"<file>\"\n```\n\nA pallet takes `--pallet \"<file>\"`."));
  context.after(() => repository.remove());

  return repository;
}

test("should report nothing when the description holds the words of every input", (context) => {
  // given
  const repository = repositoryWithRows(context, { "parcel-check": [PARCEL_ROW, PALLET_ROW] });

  // when
  const result = repository.check("skill-inputs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report the input when the description lacks its words", (context) => {
  // given
  const palletRow = { ...PALLET_ROW, descriptionHolds: ["pallet", "stack of parcels"] };
  const repository = repositoryWithRows(context, { "parcel-check": [PARCEL_ROW, palletRow] });

  // when
  const result = repository.check("skill-inputs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-input-not-in-description`]);
  assert.equal(result.exitCode, 1);
});

test("should report the source file when it adds an option with no row", (context) => {
  // given
  const repository = repositoryWithRows(context, { "parcel-check": [PARCEL_ROW, PALLET_ROW] })
    .writeFile(SOURCE_FILE_PATH, "A label takes `--label \"<text>\"`.\n");

  // when
  const result = repository.check("skill-inputs");

  // then
  assert.deepEqual(result.places, [`${SOURCE_FILE_PATH} skill-input-with-no-row`]);
});

test("should report nothing when an option belongs to a command of another tool", (context) => {
  // given
  const repository = repositoryWithRows(context, { "parcel-check": [PARCEL_ROW, PALLET_ROW] })
    .writeFile(SOURCE_FILE_PATH, "Read the branch with `git rev-parse --abbrev-ref HEAD`.\n");

  // when
  const result = repository.check("skill-inputs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report a stale row when only the description names its input", (context) => {
  // given
  const staleRow = { input: "leaves the warehouse", descriptionHolds: ["warehouse"] };
  const repository = repositoryWithRows(context, { "parcel-check": [PARCEL_ROW, PALLET_ROW, staleRow] });

  // when
  const result = repository.check("skill-inputs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-input-row-stale`]);
});

test("should report nothing when a row says why the description leaves its input out", (context) => {
  // given
  const palletRow = { input: "--pallet", leftOut: "only another skill passes a pallet" };
  const repository = repositoryWithRows(context, { "parcel-check": [PARCEL_ROW, palletRow] });

  // when
  const result = repository.check("skill-inputs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report the skill when the settings hold no rows for it", (context) => {
  // given
  const repository = repositoryWithRows(context, {});

  // when
  const result = repository.check("skill-inputs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-with-no-input-row`]);
});
