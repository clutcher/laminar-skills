import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { computeFingerprintOfAnEarlierItem, readFingerprintsOfTheRun } from "./decided-run-fixture.mjs";
import { scripts } from "./judged-code-fixture.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { LinesFingerprintsOfTheRun } = await import(path.join(scripts, "review/render/verdicts/LinesFingerprint.mjs"));

const DESK_FILE = "greenhouse/src/main/java/com/example/greenhouse/GreenhouseDesk.java";

const OPEN_VENTS_TEXTS = [
  "public void openVents(Zone zone) {",
  "    if (zone.temperature() > zone.highestTemperature()) {",
  "        vents.open(zone);",
  "    }",
  "}",
];

const numberTheTexts = (texts, from) => texts.map((text, offset) => `${from + offset}: ${text}`);

const greenhouseMethod = ({ texts = OPEN_VENTS_TEXTS, from = 30, name = "openVents", ownLines } = {}) => ({
  id: "A1", scale: "method", name, shownName: `GreenhouseDesk#${name}`, file: DESK_FILE, from, to: from + texts.length - 1, texts, ...(ownLines === undefined ? {} : { ownLines }),
});

const readScaleOfADecision = scale => (scale === "system" ? "application" : scale);

const computeLinesFingerprint = code => readFingerprintsOfTheRun([code]).findLinesFingerprint([code.shownName ?? code.name], readScaleOfADecision(code.scale), code.file);

test("should give 1 lines fingerprint when the same lines stand at other line numbers", () => {
  // given
  const atTheDecision = greenhouseMethod({ from: 30 });
  const now = greenhouseMethod({ from: 52 });

  // when
  const fingerprints = [computeLinesFingerprint(atTheDecision), computeLinesFingerprint(now)];

  // then
  assert.match(fingerprints[0], /^[0-9a-f]{12}$/);
  assert.equal(fingerprints[1], fingerprints[0]);
});

test("should give 1 lines fingerprint when only the indentation changed", () => {
  // given
  const reindentedTexts = OPEN_VENTS_TEXTS.map(text => `\t${text.trim()}`);

  // when
  const fingerprints = [computeLinesFingerprint(greenhouseMethod()), computeLinesFingerprint(greenhouseMethod({ texts: reindentedTexts }))];

  // then
  assert.equal(fingerprints[1], fingerprints[0]);
});

test("should give 1 lines fingerprint when only the whitespace inside a line changed", () => {
  // given
  const respacedTexts = OPEN_VENTS_TEXTS.map(text => text.replace("if (zone", "if  (zone").replace(" > ", " \t> "));

  // when
  const fingerprints = [computeLinesFingerprint(greenhouseMethod()), computeLinesFingerprint(greenhouseMethod({ texts: respacedTexts }))];

  // then
  assert.equal(fingerprints[1], fingerprints[0]);
});

test("should give 1 lines fingerprint when only a blank line was added", () => {
  // given
  const textsWithABlankLine = [...OPEN_VENTS_TEXTS.slice(0, 3), "", ...OPEN_VENTS_TEXTS.slice(3)];

  // when
  const fingerprints = [computeLinesFingerprint(greenhouseMethod()), computeLinesFingerprint(greenhouseMethod({ texts: textsWithABlankLine }))];

  // then
  assert.equal(fingerprints[1], fingerprints[0]);
});

test("should give another lines fingerprint when a body line changed", () => {
  // given
  const changedTexts = OPEN_VENTS_TEXTS.map(text => text.replace("vents.open(zone);", "vents.openHalfway(zone);"));

  // when
  const fingerprints = [computeLinesFingerprint(greenhouseMethod()), computeLinesFingerprint(greenhouseMethod({ texts: changedTexts }))];

  // then
  assert.notEqual(fingerprints[1], fingerprints[0]);
});

test("should give 1 lines fingerprint when only the own name changed", () => {
  // given
  const renamedTexts = OPEN_VENTS_TEXTS.map(text => text.replace("openVents", "ventZone"));

  // when
  const fingerprints = [computeLinesFingerprint(greenhouseMethod()), computeLinesFingerprint(greenhouseMethod({ texts: renamedTexts, name: "ventZone" }))];

  // then
  assert.equal(fingerprints[1], fingerprints[0]);
});

