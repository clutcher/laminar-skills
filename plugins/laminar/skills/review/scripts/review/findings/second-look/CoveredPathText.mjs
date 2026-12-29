import { readLead } from "../../../checks/CheckWords.mjs";

const formatNamedPlace = place => `${place.file}:${place.line}${place.shownName ? ` · ${place.shownName}` : ""}`;

const formatCitedLine = ({ file, line, text }) => `- ${file}:${line}${text ? ` · ${text}` : ""}`;

const formatCallingTests = ({ callingTestNames }) => (callingTestNames.length ? [`Called by tests: ${callingTestNames.join(", ")}`] : []);

export const formatCoveredPathLines = covered => [
  `Covered path: ${covered.number} · ${covered.checkId} · ${covered.shownName}`,
  `Check: ${covered.checkId} · ${readLead(covered.checkId)}`,
  `Entry: ${formatNamedPlace(covered)}`,
  `Test: ${formatNamedPlace(covered.test)}`,
  ...formatCallingTests(covered.test),
  `Outcome: ${covered.outcome}`,
  "Places:",
  ...covered.citedLines.map(formatCitedLine),
];
