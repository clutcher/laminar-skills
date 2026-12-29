import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";
import { NO_CHANGE_KINDS } from "./settled-findings-fixture.mjs";

const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { SecondLookOfTheRun } = await import(path.join(scripts, "review/render/verdicts/SecondLookOfTheRun.mjs"));
const { TestCoveredPaths } = await import(path.join(scripts, "review/render/verdicts/TestCoveredPaths.mjs"));
const { readDroppedVerdicts } = await import(path.join(scripts, "review/render/verdicts/DroppedVerdicts.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildEvidenceReport } = await import(path.join(scripts, "review/render/reports/EvidenceReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));

const NO_CHECK_OF_THE_SWEEP = Object.freeze({ noFindingByAJudgeChecks: [], noFindingByTheScreenChecks: [], failedChecks: [], notJudgedChecks: [] });

// The 3 reports of findings and covered paths that are given as they stand after the judges. secondLook holds the lists of results.json: refutationAttempts, verdicts, missingLooks and droppedVerdicts.
export function writeTheReports({ groups = [], coveredPaths = [], secondLook = {}, mode = "REPOSITORY" }) {
  const looks = new SecondLookOfTheRun(secondLook);
  const covered = new TestCoveredPaths(coveredPaths, looks, { mode });
  const settled = new SettledFindings([...groups, ...covered.pathsToTest], looks, { matchingKeyPlacesOf: () => [] });
  const shared = { banner: "**Run**", changeSummary: "The change created class `ShipmentPricing`.", settled, covered: covered.keptCoveredPaths, leftOutFiles: [] };
  return {
    settled,
    review: buildReaderReport(shared),
    evidence: buildEvidenceReport({ ...shared, rejectedCoveredPaths: covered.rejectedCoveredPaths, droppedVerdicts: readDroppedVerdicts(looks.droppedVerdicts, { groups, coveredPaths }), dropped: [], excluded: [], sweep: NO_CHECK_OF_THE_SWEEP, notAnswered: [], ioEndsSection: "" }),
    sarif: JSON.parse(buildSarifReport({ kept: settled.kept, considered: settled.considered, version: "0.0.0", changeKinds: NO_CHANGE_KINDS })),
  };
}
