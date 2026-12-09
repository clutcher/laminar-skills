import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));

const SERVICES = "export/src/main/java/com/example/export/app/domain/services";
const EXPORT_CONTROLLER = "export/src/main/java/com/example/export/in/rest/ExportController.java";
const IMPORT_CONTROLLER = "export/src/main/java/com/example/export/in/rest/ImportController.java";
const EXPORT_CREATION = `${SERVICES}/ExportContentCreationService.java`;
const LANGUAGE_VALIDATOR = `${SERVICES}/validators/RequestedLanguageValidator.java`;

const THE_ENTRY_METHOD = { file: EXPORT_CONTROLLER, line: 32, displayName: "ExportController#export" };
const THE_OTHER_ENTRY_METHOD = { file: IMPORT_CONTROLLER, line: 18, displayName: "ImportController#importFile" };

const languageCheckedInside = ({ possibleFindingId, file, displayName, line, ownLines, alsoAt, quotedLines, confidence = "moderate" }) => ({
  possibleFindingId, file, displayName, line, ownLines, alsoAt, confidence,
  check: "CP6", track: "BOUNDARY", judgeType: "judge-correctness-validate-at-the-boundary", scale: "METHOD",
  summary: "The requested language is checked deep inside the export instead of at the entry boundary.",
  quotes: quotedLines.map(([quotedFile, quotedLine]) => ({ file: quotedFile, line: quotedLine, text: "validator.validate(request.language());" })),
});

const THE_CREATION = languageCheckedInside({
  possibleFindingId: "U3|CP6", file: EXPORT_CREATION, displayName: "ExportContentCreationService#createExportContent", line: 49, ownLines: { from: 43, to: 60 },
  alsoAt: [THE_ENTRY_METHOD], quotedLines: [[EXPORT_CREATION, 49], [EXPORT_CONTROLLER, 32]],
});

const THE_VALIDATOR = languageCheckedInside({
  possibleFindingId: "U4|CP6", file: LANGUAGE_VALIDATOR, displayName: "RequestedLanguageValidator#validate", line: 16, ownLines: { from: 16, to: 20 },
  alsoAt: [THE_ENTRY_METHOD, { file: EXPORT_CREATION, line: 49, displayName: "ExportContentCreationService#createExportContent" }],
  quotedLines: [[LANGUAGE_VALIDATOR, 16], [LANGUAGE_VALIDATOR, 17], [EXPORT_CREATION, 49], [EXPORT_CONTROLLER, 32]],
});

test("should fold the validator's Validate at the Boundary finding into the item of its caller without naming the validator when both reach the same entry method", () => {
  // given
  const possibleFindings = [THE_CREATION, THE_VALIDATOR];

  // when
  const groups = buildFixGroups(possibleFindings);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "ExportContentCreationService#createExportContent");
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U3|CP6", "U4|CP6"]);
  assert.deepEqual(groups[0].possibleFindings[0].alsoAt.map(place => place.displayName), ["ExportController#export"]);
});

test("should keep the validator's Validate at the Boundary finding as an item of its own when it reaches another entry method than its caller", () => {
  // given
  const validatorOnTheImport = { ...THE_VALIDATOR, alsoAt: [THE_OTHER_ENTRY_METHOD, { file: EXPORT_CREATION, line: 49, displayName: "ExportContentCreationService#createExportContent" }] };

  // when
  const groups = buildFixGroups([THE_CREATION, validatorOnTheImport]);

  // then
  assert.deepEqual(groups.map(group => group.displayName), ["ExportContentCreationService#createExportContent", "RequestedLanguageValidator#validate"]);
});

test("should keep the validator's Validate at the Boundary finding as an item of its own when its places do not name the caller", () => {
  // given
  const validatorNamingOnlyTheEntryMethod = { ...THE_VALIDATOR, alsoAt: [THE_ENTRY_METHOD] };

  // when
  const groups = buildFixGroups([THE_CREATION, validatorNamingOnlyTheEntryMethod]);

  // then
  assert.equal(groups.length, 2);
});
