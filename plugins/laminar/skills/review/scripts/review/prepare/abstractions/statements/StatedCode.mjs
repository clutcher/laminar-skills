import { isAnAssignmentAfter, readStatementAt } from "../../../../code/index.mjs";
import { CodeForm, isAField, isAFolder, isAMethod, isAType, isStatedByItsLines, standsOnlyForARelationOrADecision } from "./CodeNode.mjs";
import { findLastLineOfTheHead, holdsTheName, holdsWords, joinLines, removeTheOpeningOfTheBody } from "./CodeText.mjs";
import { ListedWord } from "../../../abstractions/FolderListing.mjs";
import { findLineOfTheName } from "./NameLines.mjs";
import { findOwnDeclaration, isAStaticConstant, isNamedOnlyInAnAnnotation } from "./OwnDeclaration.mjs";

const TYPE_WORD_PATTERN = /\b(class|interface|enum|record|struct|trait|protocol|object|input|union|scalar|type)\b/;

const ENTRY_OF_A_LIST_PATTERN = /,\s*$/;

const OWN_OBJECT_PATTERN = /(?:\bthis|\bself|\$this|@)\s*(?:\.|->)?\s*\$?$/;

const createSourcePath = codePath => codePath.replace(/^\.\//, "");

const createLines = line => ({ from: line, to: line });

const readListedWord = node => (isAFolder(node) ? ListedWord.FOLDER : ListedWord.FILE);

const isInside = (line, { from, to }) => from <= line && line <= to;

export class StatedCode {
  constructor(nodes, listing, readFileLines) {
    this.nodeByRefMap = new Map(nodes.map(node => [node.ref, node]));
    this.innerNodesByRefMap = Map.groupBy(nodes, ({ enclosingRef }) => enclosingRef);
    this.listing = listing;
    this.readFileLines = readFileLines;
  }

  // Nodes that a relation or a decision brings, which no list of parts names.
  addNodes(nodes) {
    for (const node of nodes) this.nodeByRefMap.set(node.ref, node);
  }

  findNode(ref) {
    return this.nodeByRefMap.get(ref);
  }

  listInnerNodes({ ref }) {
    return this.innerNodesByRefMap.get(ref) ?? [];
  }

  createNamePlace(node) {
    if (isAFolder(node) || node.form === CodeForm.FILE) return this.listing.createPlace(readListedWord(node), node.path);
    if (isStatedByItsLines(node)) return this.#createPlace(node, node.lines);
    return this.#createPlace(node, createLines(this.#findLineOfTheName(node)));
  }

  createSourceWord(node) {
    if (isAFolder(node) || node.form === CodeForm.FILE) return this.listing.createWord(readListedWord(node), node.path);
    if (node.form !== CodeForm.TYPE) return undefined;

    const line = this.#findLineOfTheName(node);
    const [beforeTheName] = this.#readLine(node, line).split(node.name);
    const word = TYPE_WORD_PATTERN.exec(beforeTheName)?.[1];
    return word === undefined ? undefined : { text: word, place: this.#createPlace(node, createLines(line)) };
  }

  createVisiblePart(node) {
    if (isAFolder(node) || node.form === CodeForm.FILE || standsOnlyForARelationOrADecision(node)) return undefined;
    if (node.form === CodeForm.TYPE) return this.#createStatedText(node, this.#readLinesOfTheHead(node), removeTheOpeningOfTheBody);
    if (node.form === CodeForm.METHOD) return this.#createOwnText(node, this.#readLinesOfTheHead(node));
    if (node.form === CodeForm.STEP) return this.#createTextOfTheStep(node);
    return this.#createOwnText(node, this.#readLinesOfTheDeclaration(node));
  }

  isAFieldOnlyByItsAnnotation(node) {
    return isAField(node) && isNamedOnlyInAnAnnotation(joinLines(this.readFileLines(node.path), this.#readLinesOfTheDeclaration(node)), node.name, node.path);
  }

  isANestedTypeOrAConstant(node) {
    const enclosing = this.nodeByRefMap.get(node.enclosingRef);
    if (enclosing === undefined || !this.#isADeclaredType(enclosing)) return false;
    if (isAType(node)) return this.#isADeclaredType(node);
    if (!isAField(node)) return false;

    const declaration = this.createVisiblePart(node)?.text;
    return declaration !== undefined && isAStaticConstant(declaration, node.name, node.path);
  }

  #isADeclaredType(node) {
    return isAType(node) && this.createSourceWord(node) !== undefined;
  }

  createInternals(node) {
    if (node.form !== CodeForm.METHOD) return undefined;

    const { to: lastLineOfTheHead } = this.#readLinesOfTheHead(node);
    if (lastLineOfTheHead >= node.lines.to) return undefined;
    return this.#createStatedText(node, { from: lastLineOfTheHead + 1, to: node.lines.to });
  }

  createDecisionOfTheDecidingLine(node) {
    return { text: node.name, place: this.#createPlace(node, node.lines), saysNothingOfTheName: true };
  }

  createPlaceOfTheRelation(fromNode, { path: filePath, line, lines = createLines(line) }) {
    return { source: createSourcePath(filePath), heading: fromNode.name, fromLine: lines.from, toLine: lines.to };
  }

  listLinesThatSetTheValue(node) {
    const around = this.nodeByRefMap.get(node.enclosingRef);
    if (around?.lines === undefined) return [];

    const lines = this.readFileLines(node.path);
    const declaration = this.#readLinesOfTheDeclaration(node);
    const setsTheValue = node.form === CodeForm.LOCAL ? this.#setsTheName : this.#setsTheField;
    return lines.map((text, index) => ({ text, line: index + 1 }))
      .filter(({ text, line }) => isInside(line, around.lines) && !isInside(line, declaration) && setsTheValue(text, node.name))
      .map(({ line }) => readStatementAt(lines, line))
      .map(({ from, to }) => this.#createStatedText(node, { from, to }));
  }

  #setsTheName(text, name) {
    const start = text.trimStart();
    return start.startsWith(name) && isAnAssignmentAfter(start.slice(name.length));
  }

  #setsTheField(text, name) {
    const at = text.indexOf(name);
    if (at < 0 || !holdsTheName(text, name) || !OWN_OBJECT_PATTERN.test(text.slice(0, at))) return false;

    const after = text.slice(at + name.length);
    return isAnAssignmentAfter(after) && after.replace(/^[^=]*=/, "").replace(/;\s*$/, "").trim().replace(/^\$/, "") !== name;
  }

  #readLine({ path }, line) {
    return this.readFileLines(path)[line - 1] ?? "";
  }

  #findLineOfTheName({ path, name, lines }) {
    return findLineOfTheName(line => this.#readLine({ path }, line), name, lines);
  }

  #readLinesOfTheHead(node) {
    const from = this.#findLineOfTheName(node);
    return { from, to: findLastLineOfTheHead(this.readFileLines(node.path), { from, to: node.lines.to }) };
  }

  #findLineOfTheDeclaration(node) {
    const { from, to } = node.lines;
    for (let line = from; line <= to; line++) {
      if (holdsTheName(this.#readLine(node, line), node.name)) return line;
    }
    return from;
  }

  #readLinesOfTheDeclaration(node) {
    const line = this.#findLineOfTheDeclaration(node);
    if (ENTRY_OF_A_LIST_PATTERN.test(this.#readLine(node, line))) return createLines(line);

    const { from, to } = readStatementAt(this.readFileLines(node.path), line);
    const around = this.nodeByRefMap.get(node.enclosingRef);
    const startsOnTheHead = around?.lines !== undefined && from <= this.#readLastLineOfTheHeadAround(around);
    return startsOnTheHead ? createLines(line) : { from: Math.max(from, node.lines.from), to };
  }

  #readLastLineOfTheHeadAround(around) {
    return around.form === CodeForm.FILE ? 0 : this.#readLinesOfTheHead(around).to;
  }

  #createOwnText(node, lines) {
    const text = joinLines(this.readFileLines(node.path), lines);
    const ownDeclaration = findOwnDeclaration(text, node.name, { filePath: node.path, isAMethod: isAMethod(node) });
    const statedText = removeTheOpeningOfTheBody(ownDeclaration ?? text);
    return holdsWords(statedText) ? { text: statedText, place: this.#createPlace(node, lines) } : undefined;
  }

  #createTextOfTheStep(node) {
    const statedText = this.#createStatedText(node, node.lines);
    return statedText?.text.trim() === node.name ? undefined : statedText;
  }

  #createStatedText(node, lines, change = text => text) {
    const text = change(joinLines(this.readFileLines(node.path), lines));
    return holdsWords(text) ? { text, place: this.#createPlace(node, lines) } : undefined;
  }

  #createPlace(node, { from, to }) {
    const around = this.nodeByRefMap.get(node.enclosingRef);
    const heading = around === undefined || isAFolder(around) ? node.path : around.name;
    return { source: createSourcePath(node.path), heading, fromLine: from, toLine: to };
  }
}
