import { ENTRY_BOUNDARY } from "../../enrichments/declarations/EntryBoundary.mjs";
import { ENTRY_BOUNDARY_JUDGE } from "../../checks/JudgeType.mjs";

const LEFT_OUT_PLACES = "places";

const readLine = ({ place, text }) => ({ path: place.source, line: place.fromLine, text });

const readCallerPlace = ({ items, ...place }) => ({ ...readLine(place), mayDecide: items.findByRole("mayDecide") !== undefined, lines: items.listByRole("line").map(line => ({ line: line.place.fromLine, text: line.text })) });

const readCaller = ({ name, items }) => ({ application: name, reachedAt: items.listByRole("reachedAt").map(readCallerPlace), readAt: items.listByRole("readAt").map(readCallerPlace) });

const readFill = ({ name, place }) => ({ file: place.source, line: place.fromLine, shownName: name });

const listStoppedAt = items => items.listByRole("leftOut").filter(({ name, text }) => name === LEFT_OUT_PLACES && text !== undefined).map(({ text }) => text);

// 1 field of a schema or 1 endpoint, at the place of its record, with what fills it and who reads it.
function readEntryBoundary({ target, items }, abstractionsFile) {
  const [{ source, fromLine, toLine }] = abstractionsFile.findAbstractionOrDecision(target.ids[0]).places;
  return {
    path: source,
    line: fromLine,
    to: toLine ?? fromLine,
    application: items.findByRole("application").name,
    typesWithTheSameName: items.listByRole("typeWithTheSameName"),
    stoppedAt: listStoppedAt(items),
    fills: items.listByRole("fill").map(readFill),
    callers: items.listByRole("callerApplication").map(readCaller),
  };
}

export const listEntryBoundaries = ({ enrichments, abstractionsFile }) => enrichments.listEnrichments(ENTRY_BOUNDARY).map(enrichment => readEntryBoundary(enrichment, abstractionsFile));

export function listEntryBoundariesOfTheCode(code) {
  if (code.judgeType !== ENTRY_BOUNDARY_JUDGE) return [];
  const targetIds = code.judgeCall.target.ids;
  return code.enrichments.listEnrichments(ENTRY_BOUNDARY).filter(({ target }) => targetIds.includes(target.ids[0])).map(enrichment => readEntryBoundary(enrichment, code.abstractionsFile));
}