test("should give another lines fingerprint when a name that only holds the own name changed", () => {
  // given
  const changedTexts = OPEN_VENTS_TEXTS.map(text => text.replace("vents.open(zone);", "openVentsLog.add(zone);"));
  const otherTexts = OPEN_VENTS_TEXTS.map(text => text.replace("vents.open(zone);", "ventZoneLog.add(zone);"));

  // when
  const fingerprints = [computeLinesFingerprint(greenhouseMethod({ texts: changedTexts })), computeLinesFingerprint(greenhouseMethod({ texts: otherTexts }))];

  // then
  assert.notEqual(fingerprints[1], fingerprints[0]);
});

test("should give no lines fingerprint when the own lines are reference lines", () => {
  // given
  const referenceLines = [{ file: DESK_FILE, line: 31, text: "if (zone.temperature() > zone.highestTemperature()) {" }, { file: DESK_FILE, line: 32, text: "vents.open(zone);" }];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseMethod({ ownLines: referenceLines }));

  // then
  assert.equal(linesFingerprint, "");
});

test("should give no lines fingerprint when the own lines are hunk lines that skip a line of the span", () => {
  // given
  const hunkLines = [{ file: DESK_FILE, line: 31, text: "if (zone.temperature() > zone.highestTemperature()) {" }, { file: DESK_FILE, line: 33, text: "}" }];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseMethod({ ownLines: hunkLines }));

  // then
  assert.equal(linesFingerprint, "");
});

const GREENHOUSE_FOLDER = "greenhouse/src/main/java/com/example/greenhouse";

const greenhouseFolder = (listedFiles, limits = {}) => ({ id: "A1", scale: "module", name: GREENHOUSE_FOLDER, file: GREENHOUSE_FOLDER, listedFiles, ...limits });

const GREENHOUSE_TREE = [`${DESK_FILE} · exposes public class GreenhouseDesk`, `${GREENHOUSE_FOLDER}/vents/`, `${GREENHOUSE_FOLDER}/vents/VentMotor.java`];

test("should give a folder the fingerprint of the names of its inner abstractions", () => {
  // given
  const sameInnerAbstractionsOtherOrder = [GREENHOUSE_TREE[1], `${DESK_FILE} · exposes public class GreenhouseDesk implements Desk`, `${GREENHOUSE_FOLDER}/vents/VentHinge.java`];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseFolder(GREENHOUSE_TREE));

  // then
  assert.match(linesFingerprint, /^[0-9a-f]{12}$/);
  assert.equal(computeLinesFingerprint(greenhouseFolder(sameInnerAbstractionsOtherOrder)), linesFingerprint);
});

test("should give a folder another fingerprint when an inner abstraction is added", () => {
  // given
  const withAnInnerAbstractionAdded = [...GREENHOUSE_TREE, `${GREENHOUSE_FOLDER}/FrostAlarm.java`];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseFolder(withAnInnerAbstractionAdded));

  // then
  assert.notEqual(linesFingerprint, computeLinesFingerprint(greenhouseFolder(GREENHOUSE_TREE)));
});

test("should read the names of the inner abstractions of the application from its file list", () => {
  // given
  const application = { id: "A1", scale: "system", name: ".", file: ".", listedFiles: ["README.md", "src", "src/main"] };

  // when
  const linesFingerprint = computeLinesFingerprint(application);

  // then
  assert.match(linesFingerprint, /^[0-9a-f]{12}$/);
});

test("should give no fingerprint for a folder whose listing stopped at its limit or holds only the files of the change", () => {
  // given
  const stopped = greenhouseFolder(GREENHOUSE_TREE, { limit: "Stopped: limit 3" });
  const fromTheChangeOnly = greenhouseFolder([DESK_FILE], { isListedFromThePatch: true });

  // when
  const fingerprints = [stopped, fromTheChangeOnly].map(computeLinesFingerprint);

  // then
  assert.deepEqual(fingerprints, ["", ""]);
});

test("should find no lines fingerprint when the abstraction stands in another file", () => {
  // given
  const fingerprints = readFingerprintsOfTheRun([greenhouseMethod()]);

  // when
  const linesFingerprint = fingerprints.findLinesFingerprint(["GreenhouseDesk#openVents"], "method", "greenhouse/src/main/java/com/example/greenhouse/SeedDesk.java");

  // then
  assert.equal(linesFingerprint, "");
});

