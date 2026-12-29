import { COVERAGE_MARKDOWN_FILE } from "../document/extract/CoverageReport.mjs";
import { FOUND_FILE } from "../document/abstractions/found/FoundText.mjs";
import { createPlaceKey } from "../abstractions/SourcePlace.mjs";
import { cutToTheStatedSentences, EvidenceForm } from "./Evidence.mjs";
import { capitalize, formatLineNumbers, mergeIntoLineRanges } from "./LineNumbers.mjs";
import { createReportEntries, groupEntriesByFailure, listQuestionsWithTheirOwnEntry } from "./ReportEntries.mjs";

const FIELD_SEPARATOR = " · ";

const TARGET_SEPARATOR = ", ";

const MOST_SOURCES_NAMED_IN_THE_RUN_LINE = 3;

const formatListItems = lines => lines.map(line => `- ${line}`);

const listDistinct = values => [...new Set(values)];

const listSourceTexts = evidence => evidence.flatMap(({ sourceTexts }) => sourceTexts);

function quoteEachPlace(evidence) {
  const evidenceByPlaceMap = Map.groupBy(evidence, createPlaceKey);
  return [...evidenceByPlaceMap.values()].map(evidenceOfThePlace => ({ ...evidenceOfThePlace[0], quote: cutToTheStatedSentences({ ...evidenceOfThePlace[0], sourceTexts: listSourceTexts(evidenceOfThePlace) }) }));
}

function formatPlaceLines(places, hasSeveralSources, formatTextOfThePlaces) {
  const placesBySourceMap = Map.groupBy(places, place => place.source);
  return [...placesBySourceMap].flatMap(([source, placesOfTheSource]) => mergeIntoLineRanges(placesOfTheSource).map(range => {
    const placesOfTheRange = placesOfTheSource.filter(place => place.fromLine >= range.fromLine && place.toLine <= range.toLine);
    const lineNumbers = formatLineNumbers([range]);
    return `- ${hasSeveralSources ? `${source}, ${lineNumbers}` : capitalize(lineNumbers)}${formatTextOfThePlaces(placesOfTheRange)}`;
  }));
}

function formatEvidence(evidence, hasSeveralSources) {
  const listEvidenceOfTheForm = form => evidence.filter(({ evidenceForm }) => evidenceForm === form);
  return [
    ...formatPlaceLines(quoteEachPlace(listEvidenceOfTheForm(EvidenceForm.QUOTE)), hasSeveralSources, places => `: ${places.map(({ quote }) => `"${quote}"`).join(FIELD_SEPARATOR)}`),
    ...formatPlaceLines(listEvidenceOfTheForm(EvidenceForm.LINE_NUMBERS), hasSeveralSources, () => ""),
  ];
}

function formatLineOfTheFinding({ name, text, citations }, hasSeveralSources) {
  const placesBySourceMap = Map.groupBy(citations.map(({ place }) => place), place => place.source);
  const places = [...placesBySourceMap].map(([source, placesOfTheSource]) => {
    const lineNumbers = formatLineNumbers(mergeIntoLineRanges(placesOfTheSource));
    return hasSeveralSources ? `${source}, ${lineNumbers}` : lineNumbers;
  });
  return `- **${name}** ${text} (${places.join("; ")}).`;
}

function formatSentences(findings) {
  const sentences = findings.map(({ sentence }) => sentence).filter(sentence => sentence !== undefined);
  return sentences.length === 0 ? `${formatFailures(findings)}:` : `${sentences.join(" ")} (${formatFailures(findings)})`;
}

const listCheckIds = ({ checkId, checkIds = [checkId] }) => checkIds;

function formatFailures(findings) {
  const findingsByFailureMap = Map.groupBy(findings, finding => finding.failure);
  return [...findingsByFailureMap].map(([failure, findingsOfTheFailure]) => `${failure}, ${findingsOfTheFailure.flatMap(listCheckIds).join(" and ")}`).join("; ");
}

function listFindingsOfTheHeading({ findings, evidence }) {
  const quotedTexts = evidence.flatMap(({ texts }) => texts);
  const findingsWithAShortName = findings.filter(({ name }) => !quotedTexts.includes(name));
  return findingsWithAShortName.length === 0 ? findings : findingsWithAShortName;
}

