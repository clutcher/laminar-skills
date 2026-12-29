import path from "node:path";
import { buildAbstractionIdsByRefMap, TreeName } from "../../abstractions/AbstractionIds.mjs";
import { findGitWorkingTree } from "../files/GitWorkingTree.mjs";
import { isNestedUnderAListItem, readRuleLine } from "./RuleLine.mjs";
import { LeftOutReason, PartForm, readSourceLines, readStatedParts } from "./StatedParts.mjs";
import { separateTheNavigationLists } from "./NavigationLists.mjs";
import { findNameInTheFrontMatter } from "./FrontMatterName.mjs";

export const OUTLINE_FILE = "outline.json";

export const OUTLINE_VERSION = 4;

const TITLE_LEVEL = 1;

const ROOT_REF = "root";

const HEADING_PATH_SEPARATOR = " / ";

const FORMS_THAT_CAN_HOLD_A_RULE_LINE = Object.freeze([PartForm.LIST_ITEM, PartForm.PARAGRAPH]);

const findTitle = headings => (headings[0]?.level === TITLE_LEVEL ? headings[0] : undefined);

function readNameOfTheRoot(title, nameInTheFrontMatter) {
  const headingOfItsText = title?.text ?? "";
  if (nameInTheFrontMatter === undefined) return { name: headingOfItsText, headingOfItsText, nameLine: title?.line ?? 1 };

  const { name, description } = nameInTheFrontMatter;
  return { name: name.text, headingOfItsText, nameLine: name.place.fromLine, namedInTheFrontMatter: { namePlace: name.place, visiblePart: description, title } };
}

function separateTheTitleOfASkill(statedParts, title) {
  const titlePart = statedParts.find(part => part.form === PartForm.HEADING && part.place.fromLine === title?.line);
  if (titlePart === undefined) return { statedParts, linesOfTheTitle: [] };

  return { statedParts: statedParts.filter(part => part !== titlePart), linesOfTheTitle: [{ reason: LeftOutReason.TITLE_OF_A_SKILL, place: titlePart.place }] };
}

function splitTheFrontMatterOfASkill(linesLeftOut, { name, description }) {
  const { reason, place } = linesLeftOut;
  if (reason !== LeftOutReason.FRONT_MATTER) return [linesLeftOut];

  const createLines = (reasonOfTheLines, fromLine, toLine) => ({ reason: reasonOfTheLines, place: { ...place, fromLine, toLine } });
  const split = [];
  let nextLine = place.fromLine;
  for (const value of [name.place, description.place].sort((first, second) => first.fromLine - second.fromLine)) {
    if (value.fromLine > nextLine) split.push(createLines(LeftOutReason.FRONT_MATTER_OF_A_SKILL, nextLine, value.fromLine - 1));
    split.push(createLines(LeftOutReason.VALUE_OF_A_SKILL, value.fromLine, value.toLine));
    nextLine = value.toLine + 1;
  }
  if (place.toLine >= nextLine) split.push(createLines(LeftOutReason.FRONT_MATTER_OF_A_SKILL, nextLine, place.toLine));
  return split;
}

function listSectionsOfTheHeadings(headings, title, lineCount, nameInTheFrontMatter) {
  const sectionHeadings = title === undefined ? headings : headings.slice(1);
  const root = { ref: ROOT_REF, ...readNameOfTheRoot(title, nameInTheFrontMatter), level: 0, fromLine: 1, toLine: lineCount, ownToLine: (sectionHeadings[0]?.line ?? lineCount + 1) - 1 };
  const sections = [root];
  const openSections = [root];
  sectionHeadings.forEach((heading, index) => {
    while (openSections.length > 1 && openSections[openSections.length - 1].level >= heading.level) openSections.pop();
    const closingHeading = sectionHeadings.slice(index + 1).find(later => later.level <= heading.level);
    const section = {
      ref: `h${heading.line}`,
      enclosingAbstractionRef: openSections[openSections.length - 1].ref,
      name: heading.text,
      headingOfItsText: heading.text,
      level: heading.level,
      nameLine: heading.line,
      fromLine: heading.line,
      toLine: (closingHeading?.line ?? lineCount + 1) - 1,
      ownToLine: (sectionHeadings[index + 1]?.line ?? lineCount + 1) - 1,
    };
    sections.push(section);
    openSections.push(section);
  });
  return sections;
}

export class DocumentOutline {
  constructor(sourceRoot, source, lines, { segmentsOfTheDocument, nameInTheFrontMatter } = {}) {
    this.sourceRoot = sourceRoot;
    this.source = source;
    const { statedParts: allParts, linesLeftOutByTheScript, headings, visibleLines } = readStatedParts(source, lines);
    const { statedParts: partsBesideTheNavigation, linesOfTheNavigationLists } = separateTheNavigationLists(allParts, headings, visibleLines);
    const title = findTitle(headings);
    const { statedParts, linesOfTheTitle } = separateTheTitleOfASkill(partsBesideTheNavigation, nameInTheFrontMatter === undefined ? undefined : title);
    this.lines = visibleLines;
    this.statedParts = statedParts;
    const linesLeftOutOfTheSource = nameInTheFrontMatter === undefined ? linesLeftOutByTheScript : linesLeftOutByTheScript.flatMap(linesLeftOut => splitTheFrontMatterOfASkill(linesLeftOut, nameInTheFrontMatter));
    this.linesLeftOutByTheScript = [...linesLeftOutOfTheSource, ...linesOfTheNavigationLists, ...linesOfTheTitle];
    this.sections = listSectionsOfTheHeadings(headings, title, lines.length, nameInTheFrontMatter);
    this.idsByRefMap = buildAbstractionIdsByRefMap(TreeName.DOCUMENT, this.sections, segmentsOfTheDocument);
    this.sectionsByRefMap = new Map(this.sections.map(section => [section.ref, section]));
    this.ruleLinesByRefMap = new Map(this.sections.map(section => [section.ref, this.findRuleLineOfTheSection(section)]));
  }

