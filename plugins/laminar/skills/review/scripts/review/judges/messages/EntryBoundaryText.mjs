import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { ENTRY_BOUNDARY } from "../../../enrichments/declarations/EntryBoundary.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { fenceLines, formatChangeWord, formatNames, formatSpanInItsSource, listLines, listPlacesOfTheLines } from "./RelationText.mjs";
import { formatPlace, formatRootLine, holdsTheRole, joinBlocks, listNames, quote } from "./ShownLines.mjs";

const EVERY_FILE_NAMED = "";

const WORDS_OF_A_FIELD = Object.freeze({ kind: "GraphQL field", count: "Fields", fill: "Fill", reached: "Query", reachedPlaces: "query places" });

const WORDS_OF_AN_ENDPOINT = Object.freeze({ kind: "REST endpoint", count: "Endpoints", fill: "Served by", reached: "Call", reachedPlaces: "call places" });

const findRoute = entryBoundary => entryBoundary.items.findByRole("route");

const readWords = entryBoundary => (findRoute(entryBoundary) === undefined ? WORDS_OF_A_FIELD : WORDS_OF_AN_ENDPOINT);

const formatNameBefore = name => (name === undefined ? "" : `${quote(name)} · `);

const groupBySource = lines => [...Map.groupBy(lines, ({ place }) => place.source)];

const listBlocksOfTheDeclaredLines = (words, lines) => groupBySource(lines).flatMap(([source, declaredLines]) => [`${words}: ${source}`, fenceLines(declaredLines)]);

const listDeclaredLines = item => item.items.listByRole("declaredLine");

const listDeclaredInTheFile = item => item.items.listByRole("declaredInTheFile");

const formatDeclaredInAnotherFile = item => listBlocksOfTheDeclaredLines("Declared in another file", listDeclaredLines(item));

const formatConditionCall = call => [
  `Condition call: ${quote(call.name)} · ${formatSpanInItsSource(call.place)}`,
  fenceLines(listLines(call)),
  ...listBlocksOfTheDeclaredLines("Declared in the file", listDeclaredInTheFile(call)),
  ...formatDeclaredInAnotherFile(call),
].join("\n");

const listConditionCalls = fill => fill.items.listByRole("conditionCall");

const listBlocksOfAFill = (fill, words) => [
  [`${words.fill}: ${formatNameBefore(fill.name)}${formatSpanInItsSource(fill.place)}`, fenceLines(listLines(fill)), ...formatDeclaredInAnotherFile(fill)].join("\n"),
  ...listConditionCalls(fill).map(formatConditionCall),
];

const listFills = entryBoundary => entryBoundary.items.listByRole("fill");

const listBlocksOfTheFills = (entryBoundary, words) => (listFills(entryBoundary).length > 0 ? listFills(entryBoundary).flatMap(fill => listBlocksOfAFill(fill, words)) : [`${words.fill}: none found`]);

const formatReachedAt = (reachedAt, words) => [`${words.reached}: ${formatPlace(reachedAt.place)}`, fenceLines(listLines(reachedAt))].join("\n");

function formatReadAt(readAt) {
  const isInTheFile = ({ place }) => place.source === readAt.place.source;
  const declaredLines = listDeclaredLines(readAt);
  return [
    `Read: ${formatNameBefore(readAt.items.findByRole("method")?.name)}${formatPlace(readAt.place)}${holdsTheRole(readAt, "mayDecide") ? " · decision" : ""}`,
    fenceLines(listLines(readAt)),
    ...listBlocksOfTheDeclaredLines("Declared above", declaredLines.filter(isInTheFile)),
    ...listBlocksOfTheDeclaredLines("Declared in another file", declaredLines.filter(line => !isInTheFile(line))),
  ].join("\n");
}

function listBlocksOfACaller(caller, words) {
  const reached = caller.items.listByRole("reachedAt");
  const read = caller.items.listByRole("readAt");
  return [
    `Caller application: ${caller.name} · ${words.reachedPlaces}: ${reached.length} · read places: ${read.length}`,
    ...reached.map(reachedAt => formatReachedAt(reachedAt, words)),
    ...read.map(formatReadAt),
  ];
}

const findDeclaredType = comparedField => comparedField.items.findByRole("declaredType");

