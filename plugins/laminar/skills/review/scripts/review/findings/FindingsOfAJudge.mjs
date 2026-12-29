import { Scale } from "../../abstractions/Abstraction.mjs";
import { doesSpanHoldLine, isOwnCodeAt, readOwnSpans } from "../../code/index.mjs";
import { CHECKS_BY_ID_MAP, TRACKS } from "../../checks/CheckCatalog.mjs";
import { CHECK_WORDS, findCheckWords } from "../../checks/CheckWords.mjs";
import { REACHING_TESTS } from "../../enrichments/declarations/ReachingTests.mjs";
import { SLICE } from "../../enrichments/declarations/Slice.mjs";
import { SAME_WORD_TYPES } from "../prepare/formats/SliceFormat.mjs";
import { readFactsOfTheRun } from "./FactsOfTheRun.mjs";
import { JudgedCode, ReportedCode } from "./JudgedCode.mjs";
import { isAboutAFile } from "./ScriptChecks.mjs";
import { checkTheLines, LISTED_FILE_LINE_NUMBER } from "./lines/LineCheck.mjs";
import { LinesOfTheJudgeFile } from "./lines/LinesOfTheJudgeFile.mjs";
import { readSourceRoot } from "./lines/ShownLines.mjs";
import { markWhetherItIsInTheChange } from "./marks/ChangeMark.mjs";
import { limitTheConfidence } from "./marks/ConfidenceLimits.mjs";
import { isAConsideration, markTheConsideration } from "./marks/Considerations.mjs";
import { placeByWhatWasJudged } from "./marks/PlaceOfTheFinding.mjs";
import { readPathOfTheJudgeCall } from "./names/PathOfTheJudgeCall.mjs";
import { createFileAndLineKey, createPlaceKey, readFirstLineOfThePlace, stripLeadingDotSlash } from "./names/PlaceKeys.mjs";

const THE_CHECK_OF_A_COVERED_PATH = CHECKS_BY_ID_MAP.CD4.id;

const TRACKS_PLACED_BY_A_LINE = Object.freeze([TRACKS.TEST_PLAN, TRACKS.IO_PATHS, TRACKS.DESIGN, TRACKS.ENTRY_BOUNDARY]);

// The texts that a finding holds beside its claim, in the names of the answer schemas.
export const NAMES_OF_THE_LINES = Object.freeze(["prediction", "found", "missingName", "boundary", "fact", "failure", "established", "decision", "alternative", "input"]);

const FIELDS_THAT_A_FINDING_HOLDS_ELSEWHERE = Object.freeze([...NAMES_OF_THE_LINES, "check", "summary", "consider", "confidence", "inChange", "whatWouldConfirm", "evidence", "citedLines", "alsoAt", "codeUnderReviewId"]);

const CHECK_IDS = new Set(CHECK_WORDS.map(({ id }) => id));

const CHECK_WITH_ITS_NAME_PATTERN = /^(\S+)\s+\S/;

const readCheckId = check => {
  const named = CHECK_WITH_ITS_NAME_PATTERN.exec(String(check || "").trim());
  return named && CHECK_IDS.has(named[1]) ? named[1] : check;
};

const omitUndefined = fields => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));

const createSourcePlace = (file, line) => (line ? { source: file, fromLine: line } : { source: file });

const createCitation = ({ field, file, line, text }) => ({ field, place: createSourcePlace(file, line), text });

const createReportedPlace = ({ file, line, shownName, quote }) => ({ place: createSourcePlace(file, line), shownName, ...(quote ? { text: quote } : {}) });

// The check that a finding was filed under and the one that its decision names, where they differ.
function fileUnderItsDecision(finding, openCheckIds) {
  const named = finding.decision ? findCheckWords(finding.decision) : null;
  const filed = findCheckWords(finding.check);
  if (!named || !filed || named.id === filed.id) return { finding };
  return openCheckIds.includes(named.id) ? { finding: { ...finding, check: named.id }, isRefiled: true } : { finding, isOfAnotherCheck: true };
}

const collectLinesOfTheTypesWithTheSameWord = code => new Set(code.listItems(SLICE, "section").filter(({ name }) => name === SAME_WORD_TYPES)
  .flatMap(({ items }) => items.listByRole("line"))
  .filter(({ place }) => place?.source === code.path)
  .map(({ place }) => place.fromLine));

