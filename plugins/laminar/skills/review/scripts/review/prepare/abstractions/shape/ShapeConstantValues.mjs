import { buildWholeWordPattern, findDriver, formatPlacedSliceLine, isUpperSnakeName, namesAType, SourceText, UPPER_SNAKE_SHAPE_PATTERN_SOURCE } from "../../../../code/index.mjs";
import { findRepeatedValue, findValueAfterTheName, readValueOfTheMember } from "./DeclaredValue.mjs";
import { readNameAfterTheLastDot } from "./TypeHeads.mjs";

export const SHAPE_CONSTANT_VALUES = "shapeConstantValues";

export const SHAPE_OWN_CONSTANT_VALUES = "shapeOwnConstantValues";

export const SHAPE_CONSTANTS_WITH_NO_VALUE = "shapeConstantsWithNoValue";

export const SHAPE_CONSTANTS_NOT_READ = "shapeConstantsNotRead";

export const MAX_SHOWN_CONSTANTS = 6;

const MAX_LINES_OF_A_VALUE = 12;

const VALUE_CUT_TEXT = ` (the first ${MAX_LINES_OF_A_VALUE} lines of the value)`;

const QUALIFIED_CONSTANT_PATTERN = new RegExp(`(?<![\\w$])([A-Za-z_$][\\w$]*)\\.(${UPPER_SNAKE_SHAPE_PATTERN_SOURCE})(?![\\w$(])`, "g");

const BARE_CONSTANT_PATTERN = new RegExp(`(?<![\\w$.])(${UPPER_SNAKE_SHAPE_PATTERN_SOURCE})(?![\\w$(])`, "g");

const OWN_OBJECT_WORDS = new Set(["this", "self"]);

const END_OF_A_STATEMENT_PATTERN = /[;,]\s*$/;

const collectNamedConstants = text => [
  ...[...String(text).matchAll(QUALIFIED_CONSTANT_PATTERN)].map(found => ({ at: found.index, qualifier: found[1], name: found[2] })),
  ...[...String(text).matchAll(BARE_CONSTANT_PATTERN)].map(found => ({ at: found.index, qualifier: "", name: found[1] })),
].sort((left, right) => left.at - right.at);

const namesItsOwnObject = qualifier => !qualifier || OWN_OBJECT_WORDS.has(qualifier);

const joinTheLines = lines => lines.map(line => line.trim()).filter(Boolean).join(" ");

const removeEndOfAStatement = text => text.replace(END_OF_A_STATEMENT_PATTERN, "");

const ENUM_WORD_PATTERN = /\benum\b/i;

export const isAConstantOfTheClass = (shapeClass, field) => isUpperSnakeName(field.name) && !ENUM_WORD_PATTERN.test(shapeClass.kindWord);

export class ShapeConstantValues {
  constructor({ classPlacements, readRenderedLinesOf, readTreeLinesOf, findTheFileOfAnExistingType }) {
    this.classPlacements = classPlacements;
    this.placementByNameMap = new Map([
      ...classPlacements.map(placement => [readNameAfterTheLastDot(placement.shapeClass.name), placement]),
      ...classPlacements.map(placement => [placement.shapeClass.name, placement]),
    ]);
    this.readRenderedLinesOf = readRenderedLinesOf;
    this.readTreeLinesOf = readTreeLinesOf;
    this.findTheFileOfAnExistingType = findTheFileOfAnExistingType;
  }

  listLines(namingLines) {
    const shown = new Set();
    for (const { placement, text } of namingLines) {
      for (const named of collectNamedConstants(text)) {
        if (shown.size >= MAX_SHOWN_CONSTANTS) return [...shown];
        const line = this.findTheLineOfTheValue(named, placement);
        if (line) shown.add(line);
      }
    }
    return [...shown];
  }

  listLinesOfTheFields(fieldNames, placement) {
    return fieldNames.map(name => this.findInTheShapedClass(name, placement)).filter(Boolean);
  }

  listLinesWithNoValue(namingLines) {
    return this.listLinesOfTheConstants(namingLines, (name, declaring) => this.hasNoValue(name, declaring));
  }

  listLinesNotRead(namingLines) {
    return this.listLinesOfTheConstants(namingLines, (name, declaring) => this.isNotRead(name, declaring));
  }

  listLinesOfTheConstants(namingLines, isListed) {
    const shown = new Set();
    for (const { placement, text } of namingLines) {
      for (const named of collectNamedConstants(text)) {
        const declaring = this.findTheDeclaringPlacement(named, placement);
        if (declaring && isListed(named.name, declaring)) shown.add(this.formatTheFieldLine(named.name, declaring));
      }
    }
    return [...shown];
  }

  hasNoValue(name, placement) {
    return !this.findInTheShapedClass(name, placement) && !this.isNamedInTheRepository(name, placement);
  }

  isNotRead(name, placement) {
    return !this.findInTheShapedClass(name, placement) && this.isNamedInTheRepository(name, placement);
  }

