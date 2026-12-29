import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { readAbstractionsWithTheirEnrichments } from "../../run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { SlotName } from "../../checks/Slots.mjs";
import { CHANGE_MODES } from "../../code/index.mjs";
import { readJsonFileIfPresent } from "../../files/jsonFile.mjs";
import { resolveAbsolutePath } from "../../files/paths.mjs";
import { readRunFacts } from "../../run-files/RunFactsFile.mjs";
import { AnswersOfTheJudges } from "../findings/AnswersOfTheJudges.mjs";
import { listChangedFiles, readFactsOfTheRun } from "../findings/FactsOfTheRun.mjs";
import { groupTheFindingsOfTheRun } from "../findings/FindingsOfTheRun.mjs";
import { createSweep, formatSweepWords, moveTheChecksWithAFinding } from "../findings/groups/Sweep.mjs";
import { JudgedCode } from "../findings/JudgedCode.mjs";
import { readAnswerLinesOfTheRun } from "../findings/lines/AnswerLines.mjs";
import { listMatchingKeyPlaces } from "../findings/SearchedWords.mjs";
import { COST_PLAN_FILE, FULL_COST_PLAN_FILE } from "../judges/cost/CostPlan.mjs";
import { SCREEN_OF_THE_IO_RULES } from "../judges/IoRuleScreen.mjs";
import { ChangeKindsOfTheReport } from "./reports/ChangeKindsOfTheReport.mjs";
import { buildEvidenceReport } from "./reports/EvidenceReport.mjs";
import { buildReaderReport } from "./reports/ReaderReport.mjs";
import { buildSarifReport } from "./reports/SarifReport.mjs";
import { formatChangeSummary } from "./sections/ChangeSummary.mjs";
import { DocumentRunWords } from "./sections/DocumentRunWords.mjs";
import { createIoEndsSection } from "./sections/IoEndsSection.mjs";
import { countEntryBoundaries } from "./sections/EntryBoundaryCounts.mjs";
import { EXISTING_CODE } from "./sections/ItemText.mjs";
import { countTheLineCheck } from "./sections/LineCheckOfTheRun.mjs";
import { createScope, formatAcrossApplicationsLine, formatScopeLine } from "./sections/ScopeLine.mjs";
import { writeTheUnknownEndMethods } from "./sections/UnknownEndMethodsFile.mjs";
import { applyTheDecidedReview } from "./verdicts/DecidedReviewOfTheRun.mjs";
import { addTheAnswers } from "./verdicts/AnsweredQuestions.mjs";
import { readDroppedVerdicts } from "./verdicts/DroppedVerdicts.mjs";
import { SecondLookOfTheRun } from "./verdicts/SecondLookOfTheRun.mjs";
import { SettledFindings } from "./verdicts/SettledFindings.mjs";
import { TestCoveredPaths } from "./verdicts/TestCoveredPaths.mjs";

const PLUGIN_MANIFEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..", ".claude-plugin", "plugin.json");

const UNKNOWN_VERSION = "unknown";

const readVersionOfThePlugin = () => readJsonFileIfPresent(PLUGIN_MANIFEST, {}).version ?? UNKNOWN_VERSION;

const WORD_BY_MODE_MAP = new Map([[CHANGE_MODES.PATCH, "patch"], [CHANGE_MODES.SHAPE, "shape"]]);

const REPOSITORY_WORD = "repository";

// The rules that the I/O screen of this run wrote stand in no file of the run, only in the answers of its calls.
function addTheIoRules(enrichments, { slotCalls = [] }) {
  const [endCalls, uncoveredGroups] = slotCalls.filter(({ slot }) => slot === SlotName.PREPARE).map(({ answer }) => answer ?? undefined);
  const withTheRules = enrichments.createFileWithTheChanged(enrichment => enrichment);
  SCREEN_OF_THE_IO_RULES.createEnrichments({ endCalls, uncoveredGroups }).forEach(enrichment => withTheRules.addEnrichment(enrichment));
  return withTheRules;
}

function readGiven(runFolder, results) {
  const abstractionsFile = readAbstractionsWithTheirEnrichments(runFolder);
  return { runFolder: resolveAbsolutePath(runFolder), abstractionsFile: new AbstractionsFile(abstractionsFile), enrichments: addTheIoRules(abstractionsFile.enrichments, results), runFacts: readRunFacts(runFolder) };
}

