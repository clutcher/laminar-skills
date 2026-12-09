// The rows of churn: each row is 1 member that 2 sources, or 2 rounds, pull in
// opposite directions, or a name or a visibility that goes back and forth.

import { ACTIONS } from "./ActionsOfText.mjs";
import { SOURCE_KINDS } from "./FindingEvents.mjs";
import { listRenameChurn, listVisibilityChurn } from "./ModelChanges.mjs";

const OPPOSITE_ACTIONS = Object.freeze({
  [ACTIONS.EXTRACT]: [ACTIONS.INLINE, ACTIONS.MERGE],
  [ACTIONS.SPLIT]: [ACTIONS.INLINE, ACTIONS.MERGE],
  [ACTIONS.INLINE]: [ACTIONS.EXTRACT, ACTIONS.SPLIT],
  [ACTIONS.MERGE]: [ACTIONS.EXTRACT, ACTIONS.SPLIT],
  [ACTIONS.MAKE_PRIVATE]: [ACTIONS.MAKE_PUBLIC],
  [ACTIONS.MAKE_PUBLIC]: [ACTIONS.MAKE_PRIVATE],
  [ACTIONS.NEW_TYPE]: [ACTIONS.PLAIN_VALUE],
  [ACTIONS.PLAIN_VALUE]: [ACTIONS.NEW_TYPE],
  [ACTIONS.NAMED_CONSTANT]: [ACTIONS.INLINE_CONSTANT],
  [ACTIONS.INLINE_CONSTANT]: [ACTIONS.NAMED_CONSTANT],
  [ACTIONS.RENAME]: [ACTIONS.KEEP_NAME],
  [ACTIONS.KEEP_NAME]: [ACTIONS.RENAME],
});

export const ROW_KINDS = Object.freeze({
  OPPOSITE: "opposite actions",
  RENAME_BACK: "rename back",
  THIRD_NAME: "rename to a third name",
  VISIBILITY: "visibility back and forth",
});

/**
 * @typedef {import("./FindingEvents.mjs").DirectionEvent} DirectionEvent
 * @typedef {{ source: string, action: string, round: string, detail: string }} RowSide
 * @typedef {{ design: string, kind: string, member: string, first: RowSide, second: RowSide }} ChurnRow
 */

/**
 * @param {string} design the name of the design or review set the events come from
 * @param {DirectionEvent[]} events
 * @returns {ChurnRow[]}
 */
export function listOppositeActionRows(design, events) {
  const ordered = [...events].sort((first, second) => first.round.order - second.round.order);
  const rows = new Map();

  for (let at = 0; at < ordered.length; at += 1) {
    for (let next = at + 1; next < ordered.length; next += 1) {
      const [first, second] = [ordered[at], ordered[next]];
      if (!(OPPOSITE_ACTIONS[first.action] ?? []).includes(second.action)) continue;
      if (!isTheSameTarget(first, second)) continue;
      const row = {
        design,
        kind: `${ROW_KINDS.OPPOSITE}: ${first.kind} / ${second.kind}`,
        member: first.member || second.member,
        first: createRowSide(first.source, first.action, first.round.label, first.detail),
        second: createRowSide(second.source, second.action, second.round.label, second.detail),
      };
      rows.set(`${row.member}|${row.first.source}|${row.first.action}|${row.second.source}|${row.second.action}`, row);
    }
  }

  return [...rows.values()];
}

// 2 events hit the same target where they name the same member, or where 1 round marks overlapping lines of 1 file.
function isTheSameTarget(first, second) {
  if (first.member && first.member === second.member) return true;
  if (first.round.label !== second.round.label || !first.file || first.file !== second.file) return false;
  const firstLines = new Set(first.lines ?? []);
  return (second.lines ?? []).some((line) => firstLines.has(line));
}

function createRowSide(source, action, round, detail) {
  return { source, action, round, detail: String(detail ?? "").slice(0, 300) };
}

/**
 * @param {string} design
 * @param {import("./ModelChanges.mjs").NameStep[]} nameSteps
 * @returns {ChurnRow[]}
 */
export function listRenameRows(design, nameSteps) {
  return listRenameChurn(nameSteps).map((churn) => ({
    design,
    kind: `${churn.returnsToAnEarlierName ? ROW_KINDS.RENAME_BACK : ROW_KINDS.THIRD_NAME} (${churn.kind})`,
    member: churn.identity,
    first: createRowSide(SOURCE_KINDS.MODEL, `rename ${churn.first.from} to ${churn.first.to}`, churn.first.round.label, ""),
    second: createRowSide(SOURCE_KINDS.MODEL, `rename ${churn.second.from} to ${churn.second.to}`, churn.second.round.label, ""),
  }));
}

/**
 * @param {string} design
 * @param {import("./ModelChanges.mjs").VisibilityStep[]} visibilitySteps
 * @returns {ChurnRow[]}
 */
export function listVisibilityRows(design, visibilitySteps) {
  return listVisibilityChurn(visibilitySteps).map((churn) => ({
    design,
    kind: ROW_KINDS.VISIBILITY,
    member: churn.identity,
    first: createRowSide(SOURCE_KINDS.MODEL, `${churn.first.from} to ${churn.first.to}`, churn.first.round.label, ""),
    second: createRowSide(SOURCE_KINDS.MODEL, `${churn.second.from} to ${churn.second.to}`, churn.second.round.label, ""),
  }));
}
