import { ABSTRACTION_KINDS } from "../../../code/index.mjs";
import { convertToText } from "./ReturnedValueText.mjs";
import { readLead, findCheckWords, findDirection, PRINCIPLES } from "../../../checks/CheckWords.mjs";
import { isRaisedByTheScript } from "../../findings/FindingsOfTheRun.mjs";
import { getScriptCheck } from "../../findings/ScriptChecks.mjs";
import { ENCLOSING_MARK, findIndexOfTheEnclosingMark, holdsAnEnclosingMark, METHOD_MARK } from "../../findings/names/EnclosingMark.mjs";
import { stripLeadingDotSlash } from "../../findings/names/PlaceKeys.mjs";
import { convertToScaleOfTheGraph } from "../../findings/names/ScalesOfTheGraph.mjs";
import { selectOwnFindings } from "./OwnFindings.mjs";
import { isAConsideration } from "../../findings/marks/Considerations.mjs";
import { formatScaleWord, listLinesOfTheFault } from "../../findings/groups/DocumentSection.mjs";
import { isProvedByAnAnswer, listProvingLines } from "../verdicts/AnsweredQuestions.mjs";

export const SUB_POINT_INDENT = "   ";

export const formatPhrase = text => {
  const trimmed = convertToText(text).trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
};

export const formatSentence = text => {
  const phrase = formatPhrase(text);
  return phrase && phrase.charAt(0).toUpperCase() + phrase.slice(1);
};

const formatKindWord = finding => {
  const scale = formatScaleWord(finding).toLowerCase();
  return scale ? scale.charAt(0).toUpperCase() + scale.slice(1) : "Abstraction";
};

const USED_BARE_IN = "used bare in";

const readUsingAbstraction = finding => finding.usedIn || "";

export const formatShownNameText = finding => {
  const usingAbstraction = readUsingAbstraction(finding);
  return usingAbstraction ? `${finding.shownName} ${USED_BARE_IN} ${usingAbstraction}` : String(finding.shownName || "");
};

export const formatQuotedShownName = finding => {
  const usingAbstraction = readUsingAbstraction(finding);
  return usingAbstraction ? `\`${finding.shownName}\` ${USED_BARE_IN} \`${usingAbstraction}\`` : `\`${finding.shownName}\``;
};

const readName = finding => {
  const shownName = finding.shownName || "";
  if (finding.isADocumentSection) return shownName;
  if (holdsAnEnclosingMark(shownName)) return shownName.slice(0, findIndexOfTheEnclosingMark(shownName));
  if (shownName.includes(METHOD_MARK)) return shownName.slice(shownName.indexOf(METHOD_MARK) + 1);
  return shownName;
};

const readEnclosingName = finding => {
  if (finding.enclosingName) return finding.enclosingName;
  const shownName = finding.shownName || "";
  if (holdsAnEnclosingMark(shownName)) return shownName.slice(findIndexOfTheEnclosingMark(shownName) + ENCLOSING_MARK.length);
  return shownName.includes(METHOD_MARK) ? shownName.slice(0, shownName.indexOf(METHOD_MARK)) : "";
};

const joinLinesIntoIntervals = lines => lines.reduce((intervals, line) => {
  const last = intervals[intervals.length - 1];
  if (last && last.to === line - 1) last.to = line;
  else intervals.push({ from: line, to: line });
  return intervals;
}, []);

const formatInterval = ({ from, to }) => (from === to ? String(from) : `${from} to ${to}`);

const formatLinesOfTheFaults = findings => {
  const lines = [...new Set(findings.flatMap(finding => (finding.combined ? finding.combined.findings : [finding])).flatMap(listLinesOfTheFault))].sort((left, right) => left - right);
  if (!lines.length) return "";
  const intervals = joinLinesIntoIntervals(lines).map(formatInterval);
  const named = intervals.length > 1 ? `${intervals.slice(0, -1).join(", ")} and ${intervals[intervals.length - 1]}` : intervals[0];
  return `, ${lines.length > 1 ? "lines" : "line"} ${named}`;
};

const formatHeadOfADocumentSection = findings => `${formatKindWord(findings[0])} \`${findings[0].shownName}\` in \`${stripLeadingDotSlash(findings[0].file)}\`${formatLinesOfTheFaults(findings)}`;

