import { liesInAnotherApplication, readApplicationName } from "../../../code/index.mjs";
import { POSSIBLE_PLACES_OF_THE_SAME_DECISION } from "../../../enrichments/declarations/PossiblePlacesOfTheSameDecision.mjs";
import { fitsOnOnePage, formatListFileLine } from "./ListFile.mjs";
import { formatModuleWords } from "./ReadAtList.mjs";
import { countLeftOut, formatCountedWord, formatLineWithItsText, formatPlace, formatPlaceWithItsText, formatRootLine, holdsTheRole, listNames, quote } from "./ShownLines.mjs";

const NAME_STEMS = "NAME_STEMS";

const MATCHING_KEY = "MATCHING_KEY";

const readCount = (item, role) => item.items.findByRole(role)?.value;

const HEAD_WRITER_BY_KIND_MAP = new Map([
  [NAME_STEMS, ({ name }) => `Name stems of ${quote(name)}`],
  ["LITERAL", ({ name }) => `Literal ${quote(name)}`],
  ["WINDOW", ({ name }) => `Window of ${quote(name)}`],
  ["READ_IDENTIFIER", ({ name }) => `Identifier ${quote(name)}`],
  ["SHARED_READS", ({ name }) => `Shared reads ${quote(name)}`],
  ["DERIVED_VALUE", ({ name }) => `Derived from ${quote(name)}`],
  [MATCHING_KEY, ({ name }) => `Matching key ${quote(name)}`],
  ["TWIN_MEMBERS", sameWords => `Near twin ${quote(sameWords.name)} · ${readCount(sameWords, "sharedMemberCount")} of ${readCount(sameWords, "memberCount")} members shared`],
]);

function writeHead(sameWords) {
  const writeHeadOfTheKind = HEAD_WRITER_BY_KIND_MAP.get(sameWords.kind);
  if (writeHeadOfTheKind === undefined) throw new Error(`a place list entry of kind ${sameWords.kind} has no head`);
  return writeHeadOfTheKind(sameWords);
}

// Names of classes share words by habit, so the words of a class name lead to no other place of a decision.
export const listSameWords = judged => judged.listItems(POSSIBLE_PLACES_OF_THE_SAME_DECISION, "sameWords")
  .filter(sameWords => holdsTheRole(sameWords, "foundPlace"))
  .filter(({ kind }) => !(judged.isAClass && kind === NAME_STEMS));

class PlaceWords {
  #ownPath;
  #homeRoot;
  #applicationRoots;

  constructor({ ownPath, homeRoot, applicationRoots }) {
    this.#ownPath = ownPath;
    this.#homeRoot = homeRoot;
    this.#applicationRoots = applicationRoots;
  }