function listEvidenceLinesIn(finding, file) {
  return (finding.evidence || []).filter(named => !named.file || stripLeadingDotSlash(named.file) === file)
    .flatMap(named => [].concat(named.lines || named.line || [])).filter(Boolean).map(Number);
}

// A finding on the fields of 1 group stands at the field that it names or cites.
function findTheReportedField(finding, code) {
  const fields = code.listFields();
  const cited = listEvidenceLinesIn(finding, code.path);
  return fields.find(({ name }) => name === finding.field) ?? fields.find(({ lines }) => cited.some(line => doesSpanHoldLine(lines, line)));
}

const isItsOwnCode = (place, code) => isOwnCodeAt({ path: stripLeadingDotSlash(place.file), line: readFirstLineOfThePlace(place) }, code.path, readOwnSpans({ lines: code.lines }));

function listPlacesOfTheSameDecision(finding, code, names) {
  const placeByKeyMap = new Map();
  for (const place of finding.places || []) {
    if (place.sameDecision !== true || isItsOwnCode(place, code)) continue;
    const named = names.nameFirstLineOf(place);
    const isTheCodeItself = named.file === code.path && named.shownName === code.shownName;
    if (!isTheCodeItself && !placeByKeyMap.has(createPlaceKey(named))) placeByKeyMap.set(createPlaceKey(named), named);
  }
  return [...placeByKeyMap.values()];
}

function reportWhereItWasJudged(finding, code, names) {
  const reported = findTheReportedField(finding, code) ?? code;
  const linesOfOtherTypes = collectLinesOfTheTypesWithTheSameWord(code);
  const line = listEvidenceLinesIn(finding, reported.path).find(each => !linesOfOtherTypes.has(each)) || reported.lines?.from || LISTED_FILE_LINE_NUMBER;
  return {
    ...finding,
    ...(finding.places ? { alsoAt: listPlacesOfTheSameDecision(finding, code, names) } : {}),
    reported: { file: reported.path, line, shownName: reported.shownName, recordId: reported.id },
  };
}

// A class at the top with 1 entry method is named by that method.
function findTheOnlyEntryMethod(place, given) {
  const topClasses = given.enrichments.listEnrichments(REACHING_TESTS).filter(({ target }) => isOfATestPlan(target, given)).flatMap(({ items }) => items.listByRole("topClass"));
  const atThePlace = topClasses.filter(({ place: { source, fromLine } }) => createFileAndLineKey(source, fromLine) === createFileAndLineKey(place.file, Number(place.line) || 0));
  const methods = atThePlace.map(({ items }) => items.listByRole("entryMethod")).filter(({ length }) => length === 1).at(-1);
  return methods === undefined ? null : { file: atThePlace[0].place.source, line: methods[0].place.fromLine };
}

const isOfATestPlan = ({ ids }, { runFacts }) => runFacts.judgeCalls.some(({ checkIds, target }) => checkIds.includes(THE_CHECK_OF_A_COVERED_PATH) && target.ids.includes(ids[0]));

function pointAtTheEntryMethod(finding, given) {
  const method = finding.abstractionPlace?.file ? findTheOnlyEntryMethod(finding.abstractionPlace, given) : null;
  return method ? { ...finding, abstractionPlace: { ...finding.abstractionPlace, ...method } } : finding;
}

function reportAtItsLine(finding, names) {
  const named = names.nameThePlacesOf(finding);
  const { file, line, shownName } = named.abstractionPlace ?? { file: "", line: 0, shownName: "" };
  return { ...finding, ...named, reported: { file, line, shownName } };
}

function repairTheReportedPlace(finding, { repairedLines }) {
  const { reported } = finding;
  const repaired = repairedLines.find(({ namedAs }) => namedAs.file === reported.file && namedAs.line === reported.line);
  return repaired ? { ...finding, reported: { ...reported, file: repaired.file, line: repaired.line } } : finding;
}

// The answer schemas call the name of a place displayName, which is the shown name of the place.
const readPlaceOfTheAnswer = ({ displayName, ...place }) => ({ ...place, shownName: displayName });

const readFindingOfTheAnswer = (finding, position, code) => ({
  ...finding,
  position,
  check: readCheckId(finding.check),
  ...(finding.alsoAt ? { alsoAt: finding.alsoAt.map(readPlaceOfTheAnswer) } : {}),
  isADocumentSection: code.isADocumentSection,
});