export const formatHead = finding => {
  if (finding.isADocumentSection) return formatHeadOfADocumentSection([finding]);
  if (readUsingAbstraction(finding)) return `${formatKindWord(finding)} ${formatQuotedShownName(finding)}`;
  const name = readName(finding);
  const enclosingName = readEnclosingName(finding);
  const enclosingSuffix = enclosingName && enclosingName !== name && !name.startsWith(`${enclosingName}.`) ? ` in \`${enclosingName}\`` : "";
  return `${formatKindWord(finding)} \`${name}\`${enclosingSuffix}`;
};


const isInItsOwnFile = (place, finding) => !place.file || stripLeadingDotSlash(place.file) === stripLeadingDotSlash(finding.file);

const isItsOwnName = (place, finding) => [readName(finding), finding.shownName].includes(place.shownName) && isInItsOwnFile(place, finding);

const sharesItsName = (place, others) => others.filter(other => other.shownName === place.shownName).length > 1;

const doesItsApplicationTellItApart = (place, finding, shown) => Boolean(place.application)
  && !(place.shownName === finding.shownName && place.isInItsOwnApplication)
  && shown.filter(other => other.shownName === place.shownName && other.application === place.application).length === 1;

const formatAlsoInName = (place, finding, shown) => {
  const name = `\`${place.shownName}\``;
  if (place.shownName !== finding.shownName && !sharesItsName(place, shown)) return name;
  if (doesItsApplicationTellItApart(place, finding, shown)) return `${name} in application \`${place.application}\``;
  return `${name} in \`${stripLeadingDotSlash(place.file)}\``;
};

const formatAlsoIn = finding => {
  const shown = (finding.alsoAt || []).filter(place => place.shownName && !isItsOwnName(place, finding));
  return shown.map(place => formatAlsoInName(place, finding, shown)).join("; ");
};

export const COMBINED_LEADS_SEPARATOR = " / ";

export const formatLeadWords = finding => finding.combined
  ? finding.combined.checkIds.map(readLead).join(COMBINED_LEADS_SEPARATOR)
  : readLead(finding.checkId);

export const PLACES_LEFT_UNOPENED = "Other places the review did not open may hold the same decision.";

const CONFIDENCE_WORDS = Object.freeze({ high: "High", moderate: "Moderate", low: "Low" });

const DIRECTION_LABELS = Object.freeze({ ONE: "Direction", MANY: "Directions" });

const IF_A_DEFECT = ", if this is a defect";

const LABELS = Object.freeze({
  FOUND: "Found",
  SHOWN_BY: "Shown by",
  PATH: "Path",
  BRANCHES: "Branches",
  INPUT: "Input",
  TAKEN_BY: "Taken by",
  UNVERIFIED: "Unverified",
  DECLARED_BY_THE_SCHEMA: "Declared by the schema",
  DIRECTION: DIRECTION_LABELS.ONE,
  ALSO_IN: "Also in",
  ACROSS_APPLICATIONS: "Across applications",
  PLACES_LEFT_UNOPENED: "Places left unopened",
  CONFIDENCE: "Confidence",
  NOT_VERIFIED: "Not verified",
});

const POINT_ORDER = Object.freeze([
  LABELS.FOUND, LABELS.SHOWN_BY, LABELS.PATH, LABELS.BRANCHES, LABELS.INPUT, LABELS.TAKEN_BY, LABELS.UNVERIFIED,
  LABELS.DECLARED_BY_THE_SCHEMA, LABELS.DIRECTION, LABELS.ALSO_IN, LABELS.ACROSS_APPLICATIONS, LABELS.PLACES_LEFT_UNOPENED, LABELS.CONFIDENCE, LABELS.NOT_VERIFIED,
]);

const BLOCK_LINES = Object.freeze({
  [LABELS.DIRECTION]: `- ${DIRECTION_LABELS.MANY}:`,
  [LABELS.PLACES_LEFT_UNOPENED]: `- ${PLACES_LEFT_UNOPENED}`,
});

const NESTED_POINT_INDENT = "  ";

const createLabeledPoint = (label, text) => text ? { label, text, line: `- ${label}: ${text}` } : null;

const createNamedPoint = (label, text) => text ? { label, text, line: `- ${label} ${text}` } : null;

const isHigh = finding => finding.confidence === "high";

const formatToConfirmClause = finding => {
  const whatWouldConfirm = formatPhrase(finding.whatWouldConfirm);
  return whatWouldConfirm ? ` To confirm: ${whatWouldConfirm}` : "";
};