const createMatchingKeyPlacesReader = given => {
  const judgeCallByIdMap = new Map(given.runFacts.judgeCalls.map(judgeCall => [judgeCall.id, judgeCall]));
  return judgeCallId => (judgeCallByIdMap.has(judgeCallId) ? listMatchingKeyPlaces(new JudgedCode(judgeCallByIdMap.get(judgeCallId), given)) : []);
};

const countLinesNotInTheCode = groups => groups.flatMap(({ findings }) => findings).reduce((total, { linesNotInTheCode = [] }) => total + linesNotInTheCode.length, 0);

const formatWhereCounted = (count, words) => (count ? `, ${count} ${words}` : "");

const NO_DECIDED_REVIEW = Object.freeze({ decided: null, related: null, notes: Object.freeze([]) });

const formatDecidedWords = decided => {
  if (decided === null) return "";
  return `, ${decided.decided.length} decided by the design${decided.holdsALinesFingerprint ? `, ${decided.changedSince.length} decided but changed since` : ""}`;
};

const countTheDecided = decided => {
  if (decided === null) return {};
  return { decided: decided.decided.length, ...(decided.holdsALinesFingerprint ? { decidedChangedSince: decided.changedSince.length } : {}) };
};

class ReportOfTheReview {
  constructor(given, results, { decidedReviewFile, reviewedRevisions } = {}) {
    this.given = given;
    this.run = readFactsOfTheRun(given);
    this.version = readVersionOfThePlugin();
    this.documentRun = DocumentRunWords.readFrom(given);
    this.changeKinds = new ChangeKindsOfTheReport(this.run.publicChangeKinds, given.abstractionsFile, given.runFacts.mode);
    this.settleTheFindings(results);
    this.decidedReview = decidedReviewFile === undefined ? NO_DECIDED_REVIEW : applyTheDecidedReview(this.settled, given, { decidedReviewFile, reviewedRevisions, changeKinds: this.changeKinds });
    this.countWhatTheJudgesAnswered(results);
    this.entryBoundaryCounts = countEntryBoundaries(given);
    this.scope = createScope(given.runFacts, { costPlan: this.readPlan(COST_PLAN_FILE), fullCostPlan: this.readPlan(FULL_COST_PLAN_FILE), leftOutCountByScaleMap: this.settled.countLeftOutByScale() });
    this.banner = this.formatBanner();
  }

  settleTheFindings(results) {
    const { runFacts } = this.given;
    const secondLook = new SecondLookOfTheRun(results);
    this.found = groupTheFindingsOfTheRun(results, this.given);
    this.covered = new TestCoveredPaths(this.found.coveredPaths, secondLook, { mode: runFacts.mode });
    const groups = addTheAnswers(this.found.groups, results, readAnswerLinesOfTheRun(this.given, this.run.shownLines));
    this.settled = new SettledFindings([...groups, ...this.covered.pathsToTest], secondLook, { matchingKeyPlacesOf: createMatchingKeyPlacesReader(this.given), scalesAskedFor: runFacts.filter.scales });
    this.droppedVerdicts = readDroppedVerdicts(secondLook.droppedVerdicts, this.found);
  }

  countWhatTheJudgesAnswered(results) {
    const answers = new AnswersOfTheJudges(results, this.given);
    this.lineCheck = countTheLineCheck(answers.listCheckedAnswers(), [...this.found.foldedIntoTheScript, ...this.found.foldedIntoAUse, ...this.found.leftOutByTheProject]);
    const findings = [...this.found.groups.flatMap(group => group.findings), ...this.found.leftOutByTheProject];
    const sweep = createSweep(this.given, this.found.foundByTheScript, answers.listClosedChecks(), findings);
    this.sweep = moveTheChecksWithAFinding(sweep, this.covered.pathsToTest.flatMap(group => group.findings));
  }

  readPlan(fileName) {
    return readJsonFileIfPresent(path.join(this.given.runFolder, fileName), null);
  }

  readModeWord() {
    return this.documentRun ? this.documentRun.readModeWord() : WORD_BY_MODE_MAP.get(this.given.runFacts.mode) ?? REPOSITORY_WORD;
  }