class AnswerOfAJudge {
  constructor(answer, { judgeCall, given, readTheJudgeFile = () => "", openCheckIds = judgeCall.checkIds }) {
    this.answer = answer;
    this.given = given;
    this.openCheckIds = openCheckIds;
    this.run = readFactsOfTheRun(given);
    this.code = new JudgedCode(judgeCall, given);
    this.linesOfTheJudgeFile = new LinesOfTheJudgeFile(readTheJudgeFile, readPathOfTheJudgeCall(this.code), readSourceRoot(this.code));
  }

  get isPlacedByALine() {
    return TRACKS_PLACED_BY_A_LINE.includes(this.code.track);
  }

  listMarkedFindings() {
    return (this.answer.findings || []).map((finding, position) => {
      const placed = placeByWhatWasJudged(readFindingOfTheAnswer(finding, position, this.code), this.code, this.run.changedLines);
      const marked = markTheConsideration(markWhetherItIsInTheChange(placed, this.code, this.run), this.code, this.run);
      return fileUnderItsDecision(limitTheConfidence(marked, this.code, this.run), this.openCheckIds);
    });
  }

  reportAtItsPlace(finding) {
    if (!this.isPlacedByALine) return reportWhereItWasJudged(finding, this.code, this.run.names);
    return reportAtItsLine(finding.check === THE_CHECK_OF_A_COVERED_PATH ? pointAtTheEntryMethod(finding, this.given) : finding, this.run.names);
  }

  checkTheLinesOf(finding) {
    const checked = checkTheLines(finding, this.code, this.run.shownLines, this.linesOfTheJudgeFile);
    if (checked.isDropped) return { ...checked, finding };
    const repaired = repairTheReportedPlace(checked.finding, checked);
    return { ...checked, finding: this.isPlacedByALine ? reportAtItsLine(repaired, this.run.names) : repaired };
  }

  // Each finding of the answer with what became of it: it is dropped where no line holds, refiled under its decision, or left out because it belongs to a check that the judge was not asked.
  listCheckedFindings() {
    return this.listMarkedFindings().map(({ finding, isRefiled = false, isOfAnotherCheck = false }) => (isOfAnotherCheck
      ? { finding, isRefiled, isOfAnotherCheck, isDropped: false, repairedLines: [] }
      : { isRefiled, isOfAnotherCheck, repairedLines: [], ...this.checkTheLinesOf(this.reportAtItsPlace(finding)) }));
  }

  listCheckedCoveredPaths() {
    return (this.answer.covered || []).map((covered, position) => this.checkTheLinesOf(reportAtItsLine({ ...pointAtTheEntryMethod(covered, this.given), position, check: THE_CHECK_OF_A_COVERED_PATH }, this.run.names)));
  }
}

const createLinesOfTheFinding = finding => NAMES_OF_THE_LINES.filter(name => finding[name] !== undefined).map(name => ({ name, text: String(finding[name]) }));

// The evidence at the places that the judge wrote, kept only where the line check repaired one of them.
function createEvidenceAsNamed(citedLines) {
  const evidence = citedLines.filter(({ field }) => field === "evidence");
  return evidence.some(({ namedAs }) => namedAs) ? { evidenceAsNamed: evidence.map(({ file, line, namedAs = { file, line } }) => namedAs) } : {};
}

function createJudgeAnswer({ reported, isADocumentSection, check, ...finding }, judgeCall) {
  const rest = Object.fromEntries(Object.entries(finding).filter(([field]) => !FIELDS_THAT_A_FINDING_HOLDS_ELSEWHERE.includes(field)));
  return { judgeCallId: judgeCall.id, checkId: check, ...rest, ...createEvidenceAsNamed(finding.citedLines) };
}

const createReportedAt = ({ recordId, ...reported }) => omitUndefined({ ...createReportedPlace(reported), recordId });

function createDecisionOfAFinding(finding, judgeCall) {
  const claim = finding.summary || finding.sentence || "";
  return omitUndefined({
    ...(isAConsideration(finding) ? { consider: finding.consider, claimWhenProved: claim } : { why: claim }),
    citations: finding.citedLines.map(createCitation),
    keepsTheOrderOfTheCitations: true,
    reportedAt: createReportedAt(finding.reported),
    lines: createLinesOfTheFinding(finding),
    confidence: finding.confidence,
    inChange: finding.inChange,
    whatWouldConfirm: finding.whatWouldConfirm,
    alsoAt: finding.alsoAt?.map(createReportedPlace),
    judgeAnswer: createJudgeAnswer(finding, judgeCall),
  });
}