const formatConfidenceText = finding => isHigh(finding)
  ? CONFIDENCE_WORDS.high
  : `${CONFIDENCE_WORDS[finding.confidence] || finding.confidence}.${formatToConfirmClause(finding)}`;

// A section can hold several claims, so each of them names its own lines.
const formatLinesOfTheClaim = finding => (finding.isADocumentSection ? formatLinesOfTheFaults([finding]) : "");

const formatSummaryLine = (finding, linesOfTheClaim = "") => {
  const lead = `${formatLeadWords(finding)}${linesOfTheClaim}`;
  const summary = formatSentence(isAConsideration(finding) ? finding.consider : finding.summary);
  return summary ? `- ${lead}: ${summary}` : `- ${lead}.`;
};

const createFoundPoint = finding => isAConsideration(finding) ? createLabeledPoint(LABELS.FOUND, formatSentence(finding.summary)) : null;

const formatAnsweringLine = ({ file, line, text }) => `\`${file}\`, line ${line}, "${text}"`;

const createShownByPoint = finding => (isProvedByAnAnswer(finding) ? createLabeledPoint(LABELS.SHOWN_BY, listProvingLines(finding).map(formatAnsweringLine).join("; ")) : null);

const PLACE_WITH_NO_NAME_PATTERN = /:\d+$/;

export const formatPlaceName = place => {
  const shownName = String((place || {}).shownName || "");
  return shownName && !PLACE_WITH_NO_NAME_PATTERN.test(shownName) ? `\`${shownName}\`` : "";
};

const joinOutcomes = given => (given || []).map(branch => convertToText(branch.outcome).trim().replace(/[.]$/, "")).filter(Boolean).join("; ");

const createPathPoint = (finding, exitWord) => {
  const phrases = [];
  const entryBoundaryName = formatPlaceName(finding.entry);
  const exit = formatPlaceName(finding.exit);
  if (entryBoundaryName) phrases.push(`enters at ${entryBoundaryName}`);
  if (exit) phrases.push(`${exitWord} ${exit}`);
  const outcome = convertToText(finding.outcome).trim();
  if (outcome) phrases.push(`checks ${outcome}`);
  return phrases.length ? createLabeledPoint(LABELS.PATH, formatPhrase(phrases.join(", "))) : null;
};

const createBranchesPoint = finding => {
  const outcomes = joinOutcomes(finding.branches);
  return outcomes ? createLabeledPoint(LABELS.BRANCHES, formatPhrase(outcomes)) : null;
};

const createInputPoint = finding => createLabeledPoint(LABELS.INPUT, formatSentence(finding.input));

const createTakenByPoint = finding => {
  const names = (finding.takenBy || []).map(formatPlaceName).filter(Boolean);
  return names.length ? createNamedPoint(LABELS.TAKEN_BY, `${names.join("; ")}.`) : null;
};

const createUnverifiedPoint = finding => createLabeledPoint(LABELS.UNVERIFIED, formatSentence(finding.unverified));

const TEST_PLAN_POINTS = Object.freeze({
  CD4: finding => [createPathPoint(finding, "exits at")],
  CD5: finding => [createBranchesPoint(finding), createInputPoint(finding)],
  CD6: finding => [createTakenByPoint(finding)],
  CD7: finding => [createPathPoint(finding, "stops at"), createUnverifiedPoint(finding)],
});

const createTestPlanPoints = finding => {
  const checkWords = findCheckWords(finding.checkId);
  const pointsOf = checkWords && TEST_PLAN_POINTS[checkWords.id];
  return pointsOf ? pointsOf(finding) : [];
};

const PRINCIPLE_VERBS = Object.freeze({
  [PRINCIPLES.ENCAPSULATION]: "Encapsulate",
  [PRINCIPLES.SINGLE_LEVEL_OF_ABSTRACTION]: "Restore single level of abstraction",
});

export const formatDirectionText = (check, situation = {}) => {
  const direction = findDirection(check, situation);
  if (!direction.text) return "";
  const principleVerb = PRINCIPLE_VERBS[direction.principle];
  return principleVerb ? `${principleVerb}: ${formatPhrase(direction.text)}` : formatSentence(direction.text);
};

const readJudgeOfTheDirection = finding => (isRaisedByTheScript(finding) ? getScriptCheck(finding.scriptCheck).standsInFor : finding.judgeType);

const readSituationOfTheDirection = finding => ({ judgeType: readJudgeOfTheDirection(finding), scale: convertToScaleOfTheGraph(finding.scale), relation: finding.designRelation, kind: finding.isADocumentSection ? ABSTRACTION_KINDS.DOCUMENT_SECTION : "" });

