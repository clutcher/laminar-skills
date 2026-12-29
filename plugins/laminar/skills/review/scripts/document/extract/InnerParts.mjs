import { namesTheSubject } from "../../abstractions/Abstraction.mjs";
import { createPiecesOfTheInternals, findPiecesOfTheInternals } from "../../enrichments/declarations/PiecesOfTheInternals.mjs";
import { DocumentOutline } from "./DocumentOutline.mjs";
import { isNestedUnderAListItem } from "./RuleLine.mjs";
import { PartForm } from "./StatedParts.mjs";
import { isAFolderTree, listPathsOfTheTree } from "./FolderTree.mjs";
import { readNameOfTheRow, removeNameMarks, splitIntoCells, startsARow } from "./text/TextBlocks.mjs";

const COLON_AT_THE_END = /:(?=(?:\*\*|__)?\s*$)/;

const BOLD_LABEL_AT_THE_START = /^\s*(?:(?:[-*+]|\d{1,9}[.)])\s+)?(?:\*\*|__)(.+?)(?:\*\*|__)/;

const END_MARK_OF_A_LABEL = /[:.]$/;

const FORMS_THAT_STAND_ALONE = Object.freeze([PartForm.PARAGRAPH, PartForm.FENCED_BLOCK, PartForm.PICTURE]);

const isBlank = line => line.trim() === "";

const createNameKey = name => (name === undefined || name === "" ? {} : { name });

class SectionSplit {
  constructor(outline, section) {
    this.outline = outline;
    this.section = section;
    this.partsOfTheSection = outline.listStatedParts().filter(({ place }) => place.fromLine > section.nameLine && place.toLine <= section.toLine);
  }

  listInnerParts() {
    const blocks = this.joinEachLeadWithItsBlock(this.listBlocksOfItsOwn());
    const ownParts = blocks.flatMap(block => this.splitTheBlock(block)).map(block => this.createInnerPart(block));
    const subsectionParts = this.outline.listSubsections(this.section).map(subsection => this.createInnerPartOfTheSubsection(subsection));
    return [...ownParts, ...subsectionParts];
  }

  listBlocksOfItsOwn() {
    const blocks = [];
    for (const part of this.partsOfTheSection.filter(({ place }) => place.toLine <= this.section.ownToLine)) {
      const block = blocks.at(-1);
      if (block !== undefined && this.belongsToTheBlock(part, block)) block.parts.push(part);
      else blocks.push({ parts: [part] });
    }
    return blocks;
  }

  belongsToTheBlock(part, { parts }) {
    const [{ form }] = parts;
    if (form === PartForm.LIST_ITEM) return part.form === PartForm.LIST_ITEM || this.isNested(part);
    if (FORMS_THAT_STAND_ALONE.includes(form) || part.form !== form) return false;
    return !this.outline.lines.slice(parts.at(-1).place.toLine, part.place.fromLine - 1).some(isBlank);
  }

  isNested(part) {
    return isNestedUnderAListItem(this.outline.lines, this.partsOfTheSection, part);
  }

  joinEachLeadWithItsBlock(blocks) {
    const joinedBlocks = [];
    let lead;
    for (const block of blocks) {
      const isAParagraph = block.parts[0].form === PartForm.PARAGRAPH;
      if (lead !== undefined && !isAParagraph && !this.standsLineForLine(block)) {
        joinedBlocks.push({ parts: [...lead.parts, ...block.parts], name: this.readTextOfTheLead(lead) });
        lead = undefined;
        continue;
      }
      if (lead !== undefined) joinedBlocks.push(lead);
      lead = isAParagraph && COLON_AT_THE_END.test(this.readText(block.parts)) ? block : undefined;
      if (lead === undefined) joinedBlocks.push(block);
    }
    return lead === undefined ? joinedBlocks : [...joinedBlocks, lead];
  }

  readTextOfTheLead(lead) {
    return removeNameMarks(this.readText(lead.parts).replace(COLON_AT_THE_END, ""));
  }

  standsLineForLine({ parts }) {
    return parts[0].form === PartForm.TABLE_ROW || this.isATree(parts);
  }

  isATree([{ form, formWord, place }]) {
    return form === PartForm.FENCED_BLOCK && isAFolderTree(formWord, this.outline.lines.slice(place.fromLine, place.toLine - 1));
  }

  splitTheBlock(block) {
    if (block.parts[0].form === PartForm.TABLE_ROW) return this.splitTheTable(block);
    return this.isATree(block.parts) ? this.splitTheTree(block) : this.splitTheListWithLabels(block);
  }

  splitTheTable(block) {
    return this.listRowsWithTheirCells(block).filter(({ cells }) => cells.length > 0);
  }

