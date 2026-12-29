import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { SecondLookOfTheRun } = await import(path.join(scripts, "review/render/verdicts/SecondLookOfTheRun.mjs"));

const listIds = groups => groups.flatMap(({ findings }) => findings).map(({ id }) => id);

// 1 group for each finding, and the findings numbered as results.json does it.
export const createGroupOfEach = (...findings) => findings.map(({ id, ...finding }, order) => ({
  id: `G${order + 1}`, file: finding.file, line: finding.line, shownName: finding.shownName, scale: finding.scale, inChange: finding.inChange,
  findings: [{ ...finding, id: `F${order + 1}` }],
}));

// The findings of 1 group, in their order.
export const createGroupOfAll = findings => [{ id: "G1", findings: findings.map((finding, order) => ({ ...finding, id: `F${order + 1}` })) }];

// The findings after the verifier, which keeps each one that no given verdict names.
export function settleTheFindings(groups, { verdicts = [], scales = [], matchingKeyPlacesOf = () => [] } = {}) {
  const keptIds = listIds(groups).filter(id => !verdicts.some(({ resultId }) => resultId === id));
  const everyVerdict = [...verdicts, ...keptIds.map(resultId => ({ resultId, ruling: "keep", fact: "" }))];
  const refutationAttempts = listIds(groups).map(resultId => ({ resultId, isRefuted: true, line: "12", reason: "a reason" }));
  return new SettledFindings(groups, new SecondLookOfTheRun({ refutationAttempts, verdicts: everyVerdict }), { matchingKeyPlacesOf, scalesAskedFor: scales });
}

// A change kind is no matter of these tests.
export const NO_CHANGE_KINDS = Object.freeze({ readKindOfTheFinding: () => "unchanged", readKindAtThePlace: () => "unchanged" });

const { findLinesOfSharedHeads, formatItem } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));

// Each group as a report shows it, with the id of the group before its head.
export function formatEveryItem(groups) {
  const sharedHeadLines = findLinesOfSharedHeads(groups.map(({ findings }) => findings));
  return `${groups.map(({ id, findings }, order) => formatItem(findings, order + 1, { tag: id, sharedHeadLine: sharedHeadLines[order] })).join("\n\n")}\n`;
}
