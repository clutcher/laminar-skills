import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { readShippedChecks } from "./planFixture.mjs";
import { RESULTS_FOLDER } from "./resultsFixture.mjs";

const RENDER_SCRIPTS_FOLDER = path.join(RESULTS_FOLDER, "../report");

const { createReportEntries, groupEntriesByFailure } = await import(path.join(RENDER_SCRIPTS_FOLDER, "ReportEntries.mjs"));
const { cutToTheStatedSentences } = await import(path.join(RENDER_SCRIPTS_FOLDER, "Evidence.mjs"));
const { AbstractionPaths } = await import(path.join(RENDER_SCRIPTS_FOLDER, "AbstractionPaths.mjs"));

const SOURCE = "document.md";

const FAILURE_BY_CHECK_ID_MAP = new Map([["IM/decisionInSeveralPlaces", "Incomplete Mental Model"], ["IM/changeInSeveralPlaces", "Incomplete Mental Model"], ["PF/misleadingName", "Prediction Failure"], ["UP/detailsAmongParts", "Unnamed Part Failure"], ["FF/failureToldAsSuccess", "Fail Fast"], ["LD/ruleInTheWrongPart", "Leaked Details"], ["LI/oneRequestForEachItem", "Looped I/O"], ["CF1", "Compression Failure"]]);

const SHIPPED_CHECK_BY_ID_MAP = new Map((await readShippedChecks()).map(check => [check.id, check]));

const createFindingAtTheLines = (checkId, abstractionId, lines, { rank, texts = [] } = {}) => ({
  checkId,
  check: SHIPPED_CHECK_BY_ID_MAP.get(checkId),
  abstractionId,
  failure: FAILURE_BY_CHECK_ID_MAP.get(checkId),
  rank,
  evidence: lines.map(line => ({ source: SOURCE, fromLine: line, toLine: line, linesText: `line ${line}`, texts })),
});

const listCheckIdsOfEachEntry = entries => entries.map(entry => entry.findings.map(finding => finding.checkId).join("+"));

test("should group the findings by what the writer looks at first and keep the order of the source inside a group", () => {
  // given
  const findings = [
    createFindingAtTheLines("CF1", "ledger", [1]),
    createFindingAtTheLines("UP/detailsAmongParts", "harbor", [2]),
    createFindingAtTheLines("PF/misleadingName", "pier", [9]),
    createFindingAtTheLines("PF/misleadingName", "dock", [4]),
    createFindingAtTheLines("IM/changeInSeveralPlaces", "berth", [12, 20]),
  ];

  // when
  const groups = groupEntriesByFailure(createReportEntries(findings, [SOURCE]));

  // then
  assert.deepEqual(groups.map(({ title, entries }) => [title, ...entries.map(entry => entry.findings[0].abstractionId)]), [
    ["What is decided or changed in more than 1 place", "berth"],
    ["Names that mislead", "dock", "pier"],
    ["Details that stand outside their part", "harbor"],
    ["Other findings", "ledger"],
  ]);
});

test("should make 1 entry of 2 checks when all the lines of 1 stand among the lines of the other", () => {
  // given
  const findings = [createFindingAtTheLines("IM/decisionInSeveralPlaces", "fee-rule", [5, 8, 11]), createFindingAtTheLines("IM/changeInSeveralPlaces", "berth-fee", [8, 11])];

  // when
  const entries = createReportEntries(findings, [SOURCE]);

  // then
  assert.deepEqual(listCheckIdsOfEachEntry(entries), ["IM/decisionInSeveralPlaces+IM/changeInSeveralPlaces"]);
  assert.deepEqual(entries[0].evidence.map(place => place.fromLine), [5, 8, 8, 11, 11]);
});

test("should make 1 entry of 2 failures when they stand at 1 abstraction on the same line", () => {
  // given
  const findings = [createFindingAtTheLines("UP/detailsAmongParts", "berth", [8]), createFindingAtTheLines("PF/misleadingName", "berth", [8])];

  // when
  const entries = createReportEntries(findings, [SOURCE]);

  // then
  assert.deepEqual(listCheckIdsOfEachEntry(entries), ["PF/misleadingName+UP/detailsAmongParts"]);
});

