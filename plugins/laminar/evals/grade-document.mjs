import { AbstractionsFile } from "../skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ABSTRACTIONS_FILE } from "../skills/review/scripts/abstractions/Abstraction.mjs";
import { readAbstractionsFile } from "../skills/review/scripts/enrichments/file/AbstractionsFileReading.mjs";
import { normalizeStatedText } from "../skills/review/scripts/abstractions/StatedTextMatch.mjs";
import { FAILURES_OF_A_REVIEW_BY_FAILURE } from "../skills/review/analyse-abstractions/ChecksByFailure.mjs";
import { readChecksOfTheFolder } from "../skills/review/scripts/checks/CheckFolder.mjs";
import { FINDINGS_FILE, REVIEW_RESULT_VERSION } from "../skills/review/scripts/report/ReviewResult.mjs";
import { RESULTS_FILE, RESULTS_FILE_VERSION } from "../skills/review/scripts/results/CheckResults.mjs";
import { listCheckResultsAsRuled, listEveryFinding, listStandingFindings } from "../skills/review/scripts/results/StandingFindings.mjs";
import { CheckState } from "../skills/review/scripts/checks/check-result/CheckState.mjs";
import { NotCheckedCause } from "../skills/review/scripts/checks/check-result/NotCheckedReason.mjs";
import { addMeantIds, standsOnTheLines, takesLinesAsItsPlace } from "./abstractions-of-a-case-line.mjs";
import { readStageCostsFromTheTranscripts } from "./stage-costs-of-a-run.mjs";

const USAGE = [
  "usage: node grade-document.mjs <case-dir> <run folder> [--checks-folder <folder>] [--show-held-out] [--transcripts <workflow transcript folder> ...]",
  "it prints the held-out lines of a case only as counts; --show-held-out prints each of them",
].join("\n");

export const EXPECTED_FILE = "expected.md";

export const HELD_OUT_FILE = "held-out.md";

export const DOCUMENT_FILE = "document.md";

export const SHIPPED_CHECKS_FOLDER = fileURLToPath(new URL("../skills/review/analyse-abstractions", import.meta.url));

const TRANSCRIPTS_OPTION = "--transcripts";

const CHECKS_FOLDER_OPTION = "--checks-folder";

const SHOW_HELD_OUT_OPTION = "--show-held-out";

const HELP_OPTION = "--help";

export const Expectation = Object.freeze({
  EXPECTED: "expected",
  FORBIDDEN: "forbidden",
  NO_INVENTED_NAME: "no invented name",
});

export const CasePart = Object.freeze({
  REST: "rest",
  HELD_OUT: "held-out",
});

export const LineResult = Object.freeze({
  FINDING: "finding",
  TO_CONSIDER: CheckState.TO_CONSIDER,
});

export const LineVerdict = Object.freeze({
  KEPT: "kept",
  MISSED: "missed",
  WRONG_DETAILS: "wrong details",
  RIGHT_LIST_OTHER_SIDE: "right list, other side",
  HIT: "hit",
  CLEAR: "clear",
});

const PASSING_VERDICTS = Object.freeze([LineVerdict.KEPT, LineVerdict.CLEAR]);

const WORDS_BY_CASE_PART_MAP = Object.freeze({
  [CasePart.REST]: "outside the held-out part",
  [CasePart.HELD_OUT]: "in the held-out part",
});

const EXPECTED_SECTION = "Expected";

const FORBIDDEN_SECTION = "Must not appear";

const ANY_CHECK = "any";

const DETAILS_FIELD = "Details";

const INNER_ABSTRACTIONS_FIELD = "innerAbstractions";

const NOT_IN_THE_RUN = "absent";

const STATES_WITH_NO_ANSWER = Object.freeze([NOT_IN_THE_RUN, CheckState.NOT_JUDGED, CheckState.NOT_ASKED]);

const STATES_OF_A_FINDING = Object.freeze([CheckState.FAIL, CheckState.TO_CONSIDER]);

const NO_ANSWER_REASON = "no check of the run has an answer";

const SECTION_HEADING = /^## (.+?)\s*$/;

const LINE_HEADING = /^### ((?:H-)?[EF][1-9][0-9]*)\.\s+(.+?)\s*$/;

const FIELD_LINE = /^- ([^:]+):\s*(.*?)\s*$/;