function formatComparedField(comparedField) {
  const declaredType = findDeclaredType(comparedField);
  return [
    `Schema type: ${quote(comparedField.name)} · ${quote(comparedField.items.findByRole("type").name)} · ${formatPlace(comparedField.place)}`,
    fenceLines(listLines(comparedField)),
    ...(declaredType === undefined ? [] : [`Declared type: ${declaredType.kind} ${quote(declaredType.name)} · ${formatSpanInItsSource(declaredType.place)}`, fenceLines(listLines(declaredType))]),
  ].join("\n");
}

const STOPPED_PLACES = "places";

const listStops = entryBoundary => entryBoundary.items.listByRole("leftOut").filter(({ name }) => name === STOPPED_PLACES).map(({ text }) => text);

const listCallers = entryBoundary => entryBoundary.items.listByRole("callerApplication");

const listComparedFields = entryBoundary => entryBoundary.items.listByRole("comparedField");

function formatEntryBoundary(entryBoundary, judged) {
  const route = findRoute(entryBoundary);
  const routeWords = route === undefined ? "" : `${[route.name, route.value].filter(Boolean).join(" ")} · `;
  return [
    `Entry boundary: ${quote(judged.shownName)} · ${routeWords}${formatPlace(listLines(entryBoundary)[0].place)} · ${formatChangeWord(judged.changeWord)}`,
    ...(route === undefined ? [`Same name on other types: ${formatNames(listNames(entryBoundary, "typeWithTheSameName"))}`] : []),
    fenceLines(listLines(entryBoundary)),
  ].join("\n");
}

function listBlocksOfAnEntryBoundary({ entryBoundary, judged }, words) {
  const stops = listStops(entryBoundary);
  return [
    formatEntryBoundary(entryBoundary, judged),
    ...listComparedFields(entryBoundary).map(formatComparedField),
    ...listBlocksOfTheFills(entryBoundary, words),
    ...listCallers(entryBoundary).flatMap(caller => listBlocksOfACaller(caller, words)),
    `Stopped: ${stops.length > 0 ? stops.join(", ") : "none"}`,
  ];
}

const listPlacesOfAFill = fill => [fill, ...listConditionCalls(fill)].flatMap(item => [...listLines(item), ...listDeclaredInTheFile(item), ...listDeclaredLines(item)]).map(({ place }) => place);

const listPlacesOfACaller = caller => ["reachedAt", "readAt"].flatMap(role => caller.items.listByRole(role)).flatMap(item => [...listLines(item), ...listDeclaredLines(item)]).map(({ place }) => place);

const listPlacesOfAComparedField = comparedField => [comparedField, findDeclaredType(comparedField)].filter(item => item !== undefined).flatMap(listPlacesOfTheLines);

const listPlacesOfAnEntryBoundary = ({ entryBoundary }) => [
  ...listPlacesOfTheLines(entryBoundary),
  ...listComparedFields(entryBoundary).flatMap(listPlacesOfAComparedField),
  ...listFills(entryBoundary).flatMap(listPlacesOfAFill),
  ...listCallers(entryBoundary).flatMap(listPlacesOfACaller),
];

const createEntryBoundary = given => id => {
  const target = new TargetAbstractionIds([id]);
  return { entryBoundary: given.enrichments.findEnrichment(ENTRY_BOUNDARY, target), judged: new JudgedAbstraction(target, given) };
};

export function writeEntryBoundaryText(target, judgeCall, given) {
  const entryBoundaries = target.ids.map(createEntryBoundary(given));
  const [{ entryBoundary: firstEntryBoundary }] = entryBoundaries;
  const words = readWords(firstEntryBoundary);
  const enclosingType = firstEntryBoundary.items.findByRole("enclosingType");
  return joinBlocks([
    [
      `### ${judgeCall.id} · entry boundary ${quote(enclosingType.items.findByRole("displayName").name)}`,
      formatRootLine(given.runFacts),
      `Kind: ${words.kind} · Application: ${firstEntryBoundary.items.findByRole("application").name} · ${words.count}: ${entryBoundaries.length}`,
    ].join("\n"),
    ...entryBoundaries.flatMap(entryBoundary => listBlocksOfAnEntryBoundary(entryBoundary, words)),
    new ChangedLinesOfAMessage(given.enrichments).formatLine(EVERY_FILE_NAMED, entryBoundaries.flatMap(listPlacesOfAnEntryBoundary)),
  ]);
}
