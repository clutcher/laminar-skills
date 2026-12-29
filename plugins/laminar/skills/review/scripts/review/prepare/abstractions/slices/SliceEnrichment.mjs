import { CHANGE_MODES } from "../../../../code/index.mjs";
import { SLICE } from "../../../../enrichments/declarations/Slice.mjs";
import { FROM_THE_CHANGE_ONLY, isAStoppedLine } from "../../formats/SliceFormat.mjs";
import { createEnrichmentAbout, createItem, createLeftOut, createMark, createPlace, createSearchedOnlyThePatch, listIdsOfTheTarget } from "../walks/enrichments/ItemForms.mjs";

const PLACED_LINE_PATTERN = /^([^\s:]+):(\d+):\s?([\s\S]*)$/;
const NUMBERED_LINE_PATTERN = /^(\d+):\s?([\s\S]*)$/;

export class SliceLineStop extends Error {}

function readPlacedLine(line, ownPath) {
  const placed = PLACED_LINE_PATTERN.exec(line);
  if (placed) return { source: placed[1], lineNumber: Number(placed[2]), text: placed[3], written: `${placed[1]}:${placed[2]}: ${placed[3]}` };
  const numbered = NUMBERED_LINE_PATTERN.exec(line);
  return numbered ? { source: ownPath, lineNumber: Number(numbered[1]), text: numbered[2], written: `${numbered[1]}: ${numbered[2]}` } : null;
}

// A line with no number is a text that the script made. A numbered line must read back as it stands, or a message would show another text.
function createLineItem(line, ownPath) {
  const read = readPlacedLine(line, ownPath);
  if (!read) return { role: "line", text: line };
  if (read.written !== line) throw new SliceLineStop(`the line of the slice of ${ownPath} does not read back as it stands: ${line}`);
  return { role: "line", place: createPlace(read.source, read.lineNumber), text: read.text };
}

// A cut list says so in a line of its own, which belongs to the line before it, or to the section where none stands before it.
function createItemsOfTheSection(lines, ownPath) {
  const items = [];
  for (const line of lines) {
    if (isAStoppedLine(line)) {
      const cut = createLeftOut("lines", undefined, line);
      if (items.at(-1)?.role === "line") items.at(-1).items = [cut];
      else items.push(cut);
    } else {
      items.push(line === FROM_THE_CHANGE_ONLY ? { role: "searchedOnlyThePatch" } : createLineItem(line, ownPath));
    }
  }
  return items;
}

const createSectionItem = ownPath => ({ section, lines, joinsAnotherApplication }) => createItem("section", { name: section },
  [...createItemsOfTheSection(lines, ownPath), ...createMark("joinsAnotherApplication", joinsAnotherApplication)]);

export function createEnrichmentsOfTheSlice(abstraction, { mode }) {
  const { slice, path } = abstraction;
  if (!slice) return [];
  const items = [
    ...slice.sections.map(createSectionItem(path)),
    ...(slice.sourceRoot ? [{ role: "sourceFolder", place: createPlace(slice.sourceRoot) }] : []),
    ...(slice.leftOutSections ?? []).map(name => createLeftOut(name)),
    ...createSearchedOnlyThePatch(mode === CHANGE_MODES.PATCH),
  ];
  return [createEnrichmentAbout(SLICE, listIdsOfTheTarget(abstraction), items)];
}
