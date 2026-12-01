import { buildWholeWordPattern, findDriver, formatPlacedSliceLine, namesAType, SourceText, UPPER_SNAKE_SHAPE_PATTERN_SOURCE } from "../../../../code/index.mjs";
import { readNameAfterTheLastDot } from "./TypeHeads.mjs";

export const SHAPE_CONSTANT_VALUES = "shapeConstantValues";

export const MAX_SHOWN_CONSTANTS = 6;

const MAX_LINES_OF_A_VALUE = 12;

const QUALIFIED_CONSTANT_PATTERN = new RegExp(`(?<![\\w$])([A-Za-z_$][\\w$]*)\\.(${UPPER_SNAKE_SHAPE_PATTERN_SOURCE})(?![\\w$(])`, "g");

const BARE_CONSTANT_PATTERN = new RegExp(`(?<![\\w$.])(${UPPER_SNAKE_SHAPE_PATTERN_SOURCE})(?![\\w$(])`, "g");

// A type annotation may stand between the name and the sign, as in Kotlin, TypeScript and Python.
const VALUE_AFTER_THE_NAME_PATTERN = /^\s*(?::[^=]*)?=(?![=>])/;

const OWN_OBJECT_WORDS = new Set(["this", "self"]);

const END_OF_A_STATEMENT_PATTERN = /[;,]\s*$/;

const collectNamedConstants = text => [
  ...[...String(text).matchAll(QUALIFIED_CONSTANT_PATTERN)].map(found => ({ at: found.index, qualifier: found[1], name: found[2] })),
  ...[...String(text).matchAll(BARE_CONSTANT_PATTERN)].map(found => ({ at: found.index, qualifier: "", name: found[1] })),
].sort((left, right) => left.at - right.at);

const namesItsOwnObject = qualifier => !qualifier || OWN_OBJECT_WORDS.has(qualifier);

const joinTheLines = lines => lines.map(line => line.trim()).filter(Boolean).join(" ");

const readTheValueText = declarationText => {
  const sign = declarationText.search(/=(?![=>])/);
  return declarationText.slice(sign + 1).trim().replace(END_OF_A_STATEMENT_PATTERN, "");
};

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

  findTheLineOfTheValue({ qualifier, name }, namingPlacement) {
    if (namesItsOwnObject(qualifier)) return this.findInTheShapedFile(name, namingPlacement);
    if (!namesAType(qualifier)) return null;
    const placement = this.placementByNameMap.get(qualifier);
    if (placement) return this.findInTheShapedClass(name, placement);
    const filePath = this.findTheFileOfAnExistingType(qualifier, namingPlacement.path);
    return filePath ? this.findInTheExistingFile(name, filePath) : null;
  }

  findInTheShapedFile(name, namingPlacement) {
    const placementsOfTheFile = [namingPlacement, ...this.classPlacements.filter(placement => placement.path === namingPlacement.path && placement !== namingPlacement)];
    const declaring = placementsOfTheFile.find(placement => placement.shapeClass.fields.some(field => field.name === name));
    return declaring ? this.findInTheShapedClass(name, declaring) : null;
  }

  findInTheShapedClass(name, placement) {
    const fieldIndex = placement.shapeClass.fields.findIndex(field => field.name === name);
    if (fieldIndex < 0) return null;
    const declaration = this.findTheDeclaration(name, placement.path);
    if (!declaration) return null;
    const fieldLine = placement.lines.from + 1 + fieldIndex;
    const fieldText = String(this.readRenderedLinesOf(placement.path)[fieldLine - 1] ?? "").trim();
    return formatPlacedSliceLine(placement.path, fieldLine, `${fieldText} = ${readTheValueText(declaration.text)}`);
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
      if (nameAt < 0 || !VALUE_AFTER_THE_NAME_PATTERN.test(text.slice(nameAt + name.length))) continue;
      const end = Math.min(Math.max(line, SourceText.createForFile(filePath, lines, driver).readValueEndAt(line)), line + MAX_LINES_OF_A_VALUE - 1);
      return { line, text: joinTheLines(lines.slice(line - 1, end)) };
    }
    return null;
  }
}
