import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { findKnownDifference } from "../scripts/proof/KnownDifferences.mjs";
import { NamedFileTexts, RUN_FOLDER_WORD } from "../scripts/proof/NamedFileTexts.mjs";
import { ROWS_OF_THE_PARITY } from "../scripts/proof/parity/ParityTable.mjs";
import { ProofStop, readProofFolders } from "../scripts/proof/ProofFolders.mjs";
import { ProofReport } from "../scripts/proof/ProofReport.mjs";
import { ROWS } from "../scripts/proof/ProofRows.mjs";

const TESTS_BY_FAILURE = fileURLToPath(new URL("../../run-checklist/tests/abstraction-review/", import.meta.url));

function writeRun(files) {
  const runFolder = createTemporaryFolder("run-of-the-proof-");
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(runFolder, file)), { recursive: true });
    fs.writeFileSync(path.join(runFolder, file), text);
  }
  return runFolder;
}

const NO_OWN_LINE_OF_CASE_353 = "/proof/runs/suite/case-353: E6 no own line stands in the abstraction: openConstructs A13";

for (const { words, isKnown, difference } of [
  { words: "know the wrong lines of case-353", isKnown: true, difference: {} },
  { words: "not know the same untruth in a run that is not named", isKnown: false, difference: { run: { name: "suite/case-354" } } },
  { words: "not know another untruth in case-353", isKnown: false, difference: { actual: ["/proof/runs/suite/case-353: E12 the test names none of the declarations: slice A13"] } },
  { words: "not know the same untruth about another abstraction of case-353", isKnown: false, difference: { actual: [NO_OWN_LINE_OF_CASE_353.replace("A13", "A14")] } },
  { words: "not know a second untruth beside the known one", isKnown: false, difference: { actual: [NO_OWN_LINE_OF_CASE_353, "/proof/runs/suite/case-353: E6 no own line stands in the abstraction: slice A2"] } },
  { words: "not know the untruth outside a patch", isKnown: false, difference: { mode: "REPOSITORY" } },
  { words: "not know an untruth of the abstractions", isKnown: false, difference: { what: "abstractions.json" } },
]) {
  test(`should ${words} as the fault of the extraction of a patch`, () => {
    // when
    const known = findKnownDifference("truths", { run: { name: "suite/case-353" }, what: "enrichments.json", mode: "PATCH", expected: [], actual: [NO_OWN_LINE_OF_CASE_353], ...difference });

    // then
    assert.equal(known !== undefined, isKnown);
  });
}

const writeSarif = ({ version = "0.80.2", formatVersion = "2.1.0", level = "warning" }) => JSON.stringify({ version: formatVersion, runs: [{ tool: { driver: { name: "laminar-review", version } }, results: [{ level }] }] }, null, 2);

for (const { words, isKnown, actual, what = "review.sarif" } of [
  { words: "know another version of the plugin", isKnown: true, actual: { version: "0.80.3" } },
  { words: "not know another finding beside another version of the plugin", isKnown: false, actual: { version: "0.80.3", level: "note" } },
  { words: "not know another version of the format of the report", isKnown: false, actual: { formatVersion: "2.2.0" } },
  { words: "not know another version in another report file", isKnown: false, actual: { version: "0.80.3" }, what: "review.md" },
]) {
  test(`should ${words} as a difference of the review`, () => {
    // when
    const known = findKnownDifference("reports", { run: { name: "suite/case-001" }, what, expected: writeSarif({}), actual: writeSarif(actual) });

    // then
    assert.equal(known !== undefined, isKnown);
  });
}

test("should read 2 messages as equal when they name files of another path with the same text", () => {
  // given
  const storedRun = writeRun({ "code-under-review/U1.md": "class Cart {}" });
  const presentRun = writeRun({ "given-files/a1b2.md": "class Cart {}" });

  // when
  const stored = new NamedFileTexts([storedRun], [RUN_FOLDER_WORD]).expand(`${RUN_FOLDER_WORD}/code-under-review/U1.md`);
  const present = new NamedFileTexts([presentRun], []).expand(`${presentRun}/given-files/a1b2.md`);

  // then
  assert.equal(present, stored);
});

test("should read 2 questions on a patch as equal when each names the folder of the judge files of its version", () => {
  // given
  const storedRun = writeRun({ "questions/1.md": `Root: ${RUN_FOLDER_WORD}/code-under-review` });
  const presentRun = writeRun({});
  fs.mkdirSync(path.join(presentRun, "given-files"));
  fs.writeFileSync(path.join(presentRun, "given-files/a1b2.md"), `Root: ${presentRun}/given-files`);

  // when
  const stored = new NamedFileTexts([storedRun], [RUN_FOLDER_WORD]).expand(`${RUN_FOLDER_WORD}/questions/1.md`);
  const present = new NamedFileTexts([presentRun], []).expand(`${presentRun}/given-files/a1b2.md`);

  // then
  assert.equal(present, stored);
});