const BACKTICKED_VALUE = /`([^`]+)`/g;

const FAILURES = FAILURES_OF_A_REVIEW_BY_FAILURE;

const VALUE_SEPARATOR = ", ";

const LINE_RANGE = /^([1-9][0-9]*)(?:-([1-9][0-9]*))?$/;

const HELD_OUT_PART_LINE = /^- Held-out part:.*\blines ([1-9][0-9]*)-([1-9][0-9]*) of `document\.md`/m;

const PLAN_OVERRUN_FACTOR = 2;

const DOLLAR_DIGITS = 2;

const PERCENT = 100;

export class DocumentGradeStop extends Error {}

function listValues(text) {
  const backtickedValues = [...text.matchAll(BACKTICKED_VALUE)].map(match => match[1]);
  return backtickedValues.length === 0 ? [text] : backtickedValues;
}

function readTheField(block, fieldName, fileName) {
  const value = block.fieldsByNameMap.get(fieldName);
  if (!value) throw new DocumentGradeStop(`${fileName}, ${block.label}: the line holds no "- ${fieldName}:" field`);
  return value;
}

function readTheFailure(block, fileName) {
  const failure = readTheField(block, "Check", fileName);
  if (!FAILURES.includes(failure)) throw new DocumentGradeStop(`${fileName}, ${block.label}: the field "- Check: ${failure}" is not 1 of ${FAILURES.join(VALUE_SEPARATOR)}`);
  return failure;
}

function readTheRange(value, block, fileName) {
  const match = value.match(LINE_RANGE);
  if (match === null) throw new DocumentGradeStop(`${fileName}, ${block.label}: the field "- Lines:" holds "${value}", which is not 1 line or a range <from>-<to>`);
  const fromLine = Number(match[1]);
  const toLine = match[2] === undefined ? fromLine : Number(match[2]);
  if (toLine < fromLine) throw new DocumentGradeStop(`${fileName}, ${block.label}: the range "${value}" ends before it starts`);
  return { fromLine, toLine };
}

const readTheRanges = (block, fileName) => readTheField(block, "Lines", fileName)
  .split(VALUE_SEPARATOR)
  .map(value => readTheRange(value, block, fileName));

function readTheExpectation(block, fileName) {
  if (block.section === EXPECTED_SECTION) return Expectation.EXPECTED;
  if (block.section !== FORBIDDEN_SECTION) throw new DocumentGradeStop(`${fileName}, ${block.label}: the line stands under "## ${block.section}", and a line stands under "## ${EXPECTED_SECTION}" or "## ${FORBIDDEN_SECTION}"`);
  return block.fieldsByNameMap.get("Check") === ANY_CHECK ? Expectation.NO_INVENTED_NAME : Expectation.FORBIDDEN;
}

function readTheResult(block, fileName) {
  const value = block.fieldsByNameMap.get("Result");
  if (value === undefined) return LineResult.FINDING;
  if (value !== LineResult.TO_CONSIDER) throw new DocumentGradeStop(`${fileName}, ${block.label}: the field "- Result: ${value}" takes only "${LineResult.TO_CONSIDER}"; a line with no Result field means a finding`);
  return value;
}

function createCaseLine(block, part, fileName) {
  const expectation = readTheExpectation(block, fileName);
  const result = readTheResult(block, fileName);
  if (expectation === Expectation.NO_INVENTED_NAME) return { label: block.label, part, expectation, result };

  return {
    label: block.label,
    part,
    expectation,
    result,
    abstractionIds: listValues(block.head),
    failure: readTheFailure(block, fileName),
    names: listValues(readTheField(block, "Name", fileName)),
    sections: listValues(readTheField(block, "Section", fileName)),
    ranges: readTheRanges(block, fileName),
    acceptedDetailIds: block.detailsFields.length === 0 ? undefined : block.detailsFields.map(listValues),
    missingPart: block.fieldsByNameMap.get("Missing part"),
  };
}

export function readCaseLinesOfTheFile(text, part, fileName) {
  const caseLines = [];
  let section;
  let block;
  const closeTheBlock = () => {
    if (block !== undefined) caseLines.push(createCaseLine(block, part, fileName));
    block = undefined;
  };
  for (const line of text.split("\n")) {
    const sectionHeading = line.match(SECTION_HEADING);
    if (sectionHeading !== null) {
      closeTheBlock();
      section = sectionHeading[1];
      continue;
    }
    const lineHeading = line.match(LINE_HEADING);
    if (lineHeading !== null) {
      closeTheBlock();
      block = { section, label: lineHeading[1], head: lineHeading[2], fieldsByNameMap: new Map(), detailsFields: [] };
      continue;
    }
    const field = line.match(FIELD_LINE);
    if (block === undefined || field === null) continue;

    const [, fieldName, value] = field;
    if (fieldName.trim() === DETAILS_FIELD) block.detailsFields.push(value);
    else block.fieldsByNameMap.set(fieldName.trim(), value);
  }
  closeTheBlock();
  return caseLines;
}

export function readTheHeldOutPart(expectedText) {
  const match = expectedText.match(HELD_OUT_PART_LINE);
  if (match === null) return undefined;
  return { fromLine: Number(match[1]), toLine: Number(match[2]) };
}

export function readTheCase(caseDir) {
  const expectedFile = path.join(caseDir, EXPECTED_FILE);
  if (!fs.existsSync(expectedFile)) throw new DocumentGradeStop(`no eval case at ${caseDir}: it holds no ${EXPECTED_FILE}`);
  const expectedText = fs.readFileSync(expectedFile, "utf8");
  const heldOutFile = path.join(caseDir, HELD_OUT_FILE);
  const heldOutLines = fs.existsSync(heldOutFile) ? readCaseLinesOfTheFile(fs.readFileSync(heldOutFile, "utf8"), CasePart.HELD_OUT, HELD_OUT_FILE) : [];
  return {
    caseName: path.basename(caseDir),
    heldOutPart: readTheHeldOutPart(expectedText),
    caseLines: [...readCaseLinesOfTheFile(expectedText, CasePart.REST, EXPECTED_FILE), ...heldOutLines],
    documentLines: fs.readFileSync(path.join(caseDir, DOCUMENT_FILE), "utf8").split("\n"),
  };
}

export function readTheResultsFile(runFolder) {
  const resultsFile = path.join(runFolder, RESULTS_FILE);
  if (!fs.existsSync(resultsFile)) throw new DocumentGradeStop(`${resultsFile} is missing; run the results command on the run folder first`);
  const results = JSON.parse(fs.readFileSync(resultsFile, "utf8"));
  if (results.version !== RESULTS_FILE_VERSION) throw new DocumentGradeStop(`${resultsFile} holds the version ${results.version}; the grader reads the version ${RESULTS_FILE_VERSION}`);
  const abstractionsFile = readAbstractionsFile(path.join(runFolder, ABSTRACTIONS_FILE));
  return { ...results, checkResults: listCheckResultsAsRuled(results), standingFindings: listStandingFindings(results, new AbstractionsFile(abstractionsFile)) };
}

export function readThePlannedStageCosts(runFolder) {
  const findingsFile = path.join(runFolder, FINDINGS_FILE);
  if (!fs.existsSync(findingsFile)) return [];
  const findings = JSON.parse(fs.readFileSync(findingsFile, "utf8"));
  if (findings.version !== REVIEW_RESULT_VERSION) throw new DocumentGradeStop(`${findingsFile} holds the version ${findings.version}; the grader reads the version ${REVIEW_RESULT_VERSION}`);
  return findings.stageCosts ?? [];
}

const listIdsOfTheFinding = finding => [finding.reportedAt.recordId, ...finding.joinedRecordIds];

const listRecordIdsOfTheResult = ({ reportedAt, target }) => (reportedAt === undefined ? target.ids : [reportedAt.recordId]);

const listAllMeantIds = caseLine => caseLine.meantIdsOfEachName.flat();

const isOfTheCheck = ({ checkId, failure }, entry) => (checkId === undefined ? entry.failure === failure : entry.checkId === checkId);

const citesALineOfTheCaseLine = ({ ranges }, { citations = [] }) => standsOnTheLines(citations.map(({ place }) => place), ranges);

const standsInTheScopeOfTheLine = (caseLine, entry) => isOfTheCheck(caseLine, entry) && (!takesLinesAsItsPlace(caseLine) || citesALineOfTheCaseLine(caseLine, entry));

function isOfTheCaseLine(caseLine, entry) {
  if (!standsInTheScopeOfTheLine(caseLine, entry)) return false;
  return caseLine.isFoundByPlace || listRecordIdsOfTheResult(entry).some(id => listAllMeantIds(caseLine).includes(id));
}

function holdsAnIdOfTheCaseLine(caseLine, finding) {
  if (!standsInTheScopeOfTheLine(caseLine, finding)) return false;
  return caseLine.isFoundByPlace || listIdsOfTheFinding(finding).some(id => listAllMeantIds(caseLine).includes(id));
}

function holdsEveryNameOfTheCaseLine(caseLine, finding) {
  if (!standsInTheScopeOfTheLine(caseLine, finding)) return false;
  return caseLine.isFoundByPlace || caseLine.meantIdsOfEachName.every(meantIds => listIdsOfTheFinding(finding).some(id => meantIds.includes(id)));
}

export function listResultsOfTheState(resultsFile, state) {
  const results = STATES_OF_A_FINDING.includes(state) ? resultsFile.checkResults.flatMap(({ findings }) => findings) : resultsFile.checkResults;
  return results.filter(result => result.state === state);
}

const listResultsOfTheCaseLine = (caseLine, resultsFile, state) => listResultsOfTheState(resultsFile, state).filter(result => isOfTheCaseLine(caseLine, result));

const STATES_FROM_THE_MOST_TELLING = Object.freeze([CheckState.FAIL, CheckState.TO_CONSIDER, CheckState.NOT_JUDGED, CheckState.PASS, CheckState.NOT_ASKED, NOT_IN_THE_RUN]);

const rankTheState = pair => STATES_FROM_THE_MOST_TELLING.indexOf(pair.state);

const pickMostTellingPair = pairs => pairs.reduce((mostTelling, pair) => (rankTheState(pair) < rankTheState(mostTelling) ? pair : mostTelling));

function readMostTellingPair(meantIds, caseLine, resultsFile) {
  if (meantIds.length === 0) return { state: NOT_IN_THE_RUN };
  return pickMostTellingPair(meantIds.map(id => readStateOfThePair(id, caseLine, resultsFile)));
}

export function readStateOfThePair(abstractionId, caseLine, resultsFile) {
  const results = resultsFile.checkResults.filter(candidate => candidate.target.ids.includes(abstractionId) && isOfTheCheck(caseLine, candidate));
  if (results.length === 0) return { abstractionId, state: NOT_IN_THE_RUN };
  return pickMostTellingPair(results.map(({ state, notCheckedReason }) => ({ abstractionId, state, notCheckedReason })));
}

const STATE_BY_LINE_RESULT_MAP = Object.freeze({
  [LineResult.FINDING]: CheckState.FAIL,
  [LineResult.TO_CONSIDER]: CheckState.TO_CONSIDER,
});

const listStandingFindingsOfTheState = (resultsFile, state) => resultsFile.standingFindings.filter(finding => finding.state === state);

function isAQuestionLeftToAFinding(result, resultsFile) {
  if (result.state !== CheckState.TO_CONSIDER) return false;
  return listEveryFinding(resultsFile).some(finding => finding.id === result.joinedInto && finding.state === CheckState.FAIL);
}

function listMatchesOfTheExpectedLine(caseLine, resultsFile) {
  const state = STATE_BY_LINE_RESULT_MAP[caseLine.result];
  const entries = listStandingFindingsOfTheState(resultsFile, state).filter(entry => holdsEveryNameOfTheCaseLine(caseLine, entry));
  if (entries.length > 0 || caseLine.abstractionIds.length > 1) return entries;
  return listResultsOfTheCaseLine(caseLine, resultsFile, state).filter(result => !isAQuestionLeftToAFinding(result, resultsFile));
}

const listLineResultsThatBreakTheLine = caseLine => (caseLine.result === LineResult.TO_CONSIDER ? Object.values(LineResult) : [LineResult.FINDING]);

function listMatchesOfTheForbiddenLine(caseLine, resultsFile) {
  return listLineResultsThatBreakTheLine(caseLine).flatMap(lineResult => {
    const state = STATE_BY_LINE_RESULT_MAP[lineResult];
    const entries = listStandingFindingsOfTheState(resultsFile, state).filter(entry => holdsAnIdOfTheCaseLine(caseLine, entry));
    return [...entries, ...listResultsOfTheCaseLine(caseLine, resultsFile, state)];
  });
}

const listDetailIds = match => match.citations.filter(citation => citation.field === INNER_ABSTRACTIONS_FIELD).map(citation => citation.recordId);

function holdsExactlyTheDetails(match, { meantIdsOfEachDetail, optionalIds }) {
  const foundIds = new Set(listDetailIds(match).filter(id => !optionalIds.includes(id)));
  return foundIds.size === meantIdsOfEachDetail.length && meantIdsOfEachDetail.every(meantIds => meantIds.some(id => foundIds.has(id)));
}

const countMissingPartsFound = (matched, { meantDetailSets }) => meantDetailSets.filter(part => matched.some(match => holdsExactlyTheDetails(match, part))).length;

function namesTheRestOfTheList(match, { meantDetailSets, restIdsByAbstractionIdMap }) {
  const restIds = restIdsByAbstractionIdMap.get(match.reportedAt.recordId) ?? [];
  const optionalIds = meantDetailSets.flatMap(part => part.optionalIds);
  return restIds.length > 0 && holdsExactlyTheDetails(match, { meantIdsOfEachDetail: restIds.map(id => [id]), optionalIds });
}

function readVerdictOfTheExpectedLine(caseLine, matched) {
  if (matched.length === 0) return LineVerdict.MISSED;
  const holdsAnAllowedSet = match => caseLine.meantDetailSets.some(detailSet => holdsExactlyTheDetails(match, detailSet));
  if (caseLine.meantDetailSets === undefined || matched.some(holdsAnAllowedSet)) return LineVerdict.KEPT;
  if (caseLine.statesMissingParts && matched.some(match => namesTheRestOfTheList(match, caseLine))) return LineVerdict.RIGHT_LIST_OTHER_SIDE;
  return LineVerdict.WRONG_DETAILS;
}

function gradeTheExpectedLine(caseLine, resultsFile, pairs) {
  const matched = listMatchesOfTheExpectedLine(caseLine, resultsFile);
  const grade = { caseLine, verdict: readVerdictOfTheExpectedLine(caseLine, matched), matched, pairs };
  if (!caseLine.statesMissingParts) return grade;
  return { ...grade, missingPartsFound: countMissingPartsFound(matched, caseLine) };
}

export function findResultsOnAPartTheDocumentDoesNotState(resultsFile, documentLines, abstractionsFile, state) {
  const documentText = normalizeStatedText(documentLines.join(" "));
  const nameByIdMap = new Map(new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions().map(abstraction => [abstraction.id, abstraction.name]));
  const isStated = abstractionId => nameByIdMap.has(abstractionId) && documentText.includes(normalizeStatedText(nameByIdMap.get(abstractionId)));
  return listResultsOfTheState(resultsFile, state).filter(({ reportedAt, citations }) => ![reportedAt, ...citations].every(({ recordId }) => isStated(recordId)));
}

export function gradeTheCaseLine(caseLine, resultsFile, inventedResults) {
  if (caseLine.expectation === Expectation.NO_INVENTED_NAME) {
    const matched = listLineResultsThatBreakTheLine(caseLine).flatMap(lineResult => inventedResults[lineResult]);
    return { caseLine, verdict: matched.length > 0 ? LineVerdict.HIT : LineVerdict.CLEAR, matched, pairs: [] };
  }

  const pairs = caseLine.meantIdsOfEachName.map(meantIds => readMostTellingPair(meantIds, caseLine, resultsFile));
  if (caseLine.expectation === Expectation.EXPECTED) return gradeTheExpectedLine(caseLine, resultsFile, pairs);

  const matched = listMatchesOfTheForbiddenLine(caseLine, resultsFile);
  return { caseLine, verdict: matched.length > 0 ? LineVerdict.HIT : LineVerdict.CLEAR, matched, pairs };
}

const isAnAnswer = ({ state }) => !STATES_WITH_NO_ANSWER.includes(state);

export const wasAnswered = ({ pairs }) => pairs.some(isAnAnswer);

const findCauseThatSaysWhy = ({ notCheckedReason }) => (notCheckedReason?.cause === NotCheckedCause.ANSWER_IS_MISSING ? undefined : notCheckedReason?.cause);

export const formatWhyThePairsHaveNoAnswer = ({ pairs }) => pairs.map(pair => findCauseThatSaysWhy(pair) ?? pair.state).join(VALUE_SEPARATOR);

function findReasonNotToGrade(grade, resultsFile) {
  if (grade.verdict !== LineVerdict.CLEAR) return undefined;
  if (grade.caseLine.expectation === Expectation.NO_INVENTED_NAME) return resultsFile.checkResults.some(isAnAnswer) ? undefined : NO_ANSWER_REASON;
  return wasAnswered(grade) ? undefined : formatWhyThePairsHaveNoAnswer(grade);
}

export const listUnlistedEntries = (caseLines, entries) => entries.filter(entry => !caseLines
  .some(caseLine => caseLine.expectation !== Expectation.NO_INVENTED_NAME && holdsAnIdOfTheCaseLine(caseLine, entry)));

export function countPairStatesByCheck(resultsFile) {
  const checkIds = [...new Set(resultsFile.checkResults.map(result => result.checkId))].sort();
  return checkIds.map(checkId => {
    const results = resultsFile.checkResults.filter(result => result.checkId === checkId);
    const countByStateMap = new Map([CheckState.FAIL, CheckState.TO_CONSIDER, CheckState.PASS, CheckState.NOT_JUDGED, CheckState.NOT_ASKED].map(state => [state, results.filter(result => result.state === state).length]));
    return { checkId, total: results.length, countByStateMap };
  });
}

export const isAPassingGrade = grade => PASSING_VERDICTS.includes(grade.verdict);

export function gradeTheResults(caseDir, runFolder) {
  const theCase = readTheCase(caseDir);
  const resultsFile = readTheResultsFile(runFolder);
  const abstractionsFile = readAbstractionsFile(path.join(runFolder, ABSTRACTIONS_FILE));
  const findInventedResults = state => findResultsOnAPartTheDocumentDoesNotState(resultsFile, theCase.documentLines, abstractionsFile, state);
  const inventedResults = {
    [LineResult.FINDING]: findInventedResults(CheckState.FAIL),
    [LineResult.TO_CONSIDER]: findInventedResults(CheckState.TO_CONSIDER),
  };
  const caseLines = theCase.caseLines.map(caseLine => addMeantIds(caseLine, abstractionsFile));
  const gradesWithReasons = caseLines
    .map(caseLine => gradeTheCaseLine(caseLine, resultsFile, inventedResults))
    .map(grade => ({ grade, reason: findReasonNotToGrade(grade, resultsFile) }));
  return {
    caseName: theCase.caseName,
    grades: gradesWithReasons.filter(({ reason }) => reason === undefined).map(({ grade }) => grade),
    linesNotGraded: gradesWithReasons.filter(({ reason }) => reason !== undefined).map(({ grade: { caseLine }, reason }) => ({ caseLine, reason })),
    failCount: listResultsOfTheState(resultsFile, CheckState.FAIL).length,
    considerationCount: listResultsOfTheState(resultsFile, CheckState.TO_CONSIDER).length,
    inventedFails: inventedResults[LineResult.FINDING],
    unlistedFindings: listUnlistedEntries(caseLines, listStandingFindingsOfTheState(resultsFile, CheckState.FAIL)),
    unlistedConsiderations: listUnlistedEntries(caseLines, listStandingFindingsOfTheState(resultsFile, CheckState.TO_CONSIDER)),
    pairCounts: countPairStatesByCheck(resultsFile),
    plannedStageCosts: readThePlannedStageCosts(runFolder),
  };
}

const isExpectedWithTheResult = (grade, lineResult) => grade.caseLine.expectation === Expectation.EXPECTED && grade.caseLine.result === lineResult;

export const countKeptPlantedFailures = grades => grades.filter(grade => grade.verdict === LineVerdict.KEPT && isExpectedWithTheResult(grade, LineResult.FINDING)).length;

const formatRange = ({ fromLine, toLine }) => (fromLine === toLine ? `${fromLine}` : `${fromLine}-${toLine}`);

function describeTheCaseLine(caseLine) {
  if (caseLine.expectation === Expectation.NO_INVENTED_NAME) {
    const resultWords = caseLine.result === LineResult.TO_CONSIDER ? "fail or question" : "fail";
    return `any ${resultWords} on an abstraction that document.md does not state`;
  }
  const names = caseLine.names.map(name => `\`${name}\``).join(VALUE_SEPARATOR);
  const resultText = caseLine.result === LineResult.TO_CONSIDER ? `, ${LineResult.TO_CONSIDER}` : "";
  return `${caseLine.checkId ?? caseLine.failure} ${names}, lines ${caseLine.ranges.map(formatRange).join(VALUE_SEPARATOR)}${resultText}`;
}