function formatEntry(entry, headingMarks, { hasSeveralSources }) {
  const findingsOfTheHeading = listFindingsOfTheHeading(entry);
  const pathsAround = listDistinct(findingsOfTheHeading.map(({ pathAround }) => pathAround)).filter(pathAround => pathAround !== "");
  const confidences = listDistinct(entry.findings.map(({ confidence }) => confidence)).filter(confidence => confidence !== undefined);
  const missingToConfirm = listDistinct(entry.findings.map(({ whatWouldConfirm }) => whatWouldConfirm)).filter(whatWouldConfirm => whatWouldConfirm !== undefined);
  const undecidedCheckIds = entry.findings.flatMap(({ undecidedCheckIds = [] }) => undecidedCheckIds);
  return [
    `${headingMarks} ${listDistinct(findingsOfTheHeading.map(({ name }) => name)).join(FIELD_SEPARATOR)}`,
    "",
    formatSentences(entry.findings),
    "",
    ...entry.findings.flatMap(({ lines = [] }) => lines).map(line => formatLineOfTheFinding(line, hasSeveralSources)),
    ...formatEvidence(entry.evidence, hasSeveralSources),
    ...(confidences.length === 0 ? [] : [`- Confidence: ${confidences.join(FIELD_SEPARATOR)}`]),
    ...(missingToConfirm.length === 0 ? [] : [`- To confirm: ${missingToConfirm.join(FIELD_SEPARATOR)}`]),
    ...(undecidedCheckIds.length === 0 ? [] : [`- Not decided yet: ${undecidedCheckIds.join(TARGET_SEPARATOR)}`]),
    ...(pathsAround.length === 0 ? [] : [`- In: ${pathsAround.join(FIELD_SEPARATOR)}`]),
  ];
}

const joinBlocks = blocks => blocks.flatMap(block => [...block, ""]).slice(0, -1);

function formatFindings({ findings, considerations }, extras) {
  const groups = groupEntriesByFailure(createReportEntries(findings, extras.sourcePaths, considerations));
  return joinBlocks(groups.flatMap(({ title, explanation, entries }) => [
    [`### ${title}`],
    ...(explanation === undefined ? [] : [[explanation]]),
    ...entries.map(entry => formatEntry(entry, "####", extras)),
  ]));
}

function formatQuestions({ findings, considerations }, extras) {
  const questions = listQuestionsWithTheirOwnEntry(considerations, findings);
  return joinBlocks(createReportEntries(questions, extras.sourcePaths).map(entry => formatEntry(entry, "###", extras)));
}

const formatDecision = (decision, finding) => `- ${finding.isAQuestion ? "Question to the writer, decided" : "Decided"} by ${decision.decidedBy} (${decision.reasonClass}, scope ${decision.scope}): ${decision.reason}`;

function formatDecidedFindings(decidedEntries, extras) {
  return joinBlocks(decidedEntries.map(({ finding, decision }) => [...formatEntry({ findings: [finding], evidence: finding.evidence }, "###", extras), formatDecision(decision, finding)]));
}

function groupPairsByNarrowingLine(leftOutByANarrowing, abstractionPaths) {
  const groups = new Map();
  for (const left of leftOutByANarrowing) {
    const key = `${left.conventionsFile}\n${left.conventionsLine}`;
    if (!groups.has(key)) groups.set(key, { conventionsFile: left.conventionsFile, conventionsLine: left.conventionsLine, entries: [] });
    groups.get(key).entries.push(`${abstractionPaths.createAbstractionPath(left.abstractionId)}${FIELD_SEPARATOR}${left.checkId}`);
  }
  return [...groups.values()];
}

function formatLeftOutByANarrowing(leftOutByANarrowing, abstractionPaths) {
  const groups = groupPairsByNarrowingLine(leftOutByANarrowing, abstractionPaths);
  return groups.flatMap(group => [`### \`\` ${group.conventionsLine} \`\` (${group.conventionsFile})`, "", ...formatListItems(group.entries), ""]).slice(0, -1);
}

const formatPair = ({ target, checkId }, abstractionPaths) => `${target.ids.map(id => abstractionPaths.createAbstractionPath(id)).join(TARGET_SEPARATOR)}${FIELD_SEPARATOR}${checkId}`;

const formatUnusableAnswer = reasons => `the answer could not be used, because ${reasons.join("; ")}`;

// A step is a part of a check that the writer never sees, so a missing answer names none.
function formatReasonOfNoJudgement({ cause, unusableBecause, unansweredTargets }, abstractionPaths) {
  if (unusableBecause !== undefined) return formatUnusableAnswer(unusableBecause);
  if (unansweredTargets === undefined) return cause;
  return `${cause}: ${unansweredTargets.flatMap(({ ids }) => ids.map(id => abstractionPaths.createAbstractionPath(id))).join(TARGET_SEPARATOR)}`;
}

function formatNotJudgedPair(checkResult, abstractionPaths) {
  const pair = formatPair(checkResult, abstractionPaths);
  const reason = checkResult.notCheckedReason;
  return reason === undefined ? pair : `${pair}: ${formatReasonOfNoJudgement(reason, abstractionPaths)}.`;
}

function formatNotJudged(notJudged, abstractionPaths) {
  if (notJudged.length === 0) return [];
  return ["Not judged is never a pass.", "", ...formatListItems(notJudged.map(checkResult => formatNotJudgedPair(checkResult, abstractionPaths)))];
}