const listDirectionsOfTheFinding = finding => (finding.combined ? finding.combined.findings : [finding])
  .map(directedFinding => ({ lead: readLead(directedFinding.checkId), text: formatDirectionText(directedFinding.checkId, readSituationOfTheDirection(directedFinding)) }))
  .filter(direction => direction.text);

const keepTheFirstOfEachText = directions => directions.filter((direction, order) => directions.findIndex(other => other.text === direction.text) === order);

const formatDirectionWithItsLead = direction => `${direction.lead}: ${direction.text}`;

export const formatDirectionOfTheFinding = finding => keepTheFirstOfEachText(listDirectionsOfTheFinding(finding)).map(direction => direction.text).join(" ");

export const formatDirectionsWithTheirLeads = finding => {
  const directions = keepTheFirstOfEachText(listDirectionsOfTheFinding(finding));
  return directions.length > 1 ? directions.map(formatDirectionWithItsLead).join(" ") : formatDirectionOfTheFinding(finding);
};

const formatDirectionLines = (directions, condition) => directions.length > 1
  ? [`- ${DIRECTION_LABELS.MANY}${condition}:`, ...directions.map(direction => `${NESTED_POINT_INDENT}- ${direction.lead}: ${direction.text}`)]
  : [`- ${DIRECTION_LABELS.ONE}${condition}: ${directions[0].text}`];

const createFixPoint = finding => {
  const directions = keepTheFirstOfEachText(listDirectionsOfTheFinding(finding));
  if (!directions.length) return null;
  const isConditional = isAConsideration(finding);
  return { label: LABELS.DIRECTION, text: formatDirectionOfTheFinding(finding), lines: formatDirectionLines(directions, isConditional ? IF_A_DEFECT : ""), isConditional };
};

export const formatDeclaredBySchema = finding => {
  const schemaType = finding.declaredBySchema;
  return schemaType && schemaType.shownName ? `\`${schemaType.shownName}\` · ${stripLeadingDotSlash(schemaType.file)}:${schemaType.line}` : "";
};

const formatTheSchemaTypeName = finding => {
  const schemaType = finding.declaredBySchema;
  return schemaType && schemaType.shownName ? `\`${schemaType.shownName}\`` : "";
};

const createDeclaredBySchemaPoint = finding => createLabeledPoint(LABELS.DECLARED_BY_THE_SCHEMA, formatTheSchemaTypeName(finding));

const createAlsoInPoint = finding => {
  const alsoIn = formatAlsoIn(finding);
  return alsoIn ? createNamedPoint(LABELS.ALSO_IN, `${alsoIn}.`) : null;
};