function describeThePairState({ state, notCheckedReason }) {
  if (notCheckedReason === undefined) return state;
  const { cause, unansweredStepNames } = notCheckedReason;
  return unansweredStepNames === undefined ? `${state}: ${cause}` : `${state}: no answer of ${unansweredStepNames.join(VALUE_SEPARATOR)}`;
}

function describeThePairs(grade) {
  if (grade.pairs.length === 0) {
    return grade.matched.length === 0 ? "" : `, on ${[...new Set(grade.matched.flatMap(listRecordIdsOfTheResult))].join(VALUE_SEPARATOR)}`;
  }
  return `, the pair is ${grade.pairs.map(describeThePairState).join(" and ")}`;
}

function describeTheMissingPart({ caseLine, matched }) {
  if (caseLine.missingPart === undefined) return "";
  const found = matched[0]?.state === CheckState.FAIL ? `, the finding says "${matched[0].claim}"` : "";
  return `; expected part "${caseLine.missingPart}"${found}`;
}

export function formatTheGradeLine(grade) {
  const verdictText = `${grade.verdict}${describeThePairs(grade)}${describeTheMissingPart(grade)}`;
  return `${isAPassingGrade(grade) ? "PASS" : "FAIL"}  ${grade.caseLine.label} ${describeTheCaseLine(grade.caseLine)} — ${verdictText}`;
}

