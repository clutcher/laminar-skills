import fs from "node:fs";
import path from "node:path";
import { writeJsonFile } from "../../files/jsonFile.mjs";
import { DocumentExtractStop } from "./DocumentExtractStop.mjs";
import { DocumentOutline, OUTLINE_FILE } from "../extract/DocumentOutline.mjs";
import { createReadingsOfTheMentions, findOwnerOfTheBody } from "./EndpointMentions.mjs";
import { addStatesToTheirClosedSets } from "./StatesOfAClosedSet.mjs";
import { readBlock } from "./readers/ReaderRegistry.mjs";
import { JSON_READER } from "./readers/contracts/JsonReader.mjs";
import { PartForm, createBlockOfThePart } from "../extract/StatedParts.mjs";
import { createTextGroups } from "./text/TextGroups.mjs";

const FORMS_OF_A_BLOCK = Object.freeze([PartForm.FENCED_BLOCK, PartForm.PICTURE]);

const readBlockOfThePart = (sourceLines, part) => readBlock(createBlockOfThePart(sourceLines, part));

function createReadingOfTheBlock(sourceLines, statedParts, part) {
  const block = createBlockOfThePart(sourceLines, part);
  const ownerOfTheBody = JSON_READER.formWords.includes(block.formWord) ? findOwnerOfTheBody(sourceLines, statedParts, part, otherPart => readBlockOfThePart(sourceLines, otherPart)) : undefined;
  return { ...readBlock({ ...block, ownerOfTheBody }), form: block.formWord || undefined };
}

function listBlockReadings(outline) {
  const statedParts = outline.listStatedParts();
  const readings = statedParts.filter(part => FORMS_OF_A_BLOCK.includes(part.form)).map(part => createReadingOfTheBlock(outline.lines, statedParts, part));
  return [...addStatesToTheirClosedSets(readings), ...createReadingsOfTheMentions(outline.lines, statedParts)];
}

export function writeOutlineFiles(runFolder, sourcePath) {
  if (!fs.existsSync(sourcePath)) throw new DocumentExtractStop(`the source ${sourcePath} does not exist`);
  const outline = DocumentOutline.readFromMarkdown(sourcePath);
  const textGroups = createTextGroups(outline, outline.listStatedParts());
  fs.mkdirSync(runFolder, { recursive: true });
  writeJsonFile(path.join(runFolder, OUTLINE_FILE), outline.createOutlineJson({ textGroups, blockReadings: listBlockReadings(outline) }));
  return [OUTLINE_FILE];
}
