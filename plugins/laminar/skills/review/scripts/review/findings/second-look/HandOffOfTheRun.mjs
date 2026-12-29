import path from "node:path";
import { CODE_GRAPH_FILE } from "../../../code/index.mjs";
import { AbstractionsFile } from "../../../abstractions/file/AbstractionsFile.mjs";
import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { readCheckRules, readVerifierReviewConventions } from "../../../checks/CheckText.mjs";
import { CHANGED_LINES_OF_THE_FILES } from "../../../enrichments/declarations/ChangedLinesOfTheFiles.mjs";
import { joinFilesystemPath } from "../../../files/paths.mjs";
import { readStoredCodeGraphIfPresent } from "../../abstractions/StoredCodeGraph.mjs";
import { ChangedLinesText } from "../../prepare/formats/ChangedLinesText.mjs";
import { readFactsOfTheRun } from "../FactsOfTheRun.mjs";
import { groupTheFindingsOfTheRun, isSettledByTheScript } from "../FindingsOfTheRun.mjs";
import { readAnswerLinesOfTheRun } from "../lines/AnswerLines.mjs";
import { isAConsideration } from "../marks/Considerations.mjs";
import { CalledJudgeCalls } from "./CalledJudgeCalls.mjs";
import { CalledUnchangedBodies } from "./CalledUnchangedBodies.mjs";
import { findGivenInput } from "./GivenInput.mjs";
import { GroupBlock } from "./GroupBlock.mjs";
import { splitQuestionsOfAWave } from "./QuestionFiles.mjs";
import { buildQuestionFileText } from "./QuestionFileText.mjs";
import { buildCoveredPathFileText, buildRefuteFileText } from "./RefuteFileText.mjs";
import { isAskedOfTheAnswerFinder, isReadByTheRefuter } from "./RefuterSelection.mjs";
import { buildVerifyFileText } from "./VerifyFileText.mjs";
import { splitIntoVerifyWaves } from "./VerifyWaves.mjs";

const readLines = file => ({
  lines: file.items.listByRole("changed").map(({ place }) => [place.fromLine, place.toLine ?? place.fromLine]),
  removedAfter: file.items.listByRole("removedAfter").map(({ place }) => place.fromLine),
  added: file.items.findByRole("added") !== undefined,
});

// A shape and a document have no code graph, so their changed lines are the ones that the run holds of its files.
function readTheChangedLinesOfTheFiles(enrichments) {
  const files = enrichments.findEnrichmentOfTheRun(CHANGED_LINES_OF_THE_FILES)?.items.listByRole("file") ?? [];
  return Object.fromEntries(files.map(file => [file.place.source, readLines(file)]));
}

// What the second look reads of 1 run: the groups and the covered paths with their numbers, as the report shows them, and the file of each call.
export class HandOffOfTheRun {
  // writeTextOfTheJudge(target, judgeCall, given) gives the text of the file that a call of a judge names.
  constructor({ resultsOfTheRun, runFolder, abstractionsFile, enrichments, runFacts }, writeTextOfTheJudge) {
    // A slot is given the file as it stands, and the findings are read from the indexed one.
    this.givenOfTheRun = { runFolder, abstractionsFile: new AbstractionsFile(abstractionsFile), enrichments, runFacts };
    this.writeTextOfTheJudge = writeTextOfTheJudge;
    const run = readFactsOfTheRun(this.givenOfTheRun);
    this.shownLines = run.shownLines;
    this.changedLines = new ChangedLinesText(run.isWhollyNew ? readTheChangedLinesOfTheFiles(enrichments) : run.changedLines.changedLinesByPathMap);
    this.givenInput = findGivenInput(runFacts, runFolder);
    this.calledJudgeCalls = new CalledJudgeCalls(this.givenOfTheRun);
    this.calledUnchangedBodies = new CalledUnchangedBodies(run.repository, readStoredCodeGraphIfPresent(path.join(runFolder, CODE_GRAPH_FILE), {}).abstractions);

    const { groups, coveredPaths } = groupTheFindingsOfTheRun(resultsOfTheRun, this.givenOfTheRun);
    this.groups = groups.filter(group => !isSettledByTheScript(group));
    this.coveredPaths = coveredPaths;
    this.groupByFindingIdMap = new Map(this.groups.flatMap(group => group.findings.map(finding => [finding.id, group])));
    this.findingByIdMap = new Map(this.groups.flatMap(group => group.findings.map(finding => [finding.id, finding])));
    this.coveredPathByIdMap = new Map(coveredPaths.map(coveredPath => [coveredPath.id, coveredPath]));
    this.questionCalls = this.splitTheQuestionsIntoCalls();
  }

  get answerLines() {
    return readAnswerLinesOfTheRun(this.givenOfTheRun, this.shownLines);
  }

  findFinding(id) {
    return this.findingByIdMap.get(id);
  }

  findCoveredPath(id) {
    return this.coveredPathByIdMap.get(id);
  }

  findGroupOf(findingId) {
    return this.groupByFindingIdMap.get(findingId);
  }

