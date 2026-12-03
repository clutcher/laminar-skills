import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VerifyReturns } from "./verdicts/VerifyReturns.mjs";
import { addTheFindingsToTheSweep, formatSweepWords } from "../merge/draft/Sweep.mjs";
import { SettledFindings } from "./verdicts/SettledFindings.mjs";
import { DecidedResults, readDecidedReviewFile, readTheLinesOfTheWriters } from "./verdicts/DecidedResults.mjs";
import { LinesFingerprintsOfTheRun } from "./verdicts/LinesFingerprint.mjs";
import { RelatedDecisions, readClassOfTreeKeyMap } from "./verdicts/RelatedDecisions.mjs";
import { findWhyThePlanBaseLiesOutsideTheRevisions } from "./verdicts/PlanBaseOfTheRevisions.mjs";
import { TestCoveredPaths } from "./verdicts/TestCoveredPaths.mjs";
import { buildReaderReport } from "./reports/ReaderReport.mjs";
import { buildEvidenceReport } from "./reports/EvidenceReport.mjs";
import { buildSarifReport } from "./reports/SarifReport.mjs";
import { ChangeKindsOfTheReport } from "./reports/ChangeKindsOfTheReport.mjs";
import { formatChangeSummary } from "./sections/ChangeSummary.mjs";
import { findAcrossApplicationsCounts, formatAcrossApplicationsLine, formatScopeLine, buildScope } from "./sections/ScopeLine.mjs";
import { EXISTING_CODE } from "./sections/ItemText.mjs";
import { resolveAbsolutePath } from "../../files/paths.mjs";
import { CHANGE_MODES } from "../../code/index.mjs";
import { COST_PLAN_FILE, FULL_COST_PLAN_FILE } from "../prepare/agents/CostPlan.mjs";
import { REVIEW_ABSTRACTIONS_FILE } from "../prepare/PrepareStep.mjs";
import { IO_UNKNOWN_FILE } from "../prepare/io/IoReachText.mjs";
import { readJsonFile, readJsonFileIfPresent } from "../../files/jsonFile.mjs";
import { isSettledByTheScript } from "../merge/filing/ScriptSettled.mjs";

const PLUGIN_MANIFEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..", ".claude-plugin", "plugin.json");

const readVersionOfThePlugin = () => {
  try { return JSON.parse(fs.readFileSync(PLUGIN_MANIFEST, "utf8")).version; }
  catch { return "unknown"; }
};

const numberThePossibleFindings = groups => {
  let number = 0;
  return (groups || []).map(group => isSettledByTheScript(group) ? group : ({
    ...group,
    possibleFindings: group.possibleFindings.map(finding => {
      number += 1;
      return finding.number ? finding : { ...finding, number };
    }),
  }));
};

const isAPatchReview = reviewed => String(reviewed.mode || "").toUpperCase() === CHANGE_MODES.PATCH;

const isAShapeRun = reviewed => String(reviewed.mode || "").toUpperCase() === CHANGE_MODES.SHAPE;

const MODE_WORDS = Object.freeze({ [CHANGE_MODES.PATCH]: "patch", [CHANGE_MODES.SHAPE]: "shape" });

const readModeWord = reviewed => MODE_WORDS[String(reviewed.mode || "").toUpperCase()] || "repository";

const formatTargetLine = reviewed => `${readModeWord(reviewed)} mode, ${reviewed.modeReason || "no reason recorded"}`;

const formatRepairedWord = repaired => repaired.length ? `, ${repaired.length} repaired from the numbering of the code under review` : "";

const formatDroppedWithNoCodeUnderReviewWord = counts => (counts || {}).droppedWithNoCodeUnderReview ? `, ${counts.droppedWithNoCodeUnderReview} dropped as their code under review is not in prepare.json` : "";

const formatChangedSinceWord = decided => (decided.holdsALinesFingerprint ? `, ${decided.changedSince.length} decided but changed since` : "");

const formatDecidedWord = decided => (decided ? `, ${decided.decided.length} decided by the design${formatChangedSinceWord(decided)}` : "");

const formatLinesNotInTheCodeWord = counts => (counts || {}).linesNotInTheCode ? `, ${counts.linesNotInTheCode} named line(s) not in the code` : "";

// Without reviewed revisions, such as a review of uncommitted files, the calling session vouches for the plan base, and the render applies the file as given.
const findWhyTheDecidedReviewIsNotApplied = (decidedReview, reviewedRevisions) => (reviewedRevisions ? findWhyThePlanBaseLiesOutsideTheRevisions(reviewedRevisions.repository, reviewedRevisions.revisions, decidedReview.baseCommit) : "");

export class RenderStep {
  constructor(runFolder, verdictsFiles, decidedReviewFile = "", reviewedRevisions = null) {
    this.runFolder = runFolder;
    this.decidedReview = decidedReviewFile ? readDecidedReviewFile(decidedReviewFile) : null;
    this.decidedNotAppliedReason = this.decidedReview ? findWhyTheDecidedReviewIsNotApplied(this.decidedReview, reviewedRevisions) : "";
    this.reviewed = readJsonFile(path.join(runFolder, REVIEW_ABSTRACTIONS_FILE));
    this.prepared = readJsonFile(path.join(runFolder, "prepare.json"));
    this.acrossApplications = findAcrossApplicationsCounts(this.prepared);
    this.merged = readJsonFile(path.join(runFolder, "merge.json"));
    this.returns = VerifyReturns.readFrom(verdictsFiles);
  }

