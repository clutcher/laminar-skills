import { FROM_THE_CHANGE_ONLY } from "../../prepare/formats/SliceFormat.mjs";
import { LINE_OF_A_LISTED_FILE } from "./ChangedLinesOfAMessage.mjs";
import { formatLineWithItsText, formatPlace, formatPlaceWithItsText, holdsTheRole } from "./ShownLines.mjs";

const SECTIONS_THAT_ALWAYS_SHOW_THE_PATH = new Set([
  "references", "sameWordTypes", "interface", "implementation", "inOutMethod",
  "existingTypeHeads", "shapeTypeHeads", "shapeCalledBodies", "shapeOwnConstantValues", "shapeConstantValues", "shapeConstantsWithNoValue", "shapeConstantsNotRead",
]);

const MODULE_ROOT = "moduleRoot";

const FILE_LIST_SECTIONS = new Set(["fileList", "otherInnerAbstractions", MODULE_ROOT, "moduleShape", "moduleTree", "createdSubfolders", "applicationRoot"]);

const STOPPED_LINE_PATTERN = /^Stopped: limit \d+$/;

const CREATED_SUBFOLDER_LABEL = "subfolder: ";

const CREATED_SUBFOLDER_LABEL_PATTERN = /^subfolder: /;

const readListedPath = text => text.trim().replace(CREATED_SUBFOLDER_LABEL_PATTERN, "").replace(/ · .*$/, "").replace(/\/+$/, "");

const listWordsOfTheLimits = item => item.items.listByRole("leftOut").map(({ text }) => ({ text }));

const listLinesOfTheItem = section => [
  ...(holdsTheRole(section, "searchedOnlyThePatch") ? [{ text: FROM_THE_CHANGE_ONLY }] : []),
  ...listWordsOfTheLimits(section),
  ...section.items.listByRole("line").flatMap(line => [{ text: line.text, place: line.place }, ...listWordsOfTheLimits(line)]),
];

// 1 section of a slice with the lines that a message shows. A line with no place is a text that the script made.
export const createShownSection = section => ({
  name: section.name,
  lines: listLinesOfTheItem(section),
  joinsAnotherApplication: section.items.findByRole("joinsAnotherApplication") !== undefined,
});

export function formatSliceLine({ place, text }, sectionName, ownSource) {
  if (place === undefined) return text;
  const isPathShown = place.source !== ownSource || SECTIONS_THAT_ALWAYS_SHOW_THE_PATH.has(sectionName);
  return isPathShown ? formatPlaceWithItsText({ place, text }) : formatLineWithItsText({ place, text });
}

function readShownPlace({ place, text }, sectionName) {
  if (STOPPED_LINE_PATTERN.test(text)) return undefined;
  return FILE_LIST_SECTIONS.has(sectionName) ? { source: readListedPath(text), fromLine: LINE_OF_A_LISTED_FILE } : place;
}

export const listShownPlaces = sections => sections
  .flatMap(({ name, lines }) => lines.map(line => readShownPlace(line, name)))
  .filter(place => place?.source);

const REPEATING_SECTION = "references";

const createLineKey = ({ place, text }) => (place === undefined ? text : formatPlace(place));

// A reference that an earlier section shows already is left out, and with it a section that shows nothing else.
export function leaveOutRepeatedReferences(sections) {
  const shownBefore = new Set();
  const kept = [];
  for (const section of sections) {
    const lines = section.name === REPEATING_SECTION ? section.lines.filter(line => !shownBefore.has(createLineKey(line))) : section.lines;
    section.lines.forEach(line => shownBefore.add(createLineKey(line)));
    if (lines.length > 0) kept.push({ ...section, lines });
  }
  return kept;
}

export const readPathFromTheSourceFolder = (folder, sourceFolder) => (sourceFolder && folder.startsWith(`${sourceFolder}/`) ? folder.slice(sourceFolder.length + 1) : folder);

const NAMED_REST_PATTERN = /^[^\s·]/;

function formatListedPath(text, sourceFolder) {
  const label = text.startsWith(CREATED_SUBFOLDER_LABEL) ? CREATED_SUBFOLDER_LABEL : "";
  const rest = text.slice(label.length);
  const shortened = readPathFromTheSourceFolder(rest, sourceFolder);
  return shortened !== rest && NAMED_REST_PATTERN.test(shortened) ? `${label}${shortened}` : text;
}

function formatSectionLine(line, sectionName, { ownSource, sourceFolder }) {
  const text = formatSliceLine(line, sectionName, ownSource);
  const isListed = FILE_LIST_SECTIONS.has(sectionName) && sectionName !== MODULE_ROOT;
  return sourceFolder && isListed ? formatListedPath(text, sourceFolder) : text;
}

// The paths of a file list start at the source folder where the message names one.
export const formatSliceBlock = (sections, { ownSource, sourceFolder }) => [
  "Slice:",
  "```",
  ...sections.flatMap(({ name, lines }) => [`--- ${name}`, ...lines.map(line => formatSectionLine(line, name, { ownSource, sourceFolder }))]),
  "```",
].join("\n");
