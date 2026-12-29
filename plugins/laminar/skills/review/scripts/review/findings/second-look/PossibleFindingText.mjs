import { readLead } from "../../../checks/CheckWords.mjs";
import { formatScaleWord } from "../groups/DocumentSection.mjs";
import { formatBelongingAnswerLines, listBelongingAnswers } from "./GroupBlock.mjs";

const LABEL_BY_FIELD = Object.freeze([
  ["field", "Field"],
  ["decision", "Decision"],
  ["summary", "Claim"],
  ["prediction", "Prediction"],
  ["found", "Found"],
  ["fact", "Fact"],
  ["consider", "To consider"],
  ["confidence", "Confidence"],
  ["whatWouldConfirm", "To confirm"],
]);

const SAME_DECISION_MARK = " · same decision";

const formatLinesOfAPlace = place => (place.lines ? place.lines.join(", ") : place.line);

const formatPlace = place => `- ${place.file}:${formatLinesOfAPlace(place)}${place.text ? ` · ${place.text}` : ""}${place.sameDecision ? SAME_DECISION_MARK : ""}`;

const formatFieldLines = (finding, leftOutFields) => LABEL_BY_FIELD
  .filter(([field]) => finding[field] && !leftOutFields.includes(field))
  .map(([field, label]) => `${label}: ${finding[field]}`);

const formatAlsoInLines = finding => {
  const alsoIn = [...(finding.places ?? []), ...(finding.alsoAt ?? [])];
  return alsoIn.length ? ["Also in:", ...alsoIn.map(formatPlace)] : [];
};

export const formatFindingLines = (finding, group, leftOutFields = []) => [
  `Finding: ${finding.shownName} · ${formatScaleWord(finding)}`,
  `Check: ${finding.checkId} · ${readLead(finding.checkId)}`,
  ...formatFieldLines(finding, leftOutFields),
  ...formatBelongingAnswerLines(listBelongingAnswers(finding)),
  "Places:",
  ...finding.citedLines.map(formatPlace),
  ...formatAlsoInLines(finding),
  ...(group.changedLines ? [`Changed lines: ${group.changedLines}`] : []),
];

export const formatRulesBlock = (judgeType, rules) => `Rules: ${judgeType}\n\n${rules}`;

export const formatCodeUnderReviewBlock = codeUnderReviewFile => `Code under review: ${codeUnderReviewFile.path}\n\n${codeUnderReviewFile.text}`;