function createDecisionOfACoveredPath(covered, judgeCall) {
  const { callingTestNames, ...test } = covered.test ?? { shownName: "", file: "", line: 0 };
  return omitUndefined({
    outcome: covered.outcome || "",
    test: createReportedPlace(test),
    callingTestNames,
    citations: covered.citedLines.map(createCitation),
    keepsTheOrderOfTheCitations: true,
    reportedAt: createReportedAt(covered.reported),
    judgeAnswer: { judgeCallId: judgeCall.id, checkId: covered.check },
  });
}

// What became of each finding and of each covered path of 1 answer. The report counts the ones that no decision holds from it.
export function checkTheAnswerOfAJudge(answer, asked) {
  const read = new AnswerOfAJudge(answer, asked);
  return { findings: read.listCheckedFindings(), coveredPaths: read.listCheckedCoveredPaths() };
}

// A judge can name a check that its call did not ask. Its finding is kept under that check, and the first check of the call holds it.
const isDecidedBy = (checkId, { checkIds }) => ({ finding }) => finding.check === checkId || (checkId === checkIds[0] && !checkIds.includes(finding.check));

const stands = ({ isDropped, isOfAnotherCheck }) => !isDropped && !isOfAnotherCheck;

// What the `decide` of a check gives back: a list with 1 decision for each finding of the answer that the check holds, or for each covered path of a test plan. An empty list is a pass.
// - answer: what the judge returned, in the answer schema of its row in agents-of-the-review.json;
// - judgeCall: the call of run-facts.json;
// - checkId: the check id of the judge, such as S2;
// - given: what the engine gives to decide;
// - readTheJudgeFile: gives the text of the file that the judge was given. It is called where a line does not hold, because a judge may name a line by its number there;
// - openCheckIds: the checks that the message asked, where the screen closed some of the call.
export function createDecisionsOfAJudge(answer, { judgeCall, checkId, given, readTheJudgeFile, openCheckIds }) {
  const checked = checkTheAnswerOfAJudge(answer, { judgeCall, given, readTheJudgeFile, openCheckIds });
  const findings = checked.findings.filter(stands).filter(isDecidedBy(checkId, judgeCall));
  const coveredPaths = checkId === THE_CHECK_OF_A_COVERED_PATH ? checked.coveredPaths.filter(stands) : [];
  return [...findings.map(({ finding }) => createDecisionOfAFinding(finding, judgeCall)), ...coveredPaths.map(({ finding }) => createDecisionOfACoveredPath(finding, judgeCall))];
}

// A script that judges the name of a file reports it as a class, with the change of the folder around it.
const createCodeOfAFile = (path, folder) => ({ scale: Scale.CLASS, isAModule: false, path, lines: null, isCreatedInTheChange: folder.isCreatedInTheChange });

const convertToEvidence = citations => citations.map(({ place }) => ({ file: place.source, lines: place.fromLine === undefined ? [] : [place.fromLine] }));

// The same for a check with no step. found is 1 result of a script: { scriptCheck, recordId, checkId, claim, lines, citations, confidence, inChange?, leftOutByTheProject? }.
export function createDecisionOfAScript(found, { given }) {
  const run = readFactsOfTheRun(given);
  const code = new ReportedCode([found.recordId], given);
  const place = found.citations[0].place;
  const isTheFileItself = isAboutAFile(found.scriptCheck);
  const { inChange } = markWhetherItIsInTheChange({ evidence: convertToEvidence(found.citations), inChange: found.inChange }, isTheFileItself ? createCodeOfAFile(place.source, code) : code, run);
  return omitUndefined({
    why: found.claim,
    citations: found.citations,
    keepsTheOrderOfTheCitations: true,
    reportedAt: { place: isTheFileItself ? place : createSourcePlace(code.path, place.source === code.path ? place.fromLine : code.lines?.from), shownName: isTheFileItself ? place.source.split("/").at(-1) : code.shownName, recordId: found.recordId },
    lines: found.lines,
    confidence: found.confidence,
    inChange,
    scriptCheck: found.scriptCheck,
    leftOutByTheProject: found.leftOutByTheProject,
  });
}
