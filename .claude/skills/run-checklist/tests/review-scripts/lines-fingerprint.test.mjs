import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { computeLinesFingerprint, LinesFingerprintsOfTheRun } = await import(path.join(scripts, "review/render/verdicts/LinesFingerprint.mjs"));

const DESK_FILE = "greenhouse/src/main/java/com/example/greenhouse/GreenhouseDesk.java";

const OPEN_VENTS_TEXTS = [
  "public void openVents(Zone zone) {",
  "    if (zone.temperature() > zone.highestTemperature()) {",
  "        vents.open(zone);",
  "    }",
  "}",
];

const numberTheTexts = (texts, from) => texts.map((text, offset) => `${from + offset}: ${text}`);

const greenhouseMethod = ({ texts = OPEN_VENTS_TEXTS, from = 30, name = "openVents", displayName = `GreenhouseDesk#${name}`, ownLines = numberTheTexts(texts, from) } = {}) => ({
  displayName,
  name,
  scale: "METHOD",
  path: DESK_FILE,
  lines: { from, to: from + texts.length - 1 },
  slice: { need: "OWN", sections: [{ section: "ownLines", lines: ownLines }] },
});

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
  const referenceLines = [`${DESK_FILE}:31: if (zone.temperature() > zone.highestTemperature()) {`, `${DESK_FILE}:32: vents.open(zone);`];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseMethod({ ownLines: referenceLines }));

  // then
  assert.equal(linesFingerprint, "");
});

test("should give no lines fingerprint when the own lines are hunk lines that skip a line of the span", () => {
  // given
  const hunkLines = ["31: if (zone.temperature() > zone.highestTemperature()) {", "33: }"];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseMethod({ ownLines: hunkLines }));

  // then
  assert.equal(linesFingerprint, "");
});

const GREENHOUSE_FOLDER = "greenhouse/src/main/java/com/example/greenhouse";

const greenhouseFolder = (section, lines) => ({ displayName: GREENHOUSE_FOLDER, name: GREENHOUSE_FOLDER, scale: "MODULE", path: GREENHOUSE_FOLDER, lines: null, slice: { need: "THE_MODULE_TREE", sections: [{ section, lines }] } });

const GREENHOUSE_TREE = [`${DESK_FILE} · exposes public class GreenhouseDesk`, `${GREENHOUSE_FOLDER}/vents/`, `${GREENHOUSE_FOLDER}/vents/VentMotor.java`];

test("should give a folder the fingerprint of the names of its children", () => {
  // given
  const sameChildrenOtherOrder = [GREENHOUSE_TREE[1], `${DESK_FILE} · exposes public class GreenhouseDesk implements Desk`, `${GREENHOUSE_FOLDER}/vents/VentHinge.java`];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseFolder("moduleTree", GREENHOUSE_TREE));

  // then
  assert.match(linesFingerprint, /^[0-9a-f]{12}$/);
  assert.equal(computeLinesFingerprint(greenhouseFolder("moduleTree", sameChildrenOtherOrder)), linesFingerprint);
});

test("should give a folder another fingerprint when a child is added", () => {
  // given
  const withAChildAdded = [...GREENHOUSE_TREE, `${GREENHOUSE_FOLDER}/FrostAlarm.java`];

  // when
  const linesFingerprint = computeLinesFingerprint(greenhouseFolder("moduleTree", withAChildAdded));

  // then
  assert.notEqual(linesFingerprint, computeLinesFingerprint(greenhouseFolder("moduleTree", GREENHOUSE_TREE)));
});

test("should read the child names of the application from its file list", () => {
  // given
  const application = { displayName: ".", name: ".", scale: "APPLICATION", path: ".", lines: null, slice: { need: "THE_FILE_LISTS", sections: [{ section: "fileList", lines: ["README.md", "src", "src/main"] }] } };

  // when
  const linesFingerprint = computeLinesFingerprint(application);

  // then
  assert.match(linesFingerprint, /^[0-9a-f]{12}$/);
});

test("should give no fingerprint for a folder whose listing stopped at its limit or holds only the files of the change", () => {
  // given
  const stopped = greenhouseFolder("moduleTree", [...GREENHOUSE_TREE, "Stopped: limit 3"]);
  const fromTheChangeOnly = greenhouseFolder("fileList", ["file list: from the change only", DESK_FILE]);

  // when
  const fingerprints = [stopped, fromTheChangeOnly].map(computeLinesFingerprint);

  // then
  assert.deepEqual(fingerprints, ["", ""]);
});

test("should find the lines fingerprint of an abstraction of the tree when the code under review does not hold it", () => {
  // given
  const reviewed = { abstractions: [{ ...greenhouseMethod({ displayName: "GreenhouseDesk", name: "GreenhouseDesk" }), scale: "CLASS", children: [greenhouseMethod()] }] };
  const fingerprints = new LinesFingerprintsOfTheRun({ codeUnderReview: [] }, reviewed);

  // when
  const linesFingerprint = fingerprints.findLinesFingerprint(["GreenhouseDesk#openVents"], "method", DESK_FILE);

  // then
  assert.equal(linesFingerprint, computeLinesFingerprint(greenhouseMethod()));
});

test("should find no lines fingerprint when the abstraction stands in another file", () => {
  // given
  const fingerprints = new LinesFingerprintsOfTheRun({ codeUnderReview: [greenhouseMethod()] }, null);

  // when
  const linesFingerprint = fingerprints.findLinesFingerprint(["GreenhouseDesk#openVents"], "method", "greenhouse/src/main/java/com/example/greenhouse/SeedDesk.java");

  // then
  assert.equal(linesFingerprint, "");
});