  format(found) {
    const { source } = found.place;
    if (liesInAnotherApplication(this.#ownPath, source, this.#applicationRoots)) return `application ${quote(readApplicationName(source, this.#applicationRoots))}`;
    return formatModuleWords(found, this.#homeRoot);
  }

  formatWithThePlace(found) {
    return `${this.format(found)} · ${formatPlaceWithItsText(found)}`;
  }
}

const readFileName = source => source.split("/").pop();

const createCopyKey = ({ place, text }) => `${readFileName(place.source)}\u0000${text}`;

// A line that stands also in another file of the same name is shown below the first one.
function splitOffTheCopies(foundPlaces) {
  const firstSourceByCopyKeyMap = new Map();
  const originals = [];
  const copies = [];
  for (const found of foundPlaces) {
    const firstSource = firstSourceByCopyKeyMap.get(createCopyKey(found));
    if (firstSource !== undefined && firstSource !== found.place.source) {
      copies.push({ found, firstSource });
      continue;
    }
    if (firstSource === undefined) firstSourceByCopyKeyMap.set(createCopyKey(found), found.place.source);
    originals.push(found);
  }
  return { originals, copies };
}

function createLinesOfAText([text, places], lead, copies, placeWords) {
  const [{ place: { source } }] = places;
  return [
    `${lead}${places.map(({ place }) => place.fromLine).join(", ")}: ${text}`,
    ...copies.filter(({ firstSource, found }) => firstSource === source && found.text === text).map(({ found }) => `    also ${placeWords.format(found)} · ${formatPlace(found.place)}`),
  ];
}

function createLinesOfTheFoundPlaces(foundPlaces, placeWords) {
  const { originals, copies } = splitOffTheCopies(foundPlaces);
  const placesBySourceMap = Map.groupBy(originals, ({ place }) => place.source);
  return [...placesBySourceMap].flatMap(([source, places]) => {
    const placesByTextMap = Map.groupBy(places, ({ text }) => text);
    return [...placesByTextMap].flatMap((textAndPlaces, index) => createLinesOfAText(textAndPlaces, index === 0 ? `- ${placeWords.format(places[0])} · ${source}:` : "  ", copies, placeWords));
  });
}

const createLinesOfTheLeftOut = (item, name, singular, plural) => {
  const count = countLeftOut(item, name);
  return count > 0 ? [`Left out: ${formatCountedWord(count, singular, plural)}`] : [];
};

const createLinesUnderAHead = (head, lines, linesOfTheLeftOut) => (lines.length > 0 ? [`${head}:`, ...lines, ...linesOfTheLeftOut] : [`${head}: none`]);

const createLinesOfTheUses = (uses, placeWords) => createLinesUnderAHead(
  `Named in other modules · ${quote(uses.name)}`,
  uses.items.listByRole("foundPlace").map(found => `- ${placeWords.formatWithThePlace(found)}`),
  createLinesOfTheLeftOut(uses, "places", "file", "files"),
);

function createLinesOfAMapping(mapping, placeWords) {
  const builtAt = mapping.items.findByRole("builtAt");
  return [`- ${placeWords.formatWithThePlace(mapping)}`, ...(builtAt === undefined ? [] : [`  ${formatLineWithItsText(builtAt)}`])];
}

const createLinesOfTheMappings = (mappings, placeWords) => createLinesUnderAHead(
  `Mapped between ${listNames(mappings, "typeName").map(quote).join(" and ")}`,
  mappings.items.listByRole("mapping").flatMap(mapping => createLinesOfAMapping(mapping, placeWords)),
  createLinesOfTheLeftOut(mappings, "mappings", "mapping", "mappings"),
);

const createLinesOfTheTwin = (sameWords, placeWords) => [
  ...sameWords.items.listByRole("usesInOtherModules").flatMap(uses => createLinesOfTheUses(uses, placeWords)),
  ...sameWords.items.listByRole("mappingsOfThe2Types").flatMap(mappings => createLinesOfTheMappings(mappings, placeWords)),
];

function createLinesOfAMatchingKey(sameWords, placeWords) {
  const lines = sameWords.items.listByRole("foundPlace").map(found => {
    const { name, value } = found.items.findByRole("usedAs");
    return `- ${value} ${quote(name)} · ${placeWords.formatWithThePlace(found)}`;
  });
  return [`${writeHead(sameWords)}:`, ...lines];
}

// The search stopped where something is left out and nobody counted it.
const isStoppedAtTheLimit = sameWords => sameWords.items.listByRole("leftOut").some(({ value }) => value === undefined);

function createLinesOfTheSameWords(sameWords, freshPlaces, placeWords) {
  if (sameWords.kind === MATCHING_KEY) return createLinesOfAMatchingKey(sameWords, placeWords);

  const isStopped = isStoppedAtTheLimit(sameWords);
  if (freshPlaces.length === 0 && !isStopped) return [];
  const head = writeHead(sameWords);
  return [
    ...(freshPlaces.length > 0 ? [`${head}:`, ...createLinesOfTheFoundPlaces(freshPlaces, placeWords)] : [`${head}: listed above`]),
    ...(isStopped ? ["Stopped: line limit"] : []),
    ...createLinesOfTheTwin(sameWords, placeWords),
  ];
}

function createScopeLine(judged) {
  const [family] = judged.listItems(POSSIBLE_PLACES_OF_THE_SAME_DECISION, "searchedLanguageFamily");
  if (family === undefined) return [];
  const minifiedCount = countLeftOut(judged.findEnrichment(POSSIBLE_PLACES_OF_THE_SAME_DECISION), "minified files");
  return [[`Language family: ${family.name}`, ...(minifiedCount ? [`minified skipped: ${minifiedCount}`] : [])].join(" · ")];
}

const readHomeRoot = judged => judged.listItems(POSSIBLE_PLACES_OF_THE_SAME_DECISION, "moduleRoot")[0]?.place.source ?? "";

function createPlaceListLines(judged, { applicationRoots = [] }) {
  const placeWords = new PlaceWords({ ownPath: judged.path, homeRoot: readHomeRoot(judged), applicationRoots });
  const listedPlaces = new Set();
  const lines = listSameWords(judged).flatMap(sameWords => {
    const freshPlaces = sameWords.items.listByRole("foundPlace").filter(({ place }) => !listedPlaces.has(formatPlace(place)));
    freshPlaces.forEach(({ place }) => listedPlaces.add(formatPlace(place)));
    return createLinesOfTheSameWords(sameWords, freshPlaces, placeWords);
  });
  return lines.length > 0 ? [...createScopeLine(judged), ...lines] : [];
}

const PLACE_LIST = "Place list";

const formatList = (lines, given) => (fitsOnOnePage(lines)
  ? [`${PLACE_LIST}:`, ...lines]
  : [formatListFileLine(PLACE_LIST, given.writeFileBeside(`${lines.join("\n")}\n`), lines.length)]);

// The module of the abstraction and the other places that may hold the same decision.
export function formatPlaceList(judged, given) {
  const homeRoot = readHomeRoot(judged);
  const lines = createPlaceListLines(judged, given.runFacts);
  return {
    homeModule: homeRoot ? `Module: ${quote(homeRoot)}` : "Module: none found",
    placeList: lines.length > 0 ? [...formatList(lines, given), formatRootLine(given.runFacts)].join("\n") : "",
  };
}
