import { CHANGE_MODES } from "../../../code/index.mjs";
import { DecidedResults, formatStaysDecidedLine, isDecidedWhateverTheCodeBecomes, readDecidedReviewFile, readTheLinesOfTheWriters } from "./DecidedResults.mjs";
import { LinesFingerprintsOfTheRun } from "./LinesFingerprint.mjs";
import { findWhyThePlanBaseLiesOutsideTheRevisions } from "./PlanBaseOfTheRevisions.mjs";
import { readClassOfTreeKeyMap, RelatedDecisions } from "./RelatedDecisions.mjs";

const listOpenFindings = settled => [...settled.kept, ...settled.considered];

// Without reviewed revisions, such as a review of uncommitted files, the calling session vouches for the plan base, and the file applies as given.
const findWhyItIsNotApplied = (decidedReview, reviewedRevisions) => (reviewedRevisions
  ? findWhyThePlanBaseLiesOutsideTheRevisions(reviewedRevisions.repository, reviewedRevisions.revisions, decidedReview.baseCommit)
  : "");

// 1 line for each decision that marked a result and that nothing guards, so the person who runs the review sees it beside the report.
const listNotesOfTheDecisions = decided => [...new Set(decided.decided.filter(isDecidedWhateverTheCodeBecomes).map(mark => formatStaysDecidedLine(mark.decision)))];

// Moves the findings that the decisions of a user hold out of the settled findings, and gives { decided, related, notes }: the decided results, the decisions that relate to a finding still open, and the lines for the person who runs the review.
// - given: { abstractionsFile, enrichments, runFacts };
// - reviewedRevisions: { repository, revisions } or undefined.
export function applyTheDecidedReview(settled, given, { decidedReviewFile, reviewedRevisions, changeKinds }) {
  const decidedReview = readDecidedReviewFile(decidedReviewFile);
  const isAShapeRun = given.runFacts.mode === CHANGE_MODES.SHAPE;
  const decided = new DecidedResults(decidedReview, listOpenFindings(settled), changeKinds, {
    notAppliedReason: findWhyItIsNotApplied(decidedReview, reviewedRevisions),
    linesFingerprints: LinesFingerprintsOfTheRun.createFromTheRun(given),
    written: readTheLinesOfTheWriters(decidedReview),
    isAShapeRun,
  });
  settled.moveOutTheDecided(decided.listDecidedFindings());
  if (isAShapeRun) settled.moveToConsiderTheJudgedUnchanged(decidedReview.judgedUnchanged);
  return { decided, related: new RelatedDecisions(decided.appliedDecisions, listOpenFindings(settled), readClassOfTreeKeyMap(given)), notes: listNotesOfTheDecisions(decided) };
}