export function formatThePartLine(grades, part, caseName) {
  const gradesOfThePart = grades.filter(grade => grade.caseLine.part === part);
  const passed = gradesOfThePart.filter(isAPassingGrade).length;
  const kept = countKeptPlantedFailures(gradesOfThePart);
  const planted = gradesOfThePart.filter(grade => isExpectedWithTheResult(grade, LineResult.FINDING)).length;
  const questions = gradesOfThePart.filter(grade => isExpectedWithTheResult(grade, LineResult.TO_CONSIDER));
  const questionText = questions.length === 0 ? "" : `, ${questions.filter(isAPassingGrade).length}/${questions.length} expected question(s) kept`;
  const wrongDetails = gradesOfThePart.filter(grade => grade.verdict === LineVerdict.WRONG_DETAILS).length;
  const rightListOnly = gradesOfThePart.filter(grade => grade.verdict === LineVerdict.RIGHT_LIST_OTHER_SIDE).length;
  const rightListText = rightListOnly === 0 ? "" : `, ${rightListOnly} with ${LineVerdict.RIGHT_LIST_OTHER_SIDE}`;
  const gradesWithMissingParts = gradesOfThePart.filter(grade => grade.missingPartsFound !== undefined);
  const foundParts = gradesWithMissingParts.reduce((sum, grade) => sum + grade.missingPartsFound, 0);
  const allParts = gradesWithMissingParts.reduce((sum, grade) => sum + grade.caseLine.detailSets.length, 0);
  const missingPartsText = gradesWithMissingParts.length === 0 ? "" : `, ${foundParts}/${allParts} missing part(s) found`;
  return `${passed}/${gradesOfThePart.length} lines passed ${WORDS_BY_CASE_PART_MAP[part]} of ${caseName}, ${kept}/${planted} planted failure(s) kept, ${wrongDetails} with wrong details${rightListText}${missingPartsText}${questionText}`;
}