test("should keep 2 entries when the results show different problems", () => {
  // given
  const pairs = [
    [createFindingAtTheLines("IM/changeInSeveralPlaces", "berth", [8, 11]), createFindingAtTheLines("IM/changeInSeveralPlaces", "crane", [8, 11])],
    [createFindingAtTheLines("IM/changeInSeveralPlaces", "berth", [8, 11]), createFindingAtTheLines("UP/detailsAmongParts", "harbor", [8, 11])],
    [createFindingAtTheLines("IM/decisionInSeveralPlaces", "fee-rule", [8, 11]), createFindingAtTheLines("IM/changeInSeveralPlaces", "berth", [11, 14])],
    [createFindingAtTheLines("IM/decisionInSeveralPlaces", "fee-rule", [8, 11]), createFindingAtTheLines("IM/changeInSeveralPlaces", "berth", [8])],
  ];

  // when
  const entryCounts = pairs.map(findings => createReportEntries(findings, [SOURCE]).length);

  // then
  assert.deepEqual(entryCounts, [2, 2, 2, 2]);
});

test("should put a contradiction before a decision of 2 places and both before data of 2 places", () => {
  // given
  const findings = [
    createFindingAtTheLines("IM/changeInSeveralPlaces", "berth", [1, 2]),
    createFindingAtTheLines("IM/decisionInSeveralPlaces", "fee-rule", [3, 4], { rank: 1 }),
    createFindingAtTheLines("IM/decisionInSeveralPlaces", "tide-rule", [5, 6], { rank: 0 }),
  ];

  // when
  const [{ entries }] = groupEntriesByFailure(createReportEntries(findings, [SOURCE]));

  // then
  assert.deepEqual(entries.map(entry => entry.findings[0].abstractionId), ["tide-rule", "fee-rule", "berth"]);
});

const PARAGRAPH = "The harbor opens at 6. Each `berth` holds 1 boat. The crane rests at night. The fee is 9 euros.";

test("should cut a paragraph to the sentences that the finding rests on", () => {
  // given
  const textsAndQuotes = [
    [["Each berth holds 1 boat."], "Each `berth` holds 1 boat."],
    [["crane"], "The crane rests at night."],
    [["The harbor opens at 6.", "The fee is 9 euros."], "The harbor opens at 6. … The fee is 9 euros."],
    [["Each berth holds 1 boat. The crane rests at night."], "Each `berth` holds 1 boat. The crane rests at night."],
  ];

  // when
  const quotes = textsAndQuotes.map(([sourceTexts]) => cutToTheStatedSentences({ linesText: PARAGRAPH, sourceTexts }));

  // then
  assert.deepEqual(quotes, textsAndQuotes.map(([, quote]) => quote));
});

test("should keep the whole line when no text says where the finding rests or a text is not found", () => {
  // given
  const textLists = [[], ["the lighthouse"]];

  // when
  const quotes = textLists.map(sourceTexts => cutToTheStatedSentences({ linesText: PARAGRAPH, sourceTexts, fromLine: 3, toLine: 3 }));

  // then
  assert.deepEqual(quotes, [PARAGRAPH, PARAGRAPH]);
});

test("should cut a table row to the cells that the finding rests on", () => {
  // given
  const row = "| Berth 4 | The fee is 9 euros. It is due at noon. | the harbor office | dry |";
  const textsAndQuotes = [
    [["It is due at noon."], "It is due at noon."],
    [["The fee is 9 euros. It is due at noon."], "The fee is 9 euros. It is due at noon."],
    [["the harbor office", "dry"], "the harbor office … dry"],
  ];

  // when
  const quotes = textsAndQuotes.map(([sourceTexts]) => cutToTheStatedSentences({ linesText: row, sourceTexts }));

  // then
  assert.deepEqual(quotes, textsAndQuotes.map(([, quote]) => quote));
});

const createHeading = (id, name, enclosingAbstractionId) => ({ id, name, enclosingAbstractionId, naming: { namesTheSubject: true } });

test("should give the path around an abstraction only when its heading does not say where it stands", () => {
  // given
  const abstractions = [
    createHeading("plan", "Harbor plan"),
    createHeading("fees", "Fees", "plan"),
    createHeading("night", "Night", "fees"),
    createHeading("other-night", "Night", "plan"),
    { id: "berth", name: "berth", enclosingAbstractionId: "fees" },
  ];
  const abstractionPaths = new AbstractionPaths({ abstractions });

  // when
  const pathsAround = abstractions.map(({ id }) => abstractionPaths.createPathAround(id));

  // then
  assert.deepEqual(pathsAround, ["", "", "Fees", "", "Fees"]);
});

