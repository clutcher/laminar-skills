import { PATH_BEHIND_THE_ENTRY_METHOD, PATH_FROM_THE_ENTRY_METHOD } from "../../../enrichments/declarations/BoundaryPath.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { fenceLines, formatChangeWord, formatSpanInItsSource, listLines, listPlacesOfTheLines } from "./RelationText.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { formatPlace, formatPlaceWithItsText, formatRootLine, holdsTheRole, joinBlocks, listNames, quote } from "./ShownLines.mjs";

const EVERY_FILE_NAMED = "";

const formatCallBelow = call => `- ${quote(call.name)} · ${formatPlaceWithItsText(call)}`;

function formatEntryMethod(entryMethod) {
  const callsBelow = entryMethod.items.listByRole("callBelow");
  const shownWords = holdsTheRole(entryMethod, "showsOnlyTheSignatureAndTheCall") ? "signature and call lines" : "lines to the call";
  return [
    `Entry: ${quote(entryMethod.name)} · ${formatSpanInItsSource(entryMethod.place)} · ${shownWords}`,
    fenceLines(listLines(entryMethod)),
    ...(callsBelow.length > 0 ? ["Calls below the entry:", ...callsBelow.map(formatCallBelow)] : ["Calls below the entry: none"]),
  ].join("\n");
}

const formatPassedTo = passedTo => [
  `Passed to: ${quote(passedTo.name)} · ${formatSpanInItsSource(passedTo.place)} · called at line ${passedTo.items.findByRole("calledAt").place.fromLine}`,
  fenceLines(listLines(passedTo)),
].join("\n");

const listPlacesOfAnEntryMethod = entryMethod => [...listPlacesOfTheLines(entryMethod), ...entryMethod.items.listByRole("callBelow").map(({ place }) => place)];

// The 2 kinds of a boundary path: the ways from an entry to the abstraction, and the ways behind an abstraction that is the entry itself.
export const BOUNDARY_PATHS = Object.freeze([
  Object.freeze({ declaration: PATH_FROM_THE_ENTRY_METHOD, kindWord: "inner", role: "entryMethod", countWord: "Entry methods", formatWay: formatEntryMethod, listPlaces: listPlacesOfAnEntryMethod }),
  Object.freeze({ declaration: PATH_BEHIND_THE_ENTRY_METHOD, kindWord: "entry", role: "passedTo", countWord: "Passed to", formatWay: formatPassedTo, listPlaces: listPlacesOfTheLines }),
]);

function formatSink(sink) {
  const calledOn = listNames(sink, "calledOn");
  return `- ${quote(sink.name)} · ${formatPlace(sink.place)} · call ${quote(sink.items.findByRole("call").name)}${calledOn.length > 0 ? ` on ${calledOn.map(quote).join(", ")}` : ""} · code: ${sink.text}`;
}

function formatUnderReview(judged, shownLines) {
  const { fromLine, toLine = fromLine } = judged.place;
  const lineCount = toLine - fromLine + 1;
  const cutWords = shownLines.length < lineCount ? ` · first ${shownLines.length} of ${lineCount} lines` : "";
  return [`Under review: ${quote(judged.shownName)} · ${judged.scale} · ${formatSpanInItsSource(judged.place)} · ${formatChangeWord(judged.changeWord)}${cutWords}`, fenceLines(shownLines)].join("\n");
}

export function writeBoundaryPathText(target, judgeCall, given) {
  const judged = new JudgedAbstraction(target, given);
  const { declaration, kindWord, role, countWord, formatWay, listPlaces } = BOUNDARY_PATHS.find(each => judged.findEnrichment(each.declaration) !== undefined);
  const boundaryPath = judged.findEnrichment(declaration);
  const ways = boundaryPath.items.listByRole(role);
  const sinks = boundaryPath.items.listByRole("sink");
  return joinBlocks([
    [`### ${judgeCall.id} · boundary path ${quote(judged.shownName)}`, formatRootLine(given.runFacts), `Kind: ${kindWord} · ${countWord}: ${ways.length} · Sinks: ${sinks.length}`].join("\n"),
    formatUnderReview(judged, listLines(boundaryPath)),
    ...ways.map(formatWay),
    sinks.length > 0 ? ["Sinks:", ...sinks.map(formatSink)].join("\n") : "Sinks: none",
    new ChangedLinesOfAMessage(given.enrichments).formatLine(EVERY_FILE_NAMED, [...listPlacesOfTheLines(boundaryPath), ...ways.flatMap(listPlaces), ...sinks.map(({ place }) => place)]),
  ]);
}