const isPrinted = ({ caseLine }, showsHeldOut) => showsHeldOut || caseLine.part !== CasePart.HELD_OUT;

export const listPrintedGradeLines = (grades, showsHeldOut) => grades
  .filter(grade => isPrinted(grade, showsHeldOut))
  .map(formatTheGradeLine);

export const listPrintedLinesNotGraded = (linesNotGraded, showsHeldOut) => linesNotGraded
  .filter(lineNotGraded => isPrinted(lineNotGraded, showsHeldOut))
  .map(({ caseLine, reason }) => `NOT GRADED  ${caseLine.label} ${describeTheCaseLine(caseLine)} — ${reason}`);

export const formatThatNoLineIsGraded = caseName => `NOT CHECKED  ${caseName}: no line of the case is graded, so the case is neither passed nor failed`;

export function formatTheCountOfLinesNotGraded(linesNotGraded, part, caseName) {
  const count = linesNotGraded.filter(({ caseLine }) => caseLine.part === part).length;
  return `${count} line(s) not graded ${WORDS_BY_CASE_PART_MAP[part]} of ${caseName}`;
}

export function formatTheRunLines(graded) {
  const unlistedLines = graded.unlistedFindings.map(finding => `UNLISTED  ${finding.checkId} ${listIdsOfTheFinding(finding).join(VALUE_SEPARATOR)}: ${finding.claim}`);
  const unlistedQuestionLines = graded.unlistedConsiderations.map(consideration => `UNLISTED  ${consideration.checkId} ${listIdsOfTheFinding(consideration).join(VALUE_SEPARATOR)}, ${LineResult.TO_CONSIDER}: ${consideration.claim}`);
  const pairLines = graded.pairCounts.map(({ checkId, total, countByStateMap }) => {
    const counts = [...countByStateMap].map(([state, count]) => `${count} ${state}`).join(VALUE_SEPARATOR);
    const notAskedShare = Math.round((countByStateMap.get(CheckState.NOT_ASKED) / total) * PERCENT);
    return `PAIRS  ${checkId}: ${total} pair(s), ${counts}, ${notAskedShare}% not asked`;
  });
  return [
    ...unlistedLines,
    ...unlistedQuestionLines,
    ...pairLines,
    `INVENTED  ${graded.inventedFails.length} of ${graded.failCount} fail(s) name an abstraction that the document does not state`,
  ];
}