  listRowsWithTheirCells(block) {
    const [firstRow, secondRow] = block.parts;
    if (secondRow === undefined) return [{ ...block, cells: this.createCells(block, []) }];

    const hasAHeader = secondRow.place.fromLine > firstRow.place.toLine + 1;
    const columnNames = hasAHeader ? this.splitTheRow(firstRow) : [];
    const rows = [];
    for (const part of hasAHeader ? block.parts.slice(1) : block.parts) {
      if (rows.length > 0 && !startsARow(this.outline.lines, part)) rows.at(-1).parts.push(part);
      else rows.push({ parts: [part], name: readNameOfTheRow(this.readText([part])) });
    }
    return rows.map(row => ({ ...row, cells: this.createCells(row, columnNames) }));
  }

  splitTheRow(part) {
    return splitIntoCells(this.readText([part]));
  }

  createCells({ parts }, columnNames) {
    const [cellsOfTheFirstLine, ...cellsOfTheLinesBelow] = parts.map(part => this.splitTheRow(part));
    return cellsOfTheFirstLine
      .map((text, column) => ({ columnName: columnNames[column], text: [text, ...cellsOfTheLinesBelow.map(cells => cells[column])].filter(line => line !== undefined && line !== "").join(" ") }))
      .filter(({ text }) => text !== "")
      .map(({ columnName, text }) => (columnName === undefined || columnName === "" ? { text } : { columnName, text }));
  }

  splitTheTree({ parts: [{ form, place }] }) {
    return listPathsOfTheTree(this.outline.lines.slice(place.fromLine, place.toLine - 1))
      .map((name, index) => ({ parts: [{ form, place: { fromLine: place.fromLine + 1 + index, toLine: place.fromLine + 1 + index } }], name }))
      .filter(({ name }) => name !== undefined);
  }

  splitTheListWithLabels(block) {
    if (block.name !== undefined || block.parts[0].form !== PartForm.LIST_ITEM) return [block];

    const items = [];
    for (const part of block.parts) {
      if (items.length > 0 && this.isNested(part)) items.at(-1).parts.push(part);
      else items.push({ parts: [part] });
    }
    const namedItems = items.map(({ parts }) => ({ parts, name: this.readLabel(parts) }));
    return namedItems.every(({ name }) => name !== undefined) ? namedItems : [block];
  }

  readLabel(parts) {
    const [, label] = this.readText(parts).match(BOLD_LABEL_AT_THE_START) ?? [];
    return label === undefined ? undefined : removeNameMarks(label.replace(END_MARK_OF_A_LABEL, ""));
  }

  createInnerPart({ parts, name, cells }) {
    const nameOfTheParagraph = parts[0].form === PartForm.PARAGRAPH ? this.readLabel(parts) : undefined;
    return { text: this.readText(parts), ...createNameKey(name ?? nameOfTheParagraph), ...(cells === undefined ? {} : { cells }), place: this.createPlace(parts[0].place.fromLine, parts.at(-1).place.toLine) };
  }

  createInnerPartOfTheSubsection({ name, nameLine, toLine }) {
    const lastPart = this.partsOfTheSection.findLast(({ place }) => place.toLine <= toLine);
    const place = this.createPlace(nameLine, lastPart.place.toLine);
    return { text: this.outline.lines.slice(nameLine - 1, place.toLine).join("\n"), ...createNameKey(removeNameMarks(name)), place };
  }

  createPlace(fromLine, toLine) {
    return { source: this.outline.source, heading: this.section.name, fromLine, toLine };
  }

  readText(parts) {
    return this.outline.lines.slice(parts[0].place.fromLine - 1, parts.at(-1).place.toLine).join("\n");
  }
}

function createInnerPartsByNameLineMap(outline) {
  const [root, ...sections] = outline.sections;
  const namedSections = root.name === "" ? sections : [root, ...sections];
  return new Map(namedSections.map(section => [section.nameLine, new SectionSplit(outline, section).listInnerParts()]));
}

export function addPiecesOfTheInternals(enrichments, abstractionsFile, sourceLinesByPathMap) {
  const innerPartsByNameLineByPathMap = new Map([...sourceLinesByPathMap].map(([source, lines]) => [source, createInnerPartsByNameLineMap(new DocumentOutline(abstractionsFile.sourceRoot, source, lines))]));
  for (const abstraction of abstractionsFile.abstractions.filter(namesTheSubject)) {
    if (findPiecesOfTheInternals(enrichments, abstraction.id) !== undefined) continue;

    const innerParts = innerPartsByNameLineByPathMap.get(abstraction.namePlace.source)?.get(abstraction.namePlace.fromLine) ?? [];
    if (innerParts.length > 0) enrichments.addEnrichment(createPiecesOfTheInternals(abstraction.id, innerParts));
  }
}
