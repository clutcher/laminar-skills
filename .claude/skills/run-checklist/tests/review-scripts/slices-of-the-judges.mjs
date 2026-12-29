import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { formatSliceLine } = await import(path.join(scripts, "review/judges/messages/SliceSections.mjs"));
const { writeTextOfTheJudge } = await import(path.join(scripts, "review/judges/messages/TextOfTheJudge.mjs"));

const SECTION_TITLE = "--- ";

const END_OF_A_BLOCK = "```";

// The lines that a message shows under the title of 1 section of its slice, or none where it shows no such section.
export function readSliceSection(text, sectionName) {
  const lines = text.split("\n");
  const start = lines.indexOf(`${SECTION_TITLE}${sectionName}`);
  if (start < 0) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex(line => line.startsWith(SECTION_TITLE) || line === END_OF_A_BLOCK);
  return end < 0 ? rest : rest.slice(0, end);
}

export const listSliceSectionNames = text => text.split("\n").filter(line => line.startsWith(SECTION_TITLE)).map(line => line.slice(SECTION_TITLE.length));

// What a judge would read about an abstraction for the given checks, also where the review asks it nothing.
export function writeTextForTheChecks(review, about, judgeType, checkIds) {
  const { target } = review.findJudgedAbstraction(about);
  return writeTextOfTheJudge(target, { id: "U1", judgeType, checkIds, target: { ids: target.ids } }, { ...review.given, target, writeFileBeside: text => text });
}

// Every line of 1 section of an abstraction, before any judge leaves a section out.
export const listLinesOfTheWholeSlice = (judged, sectionName) => judged.listSections()
  .filter(({ name }) => name === sectionName)
  .flatMap(({ lines }) => lines.map(line => formatSliceLine(line, sectionName, judged.path)));
