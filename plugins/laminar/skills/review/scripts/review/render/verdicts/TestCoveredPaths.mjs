import { Scale } from "../../../abstractions/Abstraction.mjs";
import { CHECKS_BY_ID_MAP } from "../../../checks/CheckCatalog.mjs";
import { VerdictRuling } from "../../../results/Verdict.mjs";
import { readTheNeededTestCeiling } from "../../findings/marks/ConfidenceLimits.mjs";
import { readRuling } from "./SettledFindings.mjs";
import { NOT_VERIFIED_STAGES } from "./SecondLookOfTheRun.mjs";

const NO_SECOND_READ = Object.freeze({ attempt: undefined, rulingOfTheVerifier: "", notVerified: "" });

const INTEGRATION_TEST_NEEDED = CHECKS_BY_ID_MAP.CD4.id;

const readTheStageNotVerified = (covered, attempt, secondLook) => {
  const stage = secondLook.findStageNotTaken(covered);
  if (stage !== undefined) return stage;
  if (attempt?.isRefuted) return NOT_VERIFIED_STAGES.VERIFIER;
  return attempt ? "" : NOT_VERIFIED_STAGES.REFUTER;
};

const readTheSecondRead = (covered, secondLook) => {
  const attempt = secondLook.findAttemptOn(covered);
  const verdict = secondLook.findVerdictOn(covered);
  if (verdict && attempt?.isRefuted) return { ...NO_SECOND_READ, attempt, rulingOfTheVerifier: readRuling(verdict) === VerdictRuling.REJECT ? VerdictRuling.REJECT : VerdictRuling.KEEP, fact: verdict.fact || "" };
  return { ...NO_SECOND_READ, attempt, notVerified: readTheStageNotVerified(covered, attempt, secondLook) };
};

const readScale = shownName => (shownName.includes("#") ? Scale.METHOD : Scale.CLASS);

const formatNamedTest = test => (test.shownName ? `\`${test.shownName}\`` : "the test the judge named");

const createFindingOfTheRejectedPath = (covered, confidence) => {
  const { file, line, shownName, test } = covered;
  return {
    id: covered.id,
    judgeCallId: covered.judgeCallId,
    checkId: INTEGRATION_TEST_NEEDED,
    judgeType: covered.judgeType,
    shownName,
    scale: readScale(shownName),
    isTest: false,
    file,
    line,
    entry: { file, line, shownName },
    outcome: covered.outcome,
    summary: covered.fact,
    citedLines: covered.citedLines,
    confidence,
    whatWouldConfirm: `the requirement behind this outcome, because the verifier found that ${formatNamedTest(test)} does not run this path`,
    coveredClaimRejected: test,
  };
};

// A covered path that the verifier rejects is a path with no test, so it is shown as a finding.
export class TestCoveredPaths {
  constructor(coveredPaths, secondLook, run) {
    const ruled = coveredPaths.map(covered => ({ ...covered, ...readTheSecondRead(covered, secondLook) }));
    const isRejected = ({ rulingOfTheVerifier }) => rulingOfTheVerifier === VerdictRuling.REJECT;
    this.keptCoveredPaths = ruled.filter(covered => !isRejected(covered));
    this.rejectedCoveredPaths = ruled.filter(isRejected);
    this.pathsToTest = this.rejectedCoveredPaths.map(covered => ({ id: covered.id, isRejectedPath: true, findings: [createFindingOfTheRejectedPath(covered, readTheNeededTestCeiling(run))] }));
  }
}