  readNumber(resultId) {
    return (this.findFinding(resultId) ?? this.findCoveredPath(resultId))?.number;
  }

  // The verifier reads the refuted findings in the order of their group, and after them the questions that an answer proved.
  compareInTheOrderOfTheVerifier(leftId, rightId) {
    const rank = id => (this.findFinding(id) !== undefined && isAConsideration(this.findFinding(id)) ? 1 : 0);
    return rank(leftId) - rank(rightId) || this.readNumber(leftId) - this.readNumber(rightId);
  }

  // A question with no input to search is read by no agent.
  isAskedAsAQuestion(finding) {
    return this.givenInput !== null && isAskedOfTheAnswerFinder(finding);
  }

  isOpenToTheRefuter(finding) {
    return isReadByTheRefuter(finding) || this.isAskedAsAQuestion(finding);
  }

  // The questions of 1 wave of verifier lists stay together, file by file. A covered path takes the room of 1 refuter call.
  splitTheQuestionsIntoCalls() {
    const lists = [...this.groups.filter(({ findings }) => findings.some(finding => this.isOpenToTheRefuter(finding))), ...this.coveredPaths];
    const countRefuterCalls = ({ findings }) => (findings === undefined ? 1 : findings.filter(finding => this.isOpenToTheRefuter(finding)).length);
    return splitIntoVerifyWaves(lists, countRefuterCalls)
      .flatMap(wave => splitQuestionsOfAWave(wave.flatMap(list => (list.findings ?? []).filter(finding => this.isAskedAsAQuestion(finding))), this.givenInput));
  }

  writeQuestionFile(findingIds) {
    const questions = findingIds.map(id => this.findFinding(id)).sort((left, right) => left.number - right.number);
    return buildQuestionFileText(this.givenInput, questions);
  }

  listDocumentPathsOf(findings) {
    return (this.givenInput?.documents ?? [])
      .filter(document => findings.some(finding => finding.file === document))
      .map(document => joinFilesystemPath(this.givenInput.target, document));
  }

  readJudgeCall(judgeCallId) {
    return this.givenOfTheRun.runFacts.judgeCalls.find(({ id }) => id === judgeCallId);
  }

  // The file of a judge is written beside the message under the hash of its text, so it stands at the path that the judge was given.
  readFileOfTheJudge(judgeCall, given) {
    const target = new TargetAbstractionIds(judgeCall.target.ids);
    const text = this.writeTextOfTheJudge(target, judgeCall, { ...given, ...this.givenOfTheRun, target });
    return { path: given.writeFileBeside(text), text };
  }

  listFilesOfCalledBodies(findings) {
    return this.calledUnchangedBodies.listCodeUnderReviewFilesAtThePlacesOf(findings, finding => this.calledJudgeCalls.listBodyPlacesOf(finding));
  }

  writeRefuterFile(findingId, given) {
    const finding = this.findFinding(findingId);
    if (finding === undefined || !this.isOpenToTheRefuter(finding)) return undefined;

    return buildRefuteFileText({
      finding,
      group: new GroupBlock(this.findGroupOf(findingId), this),
      judgeType: finding.judgeType,
      rules: readCheckRules(finding.judgeType, [finding.checkId]),
      verifierReviewConventions: readVerifierReviewConventions([finding.checkId]),
      documentPaths: this.listDocumentPathsOf([finding]),
      codeUnderReviewFile: this.readFileOfTheJudge(this.readJudgeCall(finding.judgeCallId), given),
      calledUnchangedBodyFiles: this.listFilesOfCalledBodies([finding]),
    });
  }

  writeCoveredPathFile({ id }, given) {
    const covered = this.findCoveredPath(id);
    return buildCoveredPathFileText({
      covered,
      judgeType: covered.judgeType,
      rules: readCheckRules(covered.judgeType, [covered.checkId]),
      codeUnderReviewFile: this.readFileOfTheJudge(this.readJudgeCall(covered.judgeCallId), given),
    });
  }

  writeVerifierFile(group, given) {
    const { findings } = group;
    if (!findings.some(finding => this.isOpenToTheRefuter(finding))) return undefined;

    const ownCalls = findings.map(finding => this.readJudgeCall(finding.judgeCallId));
    const calledCalls = findings.flatMap(finding => this.calledJudgeCalls.listCalledBy(finding));
    const checkIdsByJudgeTypeMap = Map.groupBy(findings, finding => finding.judgeType);
    return buildVerifyFileText({
      group: new GroupBlock(group, this),
      findings,
      rulesByJudgeType: Object.fromEntries([...checkIdsByJudgeTypeMap].map(([judgeType, ofTheJudge]) => [judgeType, readCheckRules(judgeType, [...new Set(ofTheJudge.map(finding => finding.checkId))])])),
      documentPaths: this.listDocumentPathsOf(findings),
      codeUnderReviewFiles: [...new Set([...ownCalls, ...calledCalls])].map(judgeCall => this.readFileOfTheJudge(judgeCall, given)).concat(this.listFilesOfCalledBodies(findings)),
    });
  }
}
