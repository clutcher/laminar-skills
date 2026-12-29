import { FAILURES_OF_A_REVIEW_BY_FAILURE } from "../../analyse-abstractions/ChecksByFailure.mjs";
import { writeFindingsAndReport } from "../report/ReviewResult.mjs";
import { writeCheckResults } from "../results/CheckResults.mjs";
import { findStandingLines } from "../review/findings/lines/QuoteChecking.mjs";
import { readAbstractionsWithTheirEnrichments } from "../run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { asksByFailure } from "../run-files/RunFactsFile.mjs";
import { stopOnAChangedSource } from "../run-files/sources/SourceHashes.mjs";
import { readSourceTextByPathMap } from "../run-files/sources/SourceTexts.mjs";

export function writeResultsOfTheRun(runFolder, { enrichmentDeclarations, stageCosts, ...run }) {
  stopOnAChangedSource(runFolder);
  const abstractionsFile = readAbstractionsWithTheirEnrichments(runFolder, enrichmentDeclarations);
  const sourceTextByPathMap = readSourceTextByPathMap(runFolder, abstractionsFile);

  const content = writeCheckResults(runFolder, abstractionsFile, { ...run, findStandingLines });
  if (asksByFailure(run.runFacts)) {
    writeFindingsAndReport(runFolder, content, { checks: run.checks, failuresOfTheReview: FAILURES_OF_A_REVIEW_BY_FAILURE, abstractionsFile, sourceTextByPathMap, stageCosts });
  }
  return content;
}