export const formatAcrossApplications = finding => ((finding.callerApplications || []).length
  ? `entry boundary of \`${finding.application}\`, called by ${finding.callerApplications.map(application => `\`${application}\``).join(", ")}`
  : "");

const createAcrossApplicationsPoint = finding => createLabeledPoint(LABELS.ACROSS_APPLICATIONS, formatPhrase(formatAcrossApplications(finding)));

const createPlacesLeftUnopenedPoint = finding => finding.placesLeftUnopened === true
  ? { label: LABELS.PLACES_LEFT_UNOPENED, text: "", line: `- ${PLACES_LEFT_UNOPENED}` }
  : null;

const createConfidencePoint = finding => isAConsideration(finding) ? null : createLabeledPoint(LABELS.CONFIDENCE, formatConfidenceText(finding));

const NOT_VERIFIED_TEXT = "the second read did not finish, so this is as its judge wrote it.";

const createNotVerifiedPoint = finding => finding.notVerified ? createLabeledPoint(LABELS.NOT_VERIFIED, NOT_VERIFIED_TEXT) : null;

const pointsOf = finding => [
  createFoundPoint(finding),
  createShownByPoint(finding),
  ...createTestPlanPoints(finding),
  createDeclaredBySchemaPoint(finding),
  createFixPoint(finding),
  createAlsoInPoint(finding),
  createAcrossApplicationsPoint(finding),
  createPlacesLeftUnopenedPoint(finding),
  createConfidencePoint(finding),
  createNotVerifiedPoint(finding),
].filter(Boolean);

const isShownAsAConfidence = finding => !isHigh(finding);

const isShownAlone = (point, finding) => point.label !== LABELS.CONFIDENCE || isShownAsAConfidence(finding);

const formatSingleCheckPoints = finding => [
  formatSummaryLine(finding),
  ...pointsOf(finding).filter(point => isShownAlone(point, finding)).flatMap(point => point.lines || [point.line]),
];

const formatNestedLine = (finding, point) => {
  const lead = `${formatLeadWords(finding)}${point.isConditional ? IF_A_DEFECT : ""}`;
  return `${NESTED_POINT_INDENT}${point.text ? `- ${lead}: ${point.text}` : `- ${lead}.`}`;
};

const formatBlockLine = label => BLOCK_LINES[label] || `- ${label}:`;

const pointsUnder = (findings, label) => findings
  .map(finding => ({ finding, point: pointsOf(finding).find(point => point.label === label) }))
  .filter(findingPoint => findingPoint.point);

const isAShownBlock = (label, findingPoints) => findingPoints.length && (label !== LABELS.CONFIDENCE || findingPoints.some(({ finding }) => isShownAsAConfidence(finding)));

const keepTheFirstPointOfEachText = findingPoints => findingPoints.filter((findingPoint, order) => findingPoints.findIndex(other => other.point.text === findingPoint.point.text) === order);

const formatFixBlock = findings => {
  const findingPoints = keepTheFirstPointOfEachText(pointsUnder(findings, LABELS.DIRECTION));
  if (findingPoints.length === 1) return findingPoints[0].point.lines;
  return findingPoints.length ? [formatBlockLine(LABELS.DIRECTION), ...findingPoints.map(({ finding, point }) => formatNestedLine(finding, point))] : [];
};

const formatItemLevelBlock = (findings, label) => keepTheFirstPointOfEachText(pointsUnder(findings, label)).map(({ point }) => point.line);

const formatBlock = (findings, label) => {
  if (label === LABELS.DIRECTION) return formatFixBlock(findings);
  if (label === LABELS.DECLARED_BY_THE_SCHEMA) return formatItemLevelBlock(findings, label);
  const findingPoints = pointsUnder(findings, label);
  return isAShownBlock(label, findingPoints) ? [formatBlockLine(label), ...findingPoints.map(({ finding, point }) => formatNestedLine(finding, point))] : [];
};

const formatHeadOfTheItem = findings => (findings[0].isADocumentSection ? formatHeadOfADocumentSection(findings) : formatHead(findings[0]));

const formatManyCheckPoints = findings => [
  ...findings.map(finding => formatSummaryLine(finding, formatLinesOfTheClaim(finding))),
  ...POINT_ORDER.flatMap(label => formatBlock(findings, label)),
];

export const EXISTING_CODE = "existing code";

export const IN_THE_CHANGE = "in the change";

const formatExistingCodeMark = finding => finding.inChange === false ? ` · ${EXISTING_CODE}` : "";

const formatPointLines = findings => {
  const ownFindings = selectOwnFindings(findings);
  return ownFindings.length > 1 ? formatManyCheckPoints(ownFindings) : formatSingleCheckPoints(ownFindings[0]);
};

const readAbstractionLine = finding => Number((finding.ownLines || {}).from) || Number((finding.abstractionPlace || {}).line) || 0;

const buildHeadKey = finding => `${stripLeadingDotSlash(String(finding.file || ""))}::${finding.shownName || readName(finding)}`;

export const findLinesOfSharedHeads = findingsOfEveryItem => {
  const leads = findingsOfEveryItem.map(findings => findings[0]);
  const linesUnderTheSameHead = lead => new Set(leads.filter(other => buildHeadKey(other) === buildHeadKey(lead)).map(readAbstractionLine).filter(Boolean));
  return leads.map(lead => !lead.isADocumentSection && readAbstractionLine(lead) && linesUnderTheSameHead(lead).size > 1 ? readAbstractionLine(lead) : 0);
};

const formatSharedHeadLine = sharedHeadLine => sharedHeadLine ? ` · line ${sharedHeadLine}` : "";

export const formatItem = (findings, number, { tag = "", sharedHeadLine = 0 } = {}) => [
  `${number}.${tag ? ` [${tag}]` : ""} ${formatHeadOfTheItem(findings)}${formatSharedHeadLine(sharedHeadLine)}${formatExistingCodeMark(findings[0])}`,
  ...formatPointLines(findings),
].filter(Boolean).map((line, order) => order ? `${SUB_POINT_INDENT}${line}` : line).join("\n");
