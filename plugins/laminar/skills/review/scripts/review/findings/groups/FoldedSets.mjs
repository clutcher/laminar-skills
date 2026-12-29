import { Scale } from "../../../abstractions/Abstraction.mjs";
import { CHECKS_BY_ID_MAP } from "../../../checks/CheckCatalog.mjs";
import { LISTED_FILE_LINE_NUMBER } from "../lines/LineCheck.mjs";
import { stripLeadingDotSlash } from "../names/PlaceKeys.mjs";

const THE_LOWEST_CONFIDENCE = "low";

const isExcludeIllegalStates = finding => finding.checkId === CHECKS_BY_ID_MAP.CP1.id;

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const namesTheWordIn = (text, word) => new RegExp(`(^|[^A-Za-z0-9_])${escapeForAPattern(word)}([^A-Za-z0-9_]|$)`).test(String(text || ""));

const isEvidence = ({ field }) => field === "evidence";

// Every place that the judge wrote as evidence, also one that the line check did not find in the code.
const listEvidence = finding => [...(finding.evidenceAsNamed ?? finding.citedLines.filter(isEvidence)), ...(finding.linesNotInTheCode ?? []).filter(isEvidence)];

const isInTheFileOfTheSet = ({ file }, set) => stripLeadingDotSlash(file) === set.file;

const isOnALineOfTheSet = ({ line }, set) => !set.ownLines || (line >= set.ownLines.from && line <= set.ownLines.to);

const namesNoLine = ({ line }) => line === LISTED_FILE_LINE_NUMBER;

const isInsideTheSet = (named, set) => isInTheFileOfTheSet(named, set) && (namesNoLine(named) || isOnALineOfTheSet(named, set));

const isOutsideTheSet = (named, set) => !isInTheFileOfTheSet(named, set) || namesNoLine(named) || !isOnALineOfTheSet(named, set);

const restsOnlyOnItsOwnCases = set => listEvidence(set).length > 0 && listEvidence(set).every(named => isInsideTheSet(named, set));

const isASpeculativeSetFinding = finding => finding.scale === Scale.CLASS && isExcludeIllegalStates(finding) && finding.confidence === THE_LOWEST_CONFIDENCE && restsOnlyOnItsOwnCases(finding);

const namesTheSetAtAUse = (finding, set) => namesTheWordIn(finding.established, set.name)
  && listEvidence(finding).length > 0 && listEvidence(finding).every(named => isOutsideTheSet(named, set));

// A finding with low confidence on the cases of a set alone says nothing more where another finding names the set at a use.
export function splitSetsFoldedIntoAUse(findings) {
  const speculative = findings.filter(isASpeculativeSetFinding);
  const useFindings = findings.filter(finding => isExcludeIllegalStates(finding) && !speculative.includes(finding));
  const isFolded = finding => speculative.includes(finding) && useFindings.some(useFinding => useFinding.judgeCallId !== finding.judgeCallId && namesTheSetAtAUse(useFinding, finding));
  return { kept: findings.filter(finding => !isFolded(finding)), folded: findings.filter(isFolded) };
}