const formatDollars = dollars => `$${dollars.toFixed(DOLLAR_DIGITS)}`;

const sumTheDollars = stageCosts => stageCosts.reduce((sum, stageCost) => sum + stageCost.dollars, 0);

export function compareTheStageCosts(plannedStageCosts, measuredStageCosts, keptPlantedFailures) {
  const plannedByStageMap = new Map(plannedStageCosts.map(stageCost => [stageCost.stage, stageCost]));
  const lines = measuredStageCosts.map(measured => {
    const planned = plannedByStageMap.get(measured.stage);
    const plannedText = planned === undefined ? "no plan" : `planned ${planned.calls} call(s) ${formatDollars(planned.dollars)}`;
    return `COST  stage ${measured.stage}: ${plannedText}, measured ${measured.agents} agent(s) ${formatDollars(measured.dollars)}, ${measured.newTokens} new token(s), ${measured.outputTokens} output token(s), the output of ${measured.unmeasuredTurns} turn(s) recovered`;
  });
  const plannedTotal = sumTheDollars(plannedStageCosts);
  const measuredTotal = sumTheDollars(measuredStageCosts);
  lines.push(`COST  total: planned ${formatDollars(plannedTotal)}, measured ${formatDollars(measuredTotal)}`);
  lines.push(keptPlantedFailures > 0 ? `COST  per planted failure kept: ${formatDollars(measuredTotal / keptPlantedFailures)}` : "COST  per planted failure kept: none, no planted failure was kept");
  const overrunsThePlan = measuredTotal > plannedTotal * PLAN_OVERRUN_FACTOR;
  if (overrunsThePlan) lines.push(`STOP  the measured cost ${formatDollars(measuredTotal)} passes ${PLAN_OVERRUN_FACTOR} times the plan ${formatDollars(plannedTotal)}; the runs stop until the maintainer approves a new estimate`);
  return { lines, overrunsThePlan };
}