  isNamedInTheRepository(name, placement) {
    const field = placement.shapeClass.fields.find(shapeField => shapeField.name === name);
    const namePatterns = [name, field?.oldName].filter(Boolean).map(givenName => buildWholeWordPattern(givenName));
    return this.readTreeLinesOf(placement.path).some(text => namePatterns.some(pattern => String(text).search(pattern) >= 0));
  }

  findTheDeclaringPlacement({ qualifier, name }, namingPlacement) {
    const placements = namesItsOwnObject(qualifier) ? this.listPlacementsOfTheFile(namingPlacement) : [this.placementByNameMap.get(qualifier)].filter(Boolean);
    return placements.find(({ shapeClass }) => shapeClass.fields.some(field => field.name === name && isAConstantOfTheClass(shapeClass, field))) ?? null;
  }

  findTheLineOfTheValue({ qualifier, name }, namingPlacement) {
    if (namesItsOwnObject(qualifier)) return this.findInTheShapedFile(name, namingPlacement);
    if (!namesAType(qualifier)) return null;
    const placement = this.placementByNameMap.get(qualifier);
    if (placement) return this.findInTheShapedClass(name, placement);
    const filePath = this.findTheFileOfAnExistingType(qualifier, namingPlacement.path);
    return filePath ? this.findInTheExistingFile(name, filePath) : null;
  }

  findInTheShapedFile(name, namingPlacement) {
    const declaring = this.listPlacementsOfTheFile(namingPlacement).find(placement => placement.shapeClass.fields.some(field => field.name === name));
    return declaring ? this.findInTheShapedClass(name, declaring) : null;
  }

  listPlacementsOfTheFile(namingPlacement) {
    return [namingPlacement, ...this.classPlacements.filter(placement => placement.path === namingPlacement.path && placement !== namingPlacement)];
  }

  findInTheShapedClass(name, placement) {
    const field = placement.shapeClass.fields.find(shapeField => shapeField.name === name);
    if (!field) return null;
    const valueText = this.readTheValueOfTheField(field, placement);
    return valueText === null ? null : this.formatTheFieldLine(name, placement, ` = ${valueText}`);
  }

  readTheValueOfTheField(field, placement) {
    if (field.value) return joinTheLines(field.value.split(/\r?\n/));
    const declaration = this.findTheDeclaration(field.name, placement.path) || (field.oldName && this.findTheDeclaration(field.oldName, placement.path));
    return declaration ? declaration.valueText : null;
  }

  formatTheFieldLine(name, placement, valueText = "") {
    const fieldLine = placement.lines.from + 1 + placement.shapeClass.fields.findIndex(field => field.name === name);
    const fieldText = String(this.readRenderedLinesOf(placement.path)[fieldLine - 1] ?? "").trim();
    return formatPlacedSliceLine(placement.path, fieldLine, `${fieldText}${valueText}`);
  }

  findInTheExistingFile(name, filePath) {
    const declaration = this.findTheDeclaration(name, filePath);
    return declaration ? formatPlacedSliceLine(filePath, declaration.line, declaration.text) : null;
  }

  findTheDeclaration(name, filePath) {
    const driver = findDriver(filePath);
    const lines = this.readTreeLinesOf(filePath);
    if (!driver || !lines.length) return null;
    const namePattern = buildWholeWordPattern(name);
    for (let line = 1; line <= lines.length; line++) {
      const text = String(lines[line - 1]);
      const nameAt = text.search(namePattern);
      if (nameAt < 0) continue;
      const found = findValueAfterTheName(filePath, text.slice(nameAt + name.length));
      const valueAt = nameAt + name.length + (found?.start ?? 0);
      if (found?.isAnObjectMember) return this.readTheMemberAt(lines, line, valueAt);
      if (found) return this.readTheDeclarationAt(filePath, lines, driver, { line, valueAt });
      const repeatedValue = findRepeatedValue(filePath, lines, line, name);
      if (repeatedValue) return { line, text: `${text.trim()} = ${repeatedValue}`, valueText: repeatedValue };
    }
    return null;
  }

  readTheMemberAt(lines, line, valueAt) {
    const valueLines = readValueOfTheMember(lines, line, valueAt).split("\n");
    const cutText = valueLines.length > MAX_LINES_OF_A_VALUE ? VALUE_CUT_TEXT : "";
    const valueText = `${joinTheLines(valueLines.slice(0, MAX_LINES_OF_A_VALUE))}${cutText}`;
    return { line, text: `${lines[line - 1].slice(0, valueAt).trim()} ${valueText}`, valueText };
  }

  readTheDeclarationAt(filePath, lines, driver, { line, valueAt }) {
    const source = SourceText.createForFile(filePath, lines, driver);
    const valueEnd = Math.max(line, source.readValueEndAt(line));
    const end = Math.min(valueEnd, line + MAX_LINES_OF_A_VALUE - 1);
    const cutText = end < valueEnd ? VALUE_CUT_TEXT : "";
    const laterLines = lines.slice(line, end);
    return {
      line,
      text: `${joinTheLines([lines[line - 1], ...laterLines])}${cutText}`,
      valueText: removeEndOfAStatement(`${joinTheLines([lines[line - 1].slice(valueAt), ...laterLines])}${cutText}`),
    };
  }
}
