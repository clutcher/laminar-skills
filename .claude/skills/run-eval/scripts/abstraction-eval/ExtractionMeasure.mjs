import { createNameKeyOfAThing } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/NameKeyCreation.mjs";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import { RELATIONS_BESIDE_SENT_ANSWERS } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";

const LINK_PATTERN = /\[([^\]]*)\]\([^)]*\)/g;

const MARKDOWN_MARKS_PATTERN = /[*_`~]/g;

const WHITESPACE_PATTERN = /\s+/g;

export const normalizeTextForMatch = text => text.replace(LINK_PATTERN, "$1").replace(MARKDOWN_MARKS_PATTERN, "").replace(WHITESPACE_PATTERN, " ").trim().toLowerCase();

const listLineRangesOfPlaces = places => places.map(place => ({ fromLine: place.fromLine, toLine: place.toLine }));

const listLineRangesOfAbstraction = abstraction => listLineRangesOfPlaces([abstraction.namePlace, ...abstraction.places]);

export function hasOverlappingRanges(leftRanges, rightRanges) {
  for (const left of leftRanges) {
    for (const right of rightRanges) {
      if (left.fromLine <= right.toLine && right.fromLine <= left.toLine) return true;
    }
  }
  return false;
}

const isTheSameName = (expected, extracted) => createNameKeyOfAThing(expected.name) === createNameKeyOfAThing(extracted.name);

const isTheSameDecision = (expectedDecision, extractedDecision) => {
  const expectedText = normalizeTextForMatch(expectedDecision);
  const extractedText = normalizeTextForMatch(extractedDecision);
  return expectedText === extractedText || extractedText.includes(expectedText) || expectedText.includes(extractedText);
};

function findExtractedAbstractionOfTheName(expected, candidates) {
  const sameNameAndLines = candidates.filter(candidate => isTheSameName(expected, candidate) && hasOverlappingRanges(expected.lineRanges, listLineRangesOfAbstraction(candidate)));
  return sameNameAndLines.find(candidate => candidate.id === expected.id) ?? sameNameAndLines[0];
}

function matchExpectedAbstractions(expectedAbstractions, extractedAbstractions) {
  const matchedExtractedIds = new Set();
  const extractedIdByExpectedId = new Map();
  for (const expected of expectedAbstractions) {
    const candidates = extractedAbstractions.filter(candidate => !matchedExtractedIds.has(candidate.id));
    const found = findExtractedAbstractionOfTheName(expected, candidates);
    if (found === undefined) continue;
    matchedExtractedIds.add(found.id);
    extractedIdByExpectedId.set(expected.id, found.id);
  }
  return { matchedExtractedIds, extractedIdByExpectedId };
}

function listRulesOnTheirOwnAbstraction(expectedAbstractions, extractedAbstractions, matching) {
  const extractedById = new Map(extractedAbstractions.map(abstraction => [abstraction.id, abstraction]));
  const claimedExtractedIds = new Set();
  const rulesOnTheirOwnAbstraction = [];
  let rulesOnTheirAbstraction = 0;
  for (const expected of expectedAbstractions) {
    const matchedId = matching.extractedIdByExpectedId.get(expected.id);
    if (expected.decision === undefined || matchedId === undefined) continue;
    const matched = extractedById.get(matchedId);
    if (matched.decision !== undefined && isTheSameDecision(expected.decision, matched.decision.text)) {
      rulesOnTheirAbstraction++;
      continue;
    }
    const ownAbstraction = extractedAbstractions.find(candidate => !matching.matchedExtractedIds.has(candidate.id)
      && !claimedExtractedIds.has(candidate.id)
      && candidate.decision !== undefined
      && isTheSameDecision(expected.decision, candidate.decision.text));
    if (ownAbstraction === undefined) continue;
    claimedExtractedIds.add(ownAbstraction.id);
    rulesOnTheirOwnAbstraction.push({ expectedId: expected.id, extractedId: ownAbstraction.id });
  }
  return { rulesOnTheirOwnAbstraction, rulesOnTheirAbstraction };
}

const calculateShare = (found, expected) => (expected === 0 ? undefined : found / expected);

function measureRelations(expectedRelations, extractedRelations, extractedIdByExpectedId) {
  const usedIndexes = new Set();
  const missing = [];
  for (const expected of expectedRelations) {
    const fromId = extractedIdByExpectedId.get(expected.fromId);
    const toId = extractedIdByExpectedId.get(expected.toId);
    const foundIndex = extractedRelations.findIndex((relation, index) => !usedIndexes.has(index)
      && relation.kind === expected.kind
      && relation.fromId === fromId
      && relation.toId === toId
      && hasOverlappingRanges(expected.lineRanges, listLineRangesOfPlaces([relation.statement.place])));
    if (foundIndex === -1) missing.push(`${expected.kind} ${expected.fromId} -> ${expected.toId}`);
    else usedIndexes.add(foundIndex);
  }
  return {
    expectedCount: expectedRelations.length,
    foundCount: usedIndexes.size,
    recall: calculateShare(usedIndexes.size, expectedRelations.length),
    missing,
    unmatchedCount: extractedRelations.length - usedIndexes.size,
  };
}

export function measureExtraction(expectedFile, abstractionsFile) {
  const extracted = new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions();
  const matching = matchExpectedAbstractions(expectedFile.abstractions, extracted);
  const rules = listRulesOnTheirOwnAbstraction(expectedFile.abstractions, extracted, matching);
  const claimedByRulesIds = new Set(rules.rulesOnTheirOwnAbstraction.map(pair => pair.extractedId));
  const unmatchedAbstractionIds = extracted
    .map(abstraction => abstraction.id)
    .filter(id => !matching.matchedExtractedIds.has(id) && !claimedByRulesIds.has(id));
  const missingIds = expectedFile.abstractions.map(expected => expected.id).filter(id => !matching.extractedIdByExpectedId.has(id));
  const foundCount = matching.extractedIdByExpectedId.size;
  const measuredRelations = abstractionsFile.relations.filter(({ kind }) => RELATIONS_BESIDE_SENT_ANSWERS.includes(kind));
  return {
    expectedCount: expectedFile.abstractions.length,
    foundCount,
    recall: calculateShare(foundCount, expectedFile.abstractions.length),
    missingIds,
    unmatchedAbstractionIds,
    rulesOnTheirOwnAbstraction: rules.rulesOnTheirOwnAbstraction,
    rulesOnTheirAbstraction: rules.rulesOnTheirAbstraction,
    relations: measureRelations(expectedFile.relations, measuredRelations, matching.extractedIdByExpectedId),
  };
}

const createSpanKey = place => `${place.source}:${place.fromLine}-${place.toLine}`;

const createSpansText = abstraction => [...new Set([abstraction.namePlace, ...abstraction.places].map(createSpanKey))].sort().join(" ");

export function measureStability(abstractionsFiles) {
  const spansByIdMaps = abstractionsFiles.map(file => new Map(new AbstractionsFile(file).listAbstractionsAndDecisions().map(abstraction => [abstraction.id, createSpansText(abstraction)])));
  const allIds = [...new Set(spansByIdMaps.flatMap(map => [...map.keys()]))].sort();
  const idsNotInEveryRun = allIds.filter(id => spansByIdMaps.some(map => !map.has(id)));
  const idsWithDifferingSpans = allIds.filter(id => !idsNotInEveryRun.includes(id) && new Set(spansByIdMaps.map(map => map.get(id))).size > 1);
  return {
    runCount: abstractionsFiles.length,
    isStable: idsNotInEveryRun.length === 0 && idsWithDifferingSpans.length === 0,
    idsNotInEveryRun,
    idsWithDifferingSpans,
  };
}

const formatShare = share => (share === undefined ? "n/a" : `${(share * 100).toFixed(1)}%`);

export function formatExtractionReport(caseName, measures, stability) {
  const lines = [`# ${caseName}`];
  measures.forEach((measure, index) => {
    lines.push(`run ${index + 1}: recall ${formatShare(measure.recall)} (${measure.foundCount} of ${measure.expectedCount})`);
    lines.push(`run ${index + 1}: no expected match ${measure.unmatchedAbstractionIds.length}${measure.unmatchedAbstractionIds.length ? ` (${measure.unmatchedAbstractionIds.join(", ")})` : ""}`);
    lines.push(`run ${index + 1}: rule on its own abstraction, the heading holds it in the expected file ${measure.rulesOnTheirOwnAbstraction.length}${measure.rulesOnTheirOwnAbstraction.map(pair => ` (${pair.expectedId} <- ${pair.extractedId})`).join("")}`);
    lines.push(`run ${index + 1}: rule on its abstraction, as expected ${measure.rulesOnTheirAbstraction}`);
    lines.push(`run ${index + 1}: relation recall ${formatShare(measure.relations.recall)} (${measure.relations.foundCount} of ${measure.relations.expectedCount}), no expected match ${measure.relations.unmatchedCount}`);
    if (measure.missingIds.length) lines.push(`run ${index + 1}: missing ${measure.missingIds.join(", ")}`);
    if (measure.relations.missing.length) lines.push(`run ${index + 1}: missing relations ${measure.relations.missing.join("; ")}`);
  });
  if (stability !== undefined) {
    lines.push(`stability over ${stability.runCount} runs: ${stability.isStable ? "same ids and same spans" : "differs"}`);
    if (stability.idsNotInEveryRun.length) lines.push(`ids not in every run: ${stability.idsNotInEveryRun.join(", ")}`);
    if (stability.idsWithDifferingSpans.length) lines.push(`ids with differing spans: ${stability.idsWithDifferingSpans.join(", ")}`);
  }
  return lines.join("\n");
}