function readTheArguments(argv) {
  const transcriptsAt = argv.indexOf(TRANSCRIPTS_OPTION);
  const transcriptFolders = transcriptsAt >= 0 ? argv.slice(transcriptsAt + 1) : [];
  const wordsBeforeTheTranscripts = transcriptsAt >= 0 ? argv.slice(0, transcriptsAt) : [...argv];
  const words = wordsBeforeTheTranscripts.filter(word => word !== SHOW_HELD_OUT_OPTION);
  const showsHeldOut = words.length < wordsBeforeTheTranscripts.length;
  const checksFolderAt = words.indexOf(CHECKS_FOLDER_OPTION);
  const checksFolder = checksFolderAt >= 0 ? words.splice(checksFolderAt, 2)[1] : SHIPPED_CHECKS_FOLDER;
  if (words.length !== 2 || checksFolder === undefined || (transcriptsAt >= 0 && transcriptFolders.length === 0)) return undefined;
  return {
    caseDir: path.resolve(words[0]),
    runFolder: path.resolve(words[1]),
    checksFolder: path.resolve(checksFolder),
    transcriptFolders: transcriptFolders.map(folder => path.resolve(folder)),
    showsHeldOut,
  };
}

async function gradeTheDocumentCase(argv) {
  if (argv.includes(HELP_OPTION)) {
    console.log(USAGE);
    return 0;
  }
  const given = readTheArguments(argv);
  if (given === undefined) {
    console.error(USAGE);
    return 2;
  }

  const graded = gradeTheResults(given.caseDir, given.runFolder);
  for (const line of listPrintedGradeLines(graded.grades, given.showsHeldOut)) console.log(line);
  for (const line of listPrintedLinesNotGraded(graded.linesNotGraded, given.showsHeldOut)) console.log(line);
  for (const part of Object.values(CasePart)) {
    console.log(formatThePartLine(graded.grades, part, graded.caseName));
    console.log(formatTheCountOfLinesNotGraded(graded.linesNotGraded, part, graded.caseName));
  }
  if (graded.grades.length === 0) console.log(formatThatNoLineIsGraded(graded.caseName));
  for (const line of formatTheRunLines(graded)) console.log(line);
  console.log(`${graded.failCount} fail result(s) in the run`);
  console.log(`${graded.considerationCount} result(s) to consider in the run`);
  const failedLines = graded.grades.filter(grade => !isAPassingGrade(grade)).length;
  if (given.transcriptFolders.length === 0) return failedLines ? 1 : 0;

  const checks = await readChecksOfTheFolder(given.checksFolder);
  const measured = readStageCostsFromTheTranscripts(given.transcriptFolders, checks);
  const compared = compareTheStageCosts(graded.plannedStageCosts, measured.stageCosts, countKeptPlantedFailures(graded.grades));
  for (const line of compared.lines) console.log(line);
  if (measured.agentsOfNoStage.length) console.log(`NOTE  ${measured.agentsOfNoStage.length} agent(s) of no stage of the review were left out of the cost: ${measured.agentsOfNoStage.join(VALUE_SEPARATOR)}`);
  return failedLines || compared.overrunsThePlan ? 1 : 0;
}

function hideHeldOutText(message, argv) {
  if (argv.includes(SHOW_HELD_OUT_OPTION) || !message.includes(HELD_OUT_FILE)) return message;
  return `${HELD_OUT_FILE} of the case is out of its form; run again with ${SHOW_HELD_OUT_OPTION} to read why`;
}

async function runTheGrader() {
  const argv = process.argv.slice(2);
  try {
    process.exit(await gradeTheDocumentCase(argv));
  } catch (error) {
    if (!(error instanceof DocumentGradeStop)) throw error;
    console.error(hideHeldOutText(error.message, argv));
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runTheGrader();