test("should give each failure that is no matter of reading its own group after the 3 of reading", () => {
  // given
  const findings = ["LI/oneRequestForEachItem", "LD/ruleInTheWrongPart", "FF/failureToldAsSuccess", "UP/detailsAmongParts"].map((checkId, index) => createFindingAtTheLines(checkId, `crane-${index}`, [index + 1]));

  // when
  const groups = groupEntriesByFailure(createReportEntries(findings, [SOURCE]));

  // then
  assert.deepEqual(groups.map(({ title }) => title), ["Details that stand outside their part", "Failures told as success", "Rules decided in the wrong part", "1 request for each item"]);
});

test("should take the group of a finding from the report key of its check when the failure is none of the plugin", () => {
  // given
  const report = { position: 1, title: "Slow doors", explanation: "A reader waits here." };
  const finding = { ...createFindingAtTheLines("CF1", "ledger", [1]), check: { id: "CF1", report } };

  // when
  const groups = groupEntriesByFailure(createReportEntries([createFindingAtTheLines("PF/misleadingName", "pier", [2]), finding], [SOURCE]));

  // then
  assert.deepEqual(groups.map(({ title, explanation }) => [title, explanation])[0], ["Slow doors", "A reader waits here."]);
});

test("should name no failure and no check in the shared scripts of the results and the report", () => {
  // given
  const folders = [RESULTS_FOLDER, RENDER_SCRIPTS_FOLDER];
  const failureWords = [...FAILURE_BY_CHECK_ID_MAP].flatMap(([checkId, failure]) => [failure, checkId.split("/").at(-1)]);

  // when
  const scripts = folders.flatMap(folder => fs.readdirSync(folder, { recursive: true }).filter(file => file.endsWith(".mjs")).map(file => path.join(folder, file)));
  const textByFileMap = new Map(scripts.map(script => [script, fs.readFileSync(script, "utf8")]));
  const filesThatNameOne = [...textByFileMap].filter(([, text]) => failureWords.some(word => text.includes(word))).map(([file]) => file);

  // then
  assert.deepEqual(filesThatNameOne, []);
});

const createWrongPartFinding = (line, texts) => createFindingAtTheLines("LD/ruleInTheWrongPart", "fee-rule", [line], { texts });

const createDecisionFinding = () => createFindingAtTheLines("IM/decisionInSeveralPlaces", "fee-rule", [5, 8], { texts: ["the fee is 9 euros"] });

test("should keep 2 entries when the finding that joins another quotes another rule of the same line", () => {
  // when
  const entries = createReportEntries([createWrongPartFinding(8, ["the crane rests at night"]), createDecisionFinding()], [SOURCE]);

  // then
  assert.deepEqual(listCheckIdsOfEachEntry(entries), ["IM/decisionInSeveralPlaces", "LD/ruleInTheWrongPart"]);
});

test("should keep the whole line when the first of 2 cited sentences starts with a label", () => {
  // given
  const linesText = "**Rule:** The fee is 9 euros. It is due at noon.";

  // when
  const quote = cutToTheStatedSentences({ linesText, sourceTexts: ["Fee: The fee is 9 euros. It is due at noon."] });

  // then
  assert.equal(quote, linesText);
});

for (const [outcome, line, expectedEntries] of [
  ["put a finding into the entry of the check that it joins when they share a line", 8, ["IM/decisionInSeveralPlaces+LD/ruleInTheWrongPart"]],
  ["keep 2 entries when the check that a finding joins stands on other lines", 20, ["IM/decisionInSeveralPlaces", "LD/ruleInTheWrongPart"]],
]) {
  test(`should ${outcome}`, () => {
    // when
    const entries = createReportEntries([createWrongPartFinding(line, ["the fee is 9 euros"]), createDecisionFinding()], [SOURCE]);

    // then
    assert.deepEqual(listCheckIdsOfEachEntry(entries), expectedEntries);
  });
}

test("should quote only the first words of the lines when no text says where the finding rests in a part of several lines", () => {
  // when
  const quote = cutToTheStatedSentences({ linesText: PARAGRAPH, sourceTexts: [], fromLine: 3, toLine: 90 });

  // then
  assert.equal(quote, "The harbor opens at 6. Each …");
});
