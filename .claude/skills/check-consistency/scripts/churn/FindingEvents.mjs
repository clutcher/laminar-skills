// The findings of 1 round as direction events: each event names a member, the action
// its finding asks for, and the source that asked it. The readers here know the
// formats of review.sarif, of the group check review.md, of stops.json, of a
// code-review-findings.json and of a check-conventions report.

import fs from "node:fs";
import { ACTIONS, findActionOfText } from "./ActionsOfText.mjs";

export const SOURCE_KINDS = Object.freeze({ PLUGIN: "plugin review", CLIENT: "client review", WRITER: "writer", MODEL: "design model" });

// The action of a check of the review, where the check asks for 1 move; S5 at class scale or wider asks to split.
const ACTION_OF_CHECK = Object.freeze({
  D1: ACTIONS.INLINE,
  D4: ACTIONS.SPLIT,
  D5: ACTIONS.MERGE,
  S2: ACTIONS.RENAME,
  CP1: ACTIONS.NEW_TYPE,
});
const WIDE_SCALES = new Set(["CLASS", "MODULE", "APPLICATION"]);

const LOCAL_IN_MEMBER = /^(\w+) in (.+)$/;
const GROUP_CHECK_ENTRY = /^(\d+)\. `([^`]+?):(\d+)`/;
const GROUP_CHECK_FINDING = /^ {3}- (code-review|check-conventions) (.*)$/;
const NAMED_MEMBER = /([A-Z][\w.]*(?:#\w+)?) \([\w.-]+:\d+\)/;
const CITED_FINDING = /^(group check|self-check) finding (\d+)/;
const CONVENTIONS_ENTRY = /^\d+\. \*\*([^*]+?) \(([^:()]+):(\d+)\)\*\*:? ?(.*)$/;

/**
 * @typedef {{ label: string, order: number }} Round
 * @typedef {{ member: string, action: string, kind: string, source: string, round: Round, file?: string, lines?: number[], detail: string }} DirectionEvent
 */

/**
 * @param {string} sarifPath
 * @param {Round} round
 * @param {string} sourceName
 * @returns {DirectionEvent[]}
 */
export function readSarifEvents(sarifPath, round, sourceName) {
  if (!fs.existsSync(sarifPath)) return [];
  const sarif = JSON.parse(fs.readFileSync(sarifPath, "utf8"));
  const events = [];

  for (const result of sarif.runs?.[0]?.results ?? []) {
    const action = readActionOfCheck(result.ruleId, result.properties?.scale);
    if (!action) continue;
    const location = result.locations?.[0];
    const region = location?.physicalLocation?.region ?? {};
    events.push({
      member: normalizeMember(location?.logicalLocations?.[0]?.fullyQualifiedName ?? result.properties?.abstraction ?? ""),
      action,
      kind: SOURCE_KINDS.PLUGIN,
      source: `${sourceName} ${result.ruleId}`,
      round,
      file: location?.physicalLocation?.artifactLocation?.uri,
      lines: listLinesOfRegion(region),
      detail: String(result.message?.text ?? ""),
    });
  }

  return events;
}

function readActionOfCheck(checkId, scale) {
  if (checkId === "S5") return WIDE_SCALES.has(String(scale).toUpperCase()) ? ACTIONS.SPLIT : ACTIONS.EXTRACT;
  return ACTION_OF_CHECK[checkId] ?? null;
}

function listLinesOfRegion(region) {
  if (!region.startLine) return [];
  const lines = [];
  for (let line = region.startLine; line <= (region.endLine ?? region.startLine); line += 1) lines.push(line);
  return lines;
}

/**
 * A local is kept as a member of its method, written method.local, so it never meets the method itself.
 * @param {string} name
 * @returns {string}
 */
export function normalizeMember(name) {
  const text = String(name).replace(/\(.*\)$/, "").trim();
  const local = LOCAL_IN_MEMBER.exec(text);
  return local ? `${local[2]}.${local[1]}` : text;
}

/**
 * The stops of 1 plan, each with the group check or self-check finding it cites, so a finding and its stop count once.
 * @param {string} stopsPath
 * @returns {Array<{ group: number, at: string, reason: string, says: string, cited: { review: string, number: number } | null }>}
 */
export function readStops(stopsPath) {
  if (!fs.existsSync(stopsPath)) return [];

  return JSON.parse(fs.readFileSync(stopsPath, "utf8")).filter((entry) => entry.stop).map((entry) => {
    const cited = CITED_FINDING.exec(String(entry.stop.says ?? ""));
    return {
      group: entry.group,
      at: String(entry.stop.at ?? ""),
      reason: String(entry.stop.reason ?? ""),
      says: String(entry.stop.says ?? ""),
      cited: cited ? { review: cited[1], number: Number(cited[2]) } : null,
    };
  });
}

/**
 * @param {ReturnType<typeof readStops>} stops
 * @param {Round} round
 * @param {string} sourceName
 * @returns {DirectionEvent[]}
 */
export function readWriterStopEvents(stops, round, sourceName) {
  const events = [];

  for (const stop of stops) {
    if (stop.cited) continue;
    const action = findActionOfText(stop.says);
    if (!action) continue;
    events.push({ member: normalizeMember(stop.at), action, kind: SOURCE_KINDS.WRITER, source: `${sourceName} (${stop.reason})`, round, detail: stop.says });
  }

  return events;
}

/**
 * @param {string} reviewPath the review.md of 1 group check
 * @param {{ group: number, round: Round, sourceName: string, stops: ReturnType<typeof readStops>, findMemberInFile: (file: string, text: string) => string }} context
 * @returns {DirectionEvent[]}
 */
export function readGroupCheckEvents(reviewPath, { group, round, sourceName, stops, findMemberInFile }) {
  if (!fs.existsSync(reviewPath)) return [];
  const events = [];
  let entry = null;

  for (const line of fs.readFileSync(reviewPath, "utf8").split("\n")) {
    const entryStart = GROUP_CHECK_ENTRY.exec(line);
    if (entryStart) {
      entry = { number: Number(entryStart[1]), file: entryStart[2], line: Number(entryStart[3]) };
      continue;
    }

    const finding = GROUP_CHECK_FINDING.exec(line);
    if (!entry || !finding) continue;
    const [, review, text] = finding;
    const action = findActionOfText(text);
    if (!action) continue;
    const stop = stops.find((candidate) => candidate.group === group && candidate.cited?.review === "group check" && candidate.cited.number === entry.number);
    const member = stop?.at || NAMED_MEMBER.exec(text)?.[1] || findMemberInFile(entry.file, text);
    events.push({
      member: normalizeMember(member),
      action,
      kind: review === "code-review" ? SOURCE_KINDS.CLIENT : SOURCE_KINDS.PLUGIN,
      source: `${sourceName} ${review} #${entry.number}`,
      round,
      file: entry.file,
      lines: [entry.line],
      detail: text,
    });
  }

  return events;
}