test("should find the lines fingerprint of the folder at the top when the report or an earlier run names it by the empty path or by a point", () => {
  // given
  const till = { id: "A1", scale: "system", name: ".", file: ".", listedFiles: ["src/", "package.json"] };
  const tillOfAnEarlierRun = path => ({ displayName: ".", scale: "APPLICATION", path, slice: { sections: [{ section: "fileList", lines: till.listedFiles }] } });

  // when
  const linesFingerprints = [...["", "."].map(file => readFingerprintsOfTheRun([till]).findLinesFingerprint(["."], "application", file)), ...["", "."].map(path => computeFingerprintOfAnEarlierItem(tillOfAnEarlierRun(path)))];

  // then
  assert.match(linesFingerprints[0], /^[0-9a-f]{12}$/);
  assert.equal(new Set(linesFingerprints).size, 1);
});

test("should find 1 lines fingerprint for the fields that 1 judge read together, under the name that lists them", () => {
  // given
  const fields = ["hinge", "motor"].map((name, order) => ({ id: `A2.${order + 1}`, scale: "variable", name, enclosingId: "A1", file: DESK_FILE, from: 4 + order }));
  const desk = { id: "A1", scale: "class", name: "GreenhouseDesk", file: DESK_FILE, from: 3, to: 9 };
  const group = { ids: ["A2.1", "A2.2"], file: DESK_FILE, from: 4, texts: ["private final Hinge hinge;", "private final Motor motor;"] };

  // when
  const linesFingerprint = readFingerprintsOfTheRun([desk, ...fields], { groups: [group] }).findLinesFingerprint(["GreenhouseDesk#hinge, motor"], "variable", DESK_FILE);

  // then
  assert.match(linesFingerprint, /^[0-9a-f]{12}$/);
});

test("should read no lines from a run folder that holds an extract and no plan yet", () => {
  // given
  const runFolder = createTemporaryFolder("lines-fingerprint-no-plan-");
  fs.writeFileSync(path.join(runFolder, "run-facts.json"), JSON.stringify({ mode: "REPOSITORY", modeReason: "", target: "", counts: {}, excluded: [], notParsed: [], dependencies: { identity: "", files: [] }, publicChangeKinds: { kindBase: null, files: [], folders: [] } }));

  // when
  const fingerprints = LinesFingerprintsOfTheRun.readFrom(runFolder);

  // then
  assert.equal(fingerprints.findLinesFingerprint(["GreenhouseDesk#openVents"], "method", DESK_FILE), "");
});

const methodOfAnEarlierRun = ({ texts = OPEN_VENTS_TEXTS } = {}) => ({
  displayName: "GreenhouseDesk#openVents", name: "openVents", scale: "METHOD", path: DESK_FILE, lines: { from: 30, to: 30 + texts.length - 1 },
  slice: { need: "OWN", sections: [{ section: "ownLines", lines: numberTheTexts(texts, 30) }] },
});

const INNER_KEYS_OF_AN_EARLIER_RUN = ["children", "innerAbstractions"];

for (const innerKey of INNER_KEYS_OF_AN_EARLIER_RUN) {
  test(`should give the lines of an earlier run that holds its tree under ${innerKey} the lines fingerprint that the present files give them`, () => {
    // given
    const runFolder = createTemporaryFolder("lines-fingerprint-earlier-run-");
    fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), JSON.stringify({ abstractions: [{ name: "greenhouse", [innerKey]: [{ name: "GreenhouseDesk", [innerKey]: [methodOfAnEarlierRun()] }] }] }));

    // when
    const found = LinesFingerprintsOfTheRun.readFrom(runFolder).findLinesFingerprint(["GreenhouseDesk#openVents"], "method", DESK_FILE);

    // then
    assert.equal(found, computeLinesFingerprint(greenhouseMethod()));
  });
}

for (const innerKey of INNER_KEYS_OF_AN_EARLIER_RUN) {
  test(`should find the lines fingerprint of a method with no body in a folder of an earlier run that holds its tree under ${innerKey}`, () => {
    // given
    const method = methodOfAnEarlierRun({ texts: ["void openVents(Zone zone);"] });
    const runFolder = createTemporaryFolder("lines-fingerprint-earlier-run-");
    fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), JSON.stringify({ abstractions: [{ name: "greenhouse", [innerKey]: [] }], methodsWithNoBody: [{ ...method, [innerKey]: [] }] }));

    // when
    const found = LinesFingerprintsOfTheRun.readFrom(runFolder).findLinesFingerprint(["GreenhouseDesk#openVents"], "method", DESK_FILE);

    // then
    assert.equal(found, computeLinesFingerprint(greenhouseMethod({ texts: ["void openVents(Zone zone);"] })));
    assert.notEqual(found, "");
  });
}