  formatBanner() {
    const { modeReason, counts, judgeCalls } = this.given.runFacts;
    const { settled } = this;
    const confidence = settled.countByConfidence();
    return [
      "**Run**",
      `${this.readModeWord()} mode, ${modeReason || "no reason recorded"}`,
      `${counts.files} file(s), ${counts.abstractions} abstraction(s)`,
      `${judgeCalls.length} abstraction(s) under review, ${formatSweepWords(this.sweep)}`,
      `findings: ${settled.kept.length} kept (${confidence.high} high, ${confidence.moderate} moderate, ${confidence.low} low), ${settled.considered.length} to consider (${settled.countConsideredInExistingCode()} in ${EXISTING_CODE}), ${settled.rejected.length} rejected${formatWhereCounted(settled.answered.length, "answered by the input")}${formatDecidedWords(this.decidedReview.decided)}, ${settled.notVerified.length} not verified, ${this.lineCheck.dropped.length} dropped by the line check${formatWhereCounted(countLinesNotInTheCode(this.found.groups), "named line(s) not in the code")}${formatWhereCounted(this.lineCheck.repairedCount, "repaired from the numbering of the code under review")}`,
      `run folder: ${this.given.runFolder}`,
    ].join(" · ");
  }

  createTextByFileMap() {
    const { excluded, leftOutFiles = [], notAnswered = [] } = this.given.runFacts;
    const { settled } = this;
    const { decided, related } = this.decidedReview;
    const shared = {
      decided,
      related,
      banner: this.banner,
      scopeLine: formatScopeLine(this.scope),
      acrossApplicationsLine: formatAcrossApplicationsLine(this.entryBoundaryCounts),
      changeSummary: this.documentRun ? this.documentRun.formatSummary() : formatChangeSummary(this.given, listChangedFiles(this.given.runFolder)),
      settled,
      covered: this.covered.keptCoveredPaths,
      leftOutFiles,
      documentRun: this.documentRun,
    };
    return new Map([
      ["review.md", buildReaderReport({ ...shared, checkCount: this.sweep.selected, unansweredCheckCount: this.sweep.failedChecks.length + this.sweep.notJudgedChecks.length })],
      ["review-evidence.md", buildEvidenceReport({
        ...shared,
        rejectedCoveredPaths: this.covered.rejectedCoveredPaths,
        droppedVerdicts: this.droppedVerdicts,
        dropped: this.lineCheck.dropped,
        leftOutByTheProject: this.found.leftOutByTheProject,
        excluded,
        sweep: this.sweep,
        notAnswered,
        ioEndsSection: this.documentRun ? "" : createIoEndsSection(this.given),
      })],
      ["review.sarif", buildSarifReport({ kept: settled.kept, considered: settled.considered, version: this.version, scope: this.scope, entryBoundaryCounts: this.entryBoundaryCounts, changeKinds: this.changeKinds, decided: decided ? decided.listMarks() : [], related })],
    ]);
  }

  // A finding whose decision names a check that its call did not ask stands in no report file, so the command says how many there are.
  listNotesOnTheFindings() {
    const count = this.lineCheck.filedUnderAnotherCheckCount;
    return count > 0 ? [`results: ${count} dropped as filed under a check their call did not answer`] : [];
  }

  count() {
    const { kept, items, considered, considerations, rejected, answered, notVerified } = this.settled;
    return {
      kept: kept.length,
      items: items.length,
      considered: considered.length,
      considerations: considerations.length,
      rejected: rejected.length,
      ...(answered.length ? { answered: answered.length } : {}),
      notVerified: notVerified.length,
      unmatchedVerdicts: this.droppedVerdicts.length,
      ...countTheDecided(this.decidedReview.decided),
    };
  }
}

// Writes review.md, review-evidence.md and review.sarif from results.json and the files of the run, and gives { lines, files, counts, banner }.
// - decidedReviewFile: the decided-review.json of an earlier run, or undefined;
// - reviewedRevisions: { repository, revisions }, which says where the code of an earlier decision is looked for, or undefined.
export function writeReportOfTheReview(runFolder, { results, decidedReviewFile, reviewedRevisions }) {
  const given = readGiven(runFolder, results);
  const report = new ReportOfTheReview(given, results, { decidedReviewFile, reviewedRevisions });
  const textByFileMap = report.createTextByFileMap();
  for (const [fileName, text] of textByFileMap) fs.writeFileSync(path.join(runFolder, fileName), text);
  const filesOfTheIo = report.documentRun ? [] : writeTheUnknownEndMethods(given);
  const reportFiles = [...textByFileMap.keys()];
  return { lines: [report.banner, ...report.listNotesOnTheFindings(), ...report.decidedReview.notes, `results: ${reportFiles.slice(0, -1).join(", ")} and ${reportFiles.at(-1)} written to ${given.runFolder}`], files: [...reportFiles, ...filesOfTheIo], counts: report.count(), banner: report.banner };
}