  static readFromMarkdown(sourcePath) {
    const absolutePath = path.resolve(sourcePath);
    const sourceFolder = path.dirname(absolutePath);
    const sourceRoot = findGitWorkingTree(sourceFolder) ?? sourceFolder;
    const source = path.relative(sourceRoot, absolutePath).split(path.sep).join("/");
    const lines = readSourceLines(absolutePath);
    return new DocumentOutline(sourceRoot, source, lines, { nameInTheFrontMatter: findNameInTheFrontMatter(source, lines) });
  }

  listHeadingAbstractions() {
    return this.sections.map(section => {
      const { namedInTheFrontMatter } = section;
      const place = namedInTheFrontMatter?.namePlace ?? { source: this.source, heading: section.name, fromLine: section.nameLine, toLine: section.nameLine };
      const visiblePart = namedInTheFrontMatter?.visiblePart;
      const internals = this.createInternalsOfTheSection(section);
      const decision = this.ruleLinesByRefMap.get(section.ref)?.decision;
      return {
        id: this.idsByRefMap.get(section.ref),
        name: section.name,
        namePlace: place,
        ...(section.enclosingAbstractionRef === undefined ? {} : { enclosingAbstractionId: this.idsByRefMap.get(section.enclosingAbstractionRef) }),
        ...(namedInTheFrontMatter === undefined ? {} : this.createKeysOfTheNameInTheFrontMatter(namedInTheFrontMatter)),
        ...(internals === undefined ? {} : { internals }),
        ...(decision === undefined ? {} : { decision }),
        places: section.name === "" ? [] : [place, ...(visiblePart === undefined ? [] : [visiblePart.place]), ...(decision === undefined ? [] : [decision.place])],
      };
    });
  }

  createKeysOfTheNameInTheFrontMatter({ visiblePart, title }) {
    return { isNamedInTheFrontMatter: true, visiblePart, ...(title === undefined ? {} : { title: { name: title.text, line: title.line } }) };
  }

  findRuleLineOfTheSection(section) {
    if (section.name === "") return undefined;
    const firstRuleLine = this.statedParts
      .filter(part => FORMS_THAT_CAN_HOLD_A_RULE_LINE.includes(part.form) && part.place.fromLine > section.nameLine && part.place.toLine <= section.ownToLine)
      .filter(part => !isNestedUnderAListItem(this.lines, this.statedParts, part))
      .map(part => readRuleLine(this.lines, this.statedParts, part))
      .find(ruleLine => ruleLine !== undefined);
    return firstRuleLine?.holdsNestedParts ? undefined : firstRuleLine;
  }

  listPartIdsReadAsRuleLines() {
    return [...this.ruleLinesByRefMap.values()].filter(ruleLine => ruleLine?.isTheWholePart).map(ruleLine => ruleLine.partId);
  }

  isALineOfAHeadingDecision(line) {
    return [...this.ruleLinesByRefMap.values()].some(ruleLine => ruleLine !== undefined && line >= ruleLine.decision.place.fromLine && line <= ruleLine.decision.place.toLine);
  }

  createInternalsOfTheSection(section) {
    const firstLineBelowTheName = section.name === "" ? 1 : section.nameLine + 1;
    const partsOfTheSection = this.statedParts.filter(
      part => part.form !== PartForm.HEADING && part.place.fromLine >= firstLineBelowTheName && part.place.toLine <= section.ownToLine,
    );
    if (partsOfTheSection.length === 0) return undefined;
    const fromLine = partsOfTheSection[0].place.fromLine;
    const toLine = partsOfTheSection[partsOfTheSection.length - 1].place.toLine;
    const heading = fromLine < section.namedInTheFrontMatter?.title?.line ? "" : section.headingOfItsText;
    return { text: this.lines.slice(fromLine - 1, toLine).join("\n"), place: { source: this.source, heading, fromLine, toLine } };
  }

  listStatedParts() {
    return this.statedParts;
  }

  formatOutlineLines() {
    return this.sections.map(section => `${this.idsByRefMap.get(section.ref)} | ${this.formatHeadingPath(section)} | ${section.fromLine}-${section.toLine}`);
  }

  createOutlineJson({ textGroups, blockReadings }) {
    return {
      version: OUTLINE_VERSION,
      sourceRoot: this.sourceRoot,
      source: this.source,
      lineCount: this.lines.length,
      headingAbstractions: this.listHeadingAbstractions(),
      statedParts: this.statedParts,
      linesLeftOutByTheScript: this.linesLeftOutByTheScript,
      textGroups,
      blockReadings,
    };
  }

  listSubsections(section) {
    return this.sections.filter(other => other.enclosingAbstractionRef === section.ref);
  }

  formatHeadingPath(section) {
    const names = [];
    for (let current = section; current !== undefined; current = this.sectionsByRefMap.get(current.enclosingAbstractionRef)) {
      if (current.ref !== ROOT_REF || current === section) names.unshift(current.headingOfItsText);
    }
    return names.join(HEADING_PATH_SEPARATOR);
  }
}
