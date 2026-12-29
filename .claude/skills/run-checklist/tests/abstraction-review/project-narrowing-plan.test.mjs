import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { readGardenShopAbstractionsJson } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { readScopeNarrowings } = await import(path.join(ASK_SCRIPTS_FOLDER, "ProjectNarrowings.mjs"));
const { ProjectNarrowingStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "ProjectNarrowingStop.mjs"));
const { NotCheckedCause, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const SHIPPED_CHECKS = await readShippedChecks();

const CONVENTIONS_FILE = ".claude/rules/conventions/decisions.md";

const NARROWING_LINE = '- Narrows: PF/misleadingName leaves out "Design paradigm and boundaries", "Invariants and decisions", "AD-1 each service writes only its own tables"';

const NARROWED_IDS = [
  "document:/design-paradigm-and-boundaries",
  "document:/invariants-and-decisions",
  "document:/invariants-and-decisions/ad-1-each-service-writes-only-its-own-tables",
];

const createProjectWithAConventionsFile = text => {
  const projectRoot = createTemporaryFolder("narrowing-plan-");
  fs.mkdirSync(path.join(projectRoot, ".claude/rules/conventions"), { recursive: true });
  fs.writeFileSync(path.join(projectRoot, CONVENTIONS_FILE), text);
  return projectRoot;
};

const readNarrowingsOf = (text, sourcePath = "docs/architecture.md") => readScopeNarrowings(createProjectWithAConventionsFile(text), sourcePath, SHIPPED_CHECKS);

const matchTheGardenShop = narrowings => matchChecksToAbstractions(readGardenShopAbstractionsJson(), SHIPPED_CHECKS, narrowings);

const listPairedIdsOfTheCheck = (match, checkId) => match.pairs.filter(pair => pair.check.id === checkId).map(pair => pair.target.ids[0]);

const listNarrowedPairs = match => match.unsent.filter(pair => pair.notCheckedReason.cause === NotCheckedCause.NARROWED_BY_THE_PROJECT);

test("should send the 3 abstractions that a conventions line names to no PF/misleadingName pair and list them under the line", () => {
  // given
  const narrowings = readNarrowingsOf(`---\npaths:\n  - "docs/**/*.md"\n---\n\n${NARROWING_LINE}\n`);

  // when
  const match = matchTheGardenShop(narrowings);

  // then
  const sentIds = listPairedIdsOfTheCheck(match, "PF/misleadingName");
  assert.deepEqual(sentIds.filter(abstractionId => NARROWED_IDS.includes(abstractionId)), []);
  const narrowedPairs = listNarrowedPairs(match);
  assert.deepEqual(narrowedPairs.map(pair => pair.target.ids[0]), NARROWED_IDS);
  assert.deepEqual([...new Set(narrowedPairs.map(pair => pair.notCheckedReason.narrowedAt.text))], [NARROWING_LINE]);
  assert.deepEqual([...new Set(narrowedPairs.map(pair => pair.notCheckedReason.narrowedAt.place.source))], [CONVENTIONS_FILE]);
});

test("should keep the other PF/misleadingName pairs and the pairs of the other checks when abstractions are left out", () => {
  // given
  const withNarrowing = matchTheGardenShop(readNarrowingsOf(`${NARROWING_LINE}\n`));
  const withNone = matchTheGardenShop([]);

  // when
  const sentIds = withNarrowing.pairs.map(pair => pair.target.ids[0]);

  // then
  assert.equal(sentIds.includes("design:/delivery-service"), true);
  assert.deepEqual(listPairedIdsOfTheCheck(withNarrowing, "UP/detailsAmongParts"), listPairedIdsOfTheCheck(withNone, "UP/detailsAmongParts"));
  assert.deepEqual(listNarrowedPairs(withNone), []);
});

test("should read no line of a conventions file whose paths name another document", () => {
  // given
  const text = `---\npaths:\n  - "docs/decisions/**/*.md"\n---\n\n${NARROWING_LINE}\n`;

  // when
  const narrowings = readNarrowingsOf(text, "docs/architecture.md");

  // then
  assert.deepEqual(narrowings, []);
  assert.deepEqual(listNarrowedPairs(matchTheGardenShop(narrowings)), []);
});

test("should read the line of a conventions file with no paths for the text of a request", () => {
  // given
  const text = `# Conventions\n\n${NARROWING_LINE}\n`;

  // when
  const narrowings = readNarrowingsOf(text, "request.md");

  // then
  assert.equal(narrowings.length, 1);
  assert.equal(narrowings[0].abstractionNames.length, 3);
});

test("should refuse a line that names an id of a check that no check file declares before any match", () => {
  // given
  const text = '- Narrows: ZZ9 leaves out "Context"\n';

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, error => error instanceof ProjectNarrowingStop && error.message.includes('"ZZ9"'));
});

test("should refuse a line that names neither abstraction names nor a prefix", () => {
  // given
  const text = "- Narrows: PF/misleadingName leaves out section\n";

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, error => error instanceof ProjectNarrowingStop && error.message.startsWith(`${CONVENTIONS_FILE}:1 `));
});