// A check that fails can also have been answered with a finding that could not be used, which no entry shows.
const formatDropped = (failedBesideADrop, abstractionPaths) =>
  formatListItems(failedBesideADrop.map(checkResult => `${formatPair(checkResult, abstractionPaths)}: beside its findings, ${formatUnusableAnswer(checkResult.unusableBecause)}.`));

const formatWhatIsSaid = ({ claim, outcome }) => (outcome === undefined ? `finding "${claim}"` : `covered path "${outcome}"`);

function formatWhyNotTaken({ slot, isNotFilled, leftOutBecause }) {
  if (leftOutBecause !== undefined) return `no call of ${slot}: ${leftOutBecause}`;
  return isNotFilled ? "refuted and not verified" : `no answer of ${slot}`;
}

function formatNotLookedAtAgain(looksNotTaken, abstractionPaths) {
  if (looksNotTaken.length === 0) return [];
  const lines = looksNotTaken.map(look => [formatPair(look.result, abstractionPaths), formatWhatIsSaid(look.result), formatWhyNotTaken(look)].join(FIELD_SEPARATOR));
  const reason = looksNotTaken.some(({ leftOutBecause }) => leftOutBecause !== undefined) ? "gave no answer, or that asked nothing and why" : "gave no answer";
  return [`The second look is not complete on these. Each names the step that ${reason}, and it stands as the steps before left it.`, "", ...formatListItems(lines)];
}

const formatPathsFoundNotCovered = (paths, abstractionPaths) =>
  formatListItems(paths.map(({ coveredPath, fact }) => [formatPair(coveredPath, abstractionPaths), `"${coveredPath.outcome}"`, fact].join(FIELD_SEPARATOR)));

function formatNoCheckRan(notAsked) {
  if (notAsked.length === 0) return "No check ran. No check has a target in this source.";

  const resultsByCauseMap = Map.groupBy(notAsked, ({ notCheckedReason }) => notCheckedReason.cause);
  const reasons = [...resultsByCauseMap].map(([cause, results]) => `as ${cause}: ${listDistinct(results.map(({ checkId }) => checkId)).join(TARGET_SEPARATOR)}`);
  return `No check ran. Not asked, ${reasons.join("; ")}.`;
}

function formatClosingLine(notRead, { checksThatRan, notAsked, isAFoundFileWritten }) {
  const checks = checksThatRan.length === 0 ? formatNoCheckRan(notAsked) : `${checksThatRan.length} ${checksThatRan.length === 1 ? "check" : "checks"} ran: ${checksThatRan.map(({ id }) => id).join(", ")}.`;
  if (notRead.length === 0) return checks;

  const places = notRead.length === 1 ? "1 place was not read" : `${notRead.length} places were not read`;
  const pointer = `\`${isAFoundFileWritten ? FOUND_FILE : COVERAGE_MARKDOWN_FILE}\` lists ${notRead.length === 1 ? "it" : "them"}`;
  return `${checks} ${places}; ${pointer}.`;
}

function formatRunLine(result, extras) {
  const counts = [
    `${result.findings.length} finding(s)`,
    `${result.considerations.length} to consider`,
    ...(result.rejectedFindings === undefined ? [] : [`${result.rejectedFindings.length} rejected`]),
    `${result.decidedFindings.length + result.decidedConsiderations.length} decided`,
    `${extras.notJudged.length} not judged`,
  ];
  const sourceCount = extras.sourcePaths.length;
  const source = sourceCount > MOST_SOURCES_NAMED_IN_THE_RUN_LINE ? `${sourceCount} sources` : result.source;
  return `**Run**${FIELD_SEPARATOR}${source}${FIELD_SEPARATOR}${counts.join(", ")}`;
}

const formatSection = (title, lines) => (lines.length === 0 ? [] : [`## ${title}`, "", ...lines, ""]);

export function formatReport(result, shown, extras) {
  return [
    "# Abstraction review",
    "",
    formatRunLine(result, extras),
    "",
    ...formatSection("Findings", formatFindings(shown, extras)),
    ...formatSection("To consider", formatQuestions(shown, extras)),
    ...formatSection("Decided findings", formatDecidedFindings(shown.decided, extras)),
    ...formatSection("Left out by a narrowing", formatLeftOutByANarrowing(result.leftOutByANarrowing, extras.abstractionPaths)),
    ...formatSection("Not judged", formatNotJudged(extras.notJudged, extras.abstractionPaths)),
    ...formatSection("Dropped", formatDropped(extras.failedBesideADrop, extras.abstractionPaths)),
    ...formatSection("Found not covered", formatPathsFoundNotCovered(extras.pathsFoundNotCovered, extras.abstractionPaths)),
    ...formatSection("Not looked at again", formatNotLookedAtAgain(extras.looksNotTaken, extras.abstractionPaths)),
    ...(extras.ownSection === undefined ? [] : formatSection(extras.ownSection.title, extras.ownSection.lines)),
    formatClosingLine(result.notRead, extras),
    "",
  ].join("\n");
}