/**
 * @param {string} findingsPath a code-review-findings.json of a closing review
 * @param {Round} round
 * @returns {DirectionEvent[]}
 */
export function readCodeReviewEvents(findingsPath, round) {
  if (!fs.existsSync(findingsPath)) return [];
  const events = [];

  for (const finding of JSON.parse(fs.readFileSync(findingsPath, "utf8"))) {
    const action = findActionOfText(finding.summary) ?? (finding.rule === "naming" ? ACTIONS.RENAME : null);
    if (!action) continue;
    events.push({ member: normalizeMember(finding.displayName ?? ""), action, kind: SOURCE_KINDS.CLIENT, source: `${round.label} code-review ${finding.rule}`, round, file: finding.file, detail: String(finding.summary ?? "") });
  }

  return events;
}

/**
 * @param {string} reportPath a check-conventions-report.md
 * @param {Round} round
 * @returns {DirectionEvent[]}
 */
export function readConventionsReportEvents(reportPath, round) {
  if (!fs.existsSync(reportPath)) return [];
  const events = [];

  for (const entry of listConventionsEntries(fs.readFileSync(reportPath, "utf8"))) {
    const action = findActionOfText(entry.text);
    if (!action) continue;
    events.push({ member: normalizeMember(entry.member), action, kind: SOURCE_KINDS.PLUGIN, source: `${round.label} check-conventions`, round, file: entry.file, lines: [entry.line], detail: entry.text });
  }

  return events;
}

function listConventionsEntries(reportText) {
  const entries = [];

  for (const line of reportText.split("\n")) {
    const start = CONVENTIONS_ENTRY.exec(line);
    if (start) {
      entries.push({ member: start[1], file: start[2], line: Number(start[3]), text: start[4] });
      continue;
    }
    const lastEntry = entries[entries.length - 1];
    if (!lastEntry || lastEntry.closed) continue;
    if (/^\s+- /.test(line)) lastEntry.text += ` ${line.trim()}`;
    if (/^#/.test(line)) lastEntry.closed = true;
  }

  return entries;
}