  run() {
    this.covered = new TestCoveredPaths(this.merged.coveredPaths, this.returns, { mode: this.prepared.mode });
    this.settled = new SettledFindings([...numberThePossibleFindings(this.merged.groups), ...this.covered.pathsToTest], this.returns, this.covered.listNumbers(), this.prepared.codeUnderReview || [], (this.prepared.filter || {}).scales || []);
    this.decided = this.decidedReview ? new DecidedResults(this.decidedReview, [...this.settled.kept, ...this.settled.considered], this.readTheChangeKinds(), { notAppliedReason: this.decidedNotAppliedReason, linesFingerprints: new LinesFingerprintsOfTheRun(this.prepared, this.reviewed), written: readTheLinesOfTheWriters(this.decidedReview), isAShapeRun: isAShapeRun(this.reviewed) }) : null;
    if (this.decided) this.settled.moveOutTheDecided(this.decided.listDecidedFindings());
    if (this.decidedReview && isAShapeRun(this.reviewed)) this.settled.moveToConsiderTheJudgedUnchanged(this.decidedReview.judgedUnchanged);
    this.related = this.decided ? new RelatedDecisions(this.decided.appliedDecisions, [...this.settled.kept, ...this.settled.considered], readClassOfTreeKeyMap(this.reviewed.abstractions)) : null;
    this.scope = buildScope(this.prepared, readJsonFileIfPresent(path.join(this.runFolder, COST_PLAN_FILE), null), readJsonFileIfPresent(path.join(this.runFolder, FULL_COST_PLAN_FILE), null), this.settled.countLeftOutByScale());
    this.sweep = addTheFindingsToTheSweep(this.merged.sweep, this.covered.pathsToTest.flatMap(group => group.possibleFindings));
    this.changeSummary = formatChangeSummary(this.reviewed);
    this.banner = this.formatBanner();
    return this;
  }

  formatBanner() {
    const counts = this.reviewed.counts || {};
    const prepared = this.prepared.counts || {};
    const sweep = this.sweep;
    const confidence = this.settled.countByConfidence();
    return `**Run** · ${formatTargetLine(this.reviewed)} · ${counts.files || 0} file(s), ${counts.abstractions || 0} abstraction(s) · ${prepared.codeUnderReview || 0} abstraction(s) under review, ${formatSweepWords(sweep)} · findings: ${this.settled.kept.length} kept (${confidence.high} high, ${confidence.moderate} moderate, ${confidence.low} low), ${this.settled.considered.length} to consider (${this.settled.countConsideredInExistingCode()} in ${EXISTING_CODE}), ${this.settled.rejected.length} rejected${formatDecidedWord(this.decided)}, ${this.settled.notVerified.length} not verified, ${(this.merged.dropped || []).length} dropped by the line check${formatDroppedWithNoCodeUnderReviewWord(this.merged.counts)}${formatLinesNotInTheCodeWord(this.merged.counts)}${formatRepairedWord(this.merged.repaired || [])} · run folder: ${resolveAbsolutePath(this.runFolder)}`;
  }

  readTheChangeKinds() {
    return new ChangeKindsOfTheReport({ publicChangeKinds: this.reviewed.publicChangeKinds, abstractions: this.reviewed.abstractions || [], codeUnderReview: this.prepared.codeUnderReview || [] });
  }

  readIo() {
    return {
      ends: this.prepared.ioEnds || [],
      ioScreen: this.merged.ioScreen || null,
      cachedRules: this.prepared.ioCachedRules || null,
      unknownFile: `${resolveAbsolutePath(this.runFolder)}/${IO_UNKNOWN_FILE}`,
      onlyThePatch: isAPatchReview(this.reviewed),
    };
  }

  writeTo() {
    const version = readVersionOfThePlugin();
    const shared = {
      banner: this.banner,
      scopeLine: formatScopeLine(this.scope),
      acrossApplicationsLine: formatAcrossApplicationsLine(this.acrossApplications),
      changeSummary: this.changeSummary,
      settled: this.settled,
      covered: this.covered.keptCoveredPaths,
      rejectedCoveredPaths: this.covered.rejectedCoveredPaths,
      dropped: this.merged.dropped || [],
      excluded: this.reviewed.excluded || [],
      decided: this.decided,
      related: this.related,
    };
    const files = {
      "review.md": buildReaderReport({ ...shared, leftOutFiles: this.reviewed.leftOutFiles || [] }),
      "review-evidence.md": buildEvidenceReport({ ...shared, droppedWithNoCodeUnderReview: this.merged.droppedWithNoCodeUnderReview || [], leftOutByTheProject: this.merged.leftOutByTheProject || [], sweep: this.sweep, notAnswered: this.prepared.notAnswered || [], leftOutFiles: this.reviewed.leftOutFiles || [], io: this.readIo() }),
      "review.sarif": buildSarifReport(this.settled.kept, version, this.scope, this.acrossApplications, this.settled.considered, this.readTheChangeKinds(), this.decided ? this.decided.listMarks() : [], this.related),
    };
    for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(this.runFolder, name), text);
    return {
      banner: this.banner,
      version,
      review: `${resolveAbsolutePath(this.runFolder)}/review.md`,
      reviewEvidence: `${resolveAbsolutePath(this.runFolder)}/review-evidence.md`,
      reviewSarif: `${resolveAbsolutePath(this.runFolder)}/review.sarif`,
      counts: {
        kept: this.settled.kept.length,
        items: this.settled.items.length,
        considered: this.settled.considered.length,
        considerations: this.settled.considerations.length,
        rejected: this.settled.rejected.length,
        notVerified: this.settled.notVerified.length,
        unmatchedVerdicts: this.settled.unmatchedVerdicts.length,
        ...(this.decided ? { decided: this.decided.decided.length } : {}),
        ...(this.decided && this.decided.holdsALinesFingerprint ? { decidedChangedSince: this.decided.changedSince.length } : {}),
      },
    };
  }
}