test("should read 2 messages as different when 1 letter of a named file differs", () => {
  // given
  const storedRun = writeRun({ "code-under-review/U1.md": "class Cart {}" });
  const presentRun = writeRun({ "given-files/a1b2.md": "class Card {}" });

  // when
  const stored = new NamedFileTexts([storedRun], [RUN_FOLDER_WORD]).expand(`${RUN_FOLDER_WORD}/code-under-review/U1.md`);
  const present = new NamedFileTexts([presentRun], []).expand(`${presentRun}/given-files/a1b2.md`);

  // then
  assert.notEqual(present, stored);
});

const RUN_THAT_ASKS_THE_FINDER = Object.freeze({ kind: "suite", name: "suite/case-031" });

const OTHER_RUN = Object.freeze({ kind: "suite", name: "suite/case-001" });

const LINE_OF_THE_FINDER = "Answer: no answer finder call answered, so this stays as it was";

for (const { words, rowName, run = OTHER_RUN, difference, isKnown } of [
  { words: "a call of the answer finder in a run that the plan names", rowName: "second-look", run: RUN_THAT_ASKS_THE_FINDER, difference: { role: "answer-finder", actual: "a message" }, isKnown: true },
  { words: "a call of the answer finder in another run", rowName: "second-look", difference: { role: "answer-finder", actual: "a message" }, isKnown: false },
  { words: "a call of a refuter that no stored run made", rowName: "second-look", difference: { role: "refuter", actual: "a message" }, isKnown: false },
  { words: "the line of a finder that never answered", rowName: "reports", difference: { what: "review-evidence.md", expected: "Cause: in the change", actual: `Cause: in the change\n${LINE_OF_THE_FINDER}` }, isKnown: true },
  { words: "another line in the evidence", rowName: "reports", difference: { what: "review-evidence.md", expected: "Cause: in the change", actual: "Cause: in existing code" }, isKnown: false },
  { words: "a file name with its extension", rowName: "by-failure", difference: { expected: "Cart / total", actual: "Cart.java / total" }, isKnown: true },
  { words: "another file name", rowName: "by-failure", difference: { expected: "Cart / total", actual: "Card.java / total" }, isKnown: false },
]) {
  test(`should ${isKnown ? "know" : "not know"} ${words} as a difference of the plan`, () => {
    // when
    const known = findKnownDifference(rowName, { run, ...difference });

    // then
    assert.equal(known !== undefined, isKnown);
  });
}

const ROW = Object.freeze({ name: "messages", title: "each message" });

for (const { words, results, isGreen } of [
  { words: "green when every message is equal", results: [{ rowName: "messages", compared: 2, differences: [] }], isGreen: true },
  { words: "green when the plan names the only difference", results: [{ rowName: "messages", compared: 2, differences: [{ run: "a", what: "judge", detail: "a line", knownAs: "a name of the plan" }] }], isGreen: true },
  { words: "red when a difference has no name", results: [{ rowName: "messages", compared: 2, differences: [{ run: "a", what: "judge", detail: "a line" }] }], isGreen: false },
  { words: "red when nothing was compared", results: [], isGreen: false },
]) {
  test(`should call a row ${words}`, () => {
    // given
    const report = new ProofReport([ROW]);

    // when
    report.add({ results });

    // then
    assert.equal(report.isGreen(), isGreen);
  });
}

test("should stop and name each missing folder when a row needs it", () => {
  // given
  const foldersFile = path.join(writeRun({ "folders.json": JSON.stringify({ suite: "/a/folder/that/is/gone" }) }), "folders.json");

  // when
  const read = () => readProofFolders(foldersFile, ["suite", "transcripts"]);

  // then
  assert.throws(read, error => error instanceof ProofStop && error.message.includes("suite: /a/folder/that/is/gone") && error.message.includes("transcripts: not given"));
});

test("should plant a fault in each row", () => {
  assert.deepEqual(ROWS.filter(({ plantAFault }) => typeof plantAFault !== "function").map(({ name }) => name), []);
});

test("should name a test that stands for each ability of the former skill", () => {
  // when
  const missing = ROWS_OF_THE_PARITY.flatMap(({ ability, cases }) => (cases.length === 0 ? [ability] : cases.filter(({ file }) => !fs.existsSync(path.join(TESTS_BY_FAILURE, `${file}.test.mjs`))).map(({ file }) => `${ability}: ${file}`)));

  // then
  assert.deepEqual(missing, []);
});
