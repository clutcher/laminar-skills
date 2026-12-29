import path from "node:path";
import { ABSTRACTION_KINDS, CHANGE_KINDS, changesTheCode, findDriver, isAFileNamedByTheLanguage, isTestPath, isTheSameNameAcrossConventions, readVisibilityOfDeclaration, VISIBILITIES } from "../../../../code/index.mjs";
import { CodeForm, holdsLine, holdsMembers, isAField, isAFolder, isAMethod, isAType, standsOnlyForARelationOrADecision } from "./CodeNode.mjs";
import { TOP_FOLDER } from "../../../abstractions/TopFolder.mjs";
import { isANamespace, readLinesFromTheName } from "./GraphDeclarations.mjs";
import { listMembersThatTheGraphLacks, readDeclaredText } from "./TypeMembers.mjs";

const FORM_BY_SCALE_MAP = Object.freeze({
  MODULE: CodeForm.FOLDER,
  CLASS: CodeForm.TYPE,
  METHOD: CodeForm.METHOD,
  VARIABLE: CodeForm.FIELD,
});

const FORM_BY_KIND_MAP = Object.freeze({
  FILE: CodeForm.FILE,
  LOCAL: CodeForm.LOCAL,
});

const LEAST_INDENT_OF_A_MEMBER = 1;

const HIDDEN_WORD_PATTERN = /\b(?:private|protected)\b/;

const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__", "__construct", "init"]);

const isAConstructor = ({ form, name }, enclosing) => form === CodeForm.METHOD && (name === enclosing.name || CONSTRUCTOR_NAMES.has(name));

const readFileStem = filePath => path.posix.basename(filePath).replace(/\.[^.]+$/, "");

export function listReviewedAbstractions(reviewedAbstractions) {
  return reviewedAbstractions.flatMap(reviewed => [reviewed, ...listReviewedAbstractions(reviewed.innerAbstractions ?? [])]);
}

const measureIndent = line => line.length - line.trimStart().length;

function isHiddenByItsText({ text, name, indent }, filePath) {
  const driver = findDriver(filePath);
  return HIDDEN_WORD_PATTERN.test(text) || (driver !== null && readVisibilityOfDeclaration(driver, { text, name, indent }) === VISIBILITIES.PRIVATE);
}

function isHidden({ scale, visibility, signature, name }, filePath, firstLine) {
  if (scale !== "VARIABLE" && visibility !== undefined) return visibility === VISIBILITIES.PRIVATE;
  return isHiddenByItsText({ text: signature?.text ?? readDeclaredText(firstLine, name), name, indent: measureIndent(firstLine) }, filePath);
}

// A patch can name a type in the header of a hunk and show no line of it, so no text states anything of the type.
const isStatedOnlyByAHunkHeader = (form, lines) => lines === undefined && form !== CodeForm.FOLDER && form !== CodeForm.FILE;

const compareByLine = (left, right) => (left.lines?.from ?? 0) - (right.lines?.from ?? 0);

const compareByLineCount = (left, right) => (left.lines.to - left.lines.from) - (right.lines.to - right.lines.from);

const findInnermostType = types => types.toSorted((left, right) => compareByLineCount(left, right) || right.qualifiedName.length - left.qualifiedName.length)[0];

const compareByPath = (left, right) => (left.path < right.path ? -1 : Number(left.path > right.path));

function canTheGraphPlaceItTooFarOut(node, enclosing) {
  if (enclosing === undefined || isAFolder(node) || node.form === CodeForm.FILE) return false;
  return isAFolder(enclosing) || enclosing.form === CodeForm.FILE || (isAField(node) && isAType(enclosing));
}

export class CodeTree {
  constructor(graphAbstractions, reviewedAbstractions, readFileLines) {
    this.readFileLines = readFileLines;
    this.reviewedByIdMap = new Map(listReviewedAbstractions(reviewedAbstractions).map(reviewed => [reviewed.id, reviewed]));
    this.nodeByRefMap = new Map();
    this.enclosingRefByLeftOutRefMap = new Map();
    for (const graphAbstraction of graphAbstractions) this.#addNodeOfTheGraph(graphAbstraction);
    this.#putEachNodeUnderANodeThatStands();
    this.#putEachFolderUnderTheNearestFolder();
    this.#putEachMemberUnderTheTypeAroundIt();
    this.#keepOneNodeOfEachField();
    this.#replaceEachFileThatIsItsOnlyType();
    this.innerNodesByRefMap = this.#groupByEnclosingRef();
    this.root = this.#findRoot();
  }

  listNodesOfTheReview() {
    const reviewed = [...this.nodeByRefMap.values()].filter(node => node.isReviewed);
    reviewed.filter(isAType).forEach(type => this.#addMembersThatTheGraphLacks(type));

    const chosen = new Set(reviewed);
    for (const node of reviewed) this.#listEnclosingNodes(node).forEach(enclosing => chosen.add(enclosing));
    for (const node of [...chosen]) {
      if (node.isReviewed || isAFolder(node)) this.listInnerNodes(node).forEach(inner => chosen.add(inner));
    }
    if (this.root !== undefined && chosen.has(this.root)) {
      for (const folder of this.listInnerNodes(this.root).filter(isAFolder)) this.listInnerNodes(folder).forEach(inner => chosen.add(inner));
    }
    return this.#listInTreeOrder(chosen);
  }

  listEveryMethod() {
    return [...this.nodeByRefMap.values()].filter(isAMethod);
  }

  listInnerNodes({ ref }) {
    return this.innerNodesByRefMap.get(ref) ?? [];
  }

  #addNodeOfTheGraph(graphAbstraction) {
    const form = FORM_BY_KIND_MAP[graphAbstraction.kind] ?? FORM_BY_SCALE_MAP[graphAbstraction.scale];
    if (form === undefined || isANamespace(graphAbstraction)) {
      this.enclosingRefByLeftOutRefMap.set(graphAbstraction.id, graphAbstraction.enclosingAbstractionId);
      return;
    }

    const filePath = graphAbstraction.place.file || TOP_FOLDER;
    const reviewed = this.reviewedByIdMap.get(graphAbstraction.reviewId);
    if (this.#hasNoText(form, filePath, reviewed)) return;
    const lines = readLinesFromTheName(graphAbstraction, line => this.readFileLines(filePath)?.[line - 1] ?? "");
    if (isStatedOnlyByAHunkHeader(form, lines)) {
      this.enclosingRefByLeftOutRefMap.set(graphAbstraction.id, graphAbstraction.enclosingAbstractionId);
      return;
    }

    this.nodeByRefMap.set(graphAbstraction.id, {
      ref: graphAbstraction.id,
      enclosingRef: graphAbstraction.enclosingAbstractionId,
      form,
      name: form === CodeForm.FOLDER ? filePath : this.#readNameInTheSource(graphAbstraction),
      qualifiedName: graphAbstraction.qualifiedName ?? graphAbstraction.name,
      path: filePath,
      lines,
      judgedIds: reviewed === undefined ? [] : [reviewed.id],
      isReviewed: reviewed !== undefined && (changesTheCode(reviewed.changeKind) || reviewed.changeKind === CHANGE_KINDS.MOVED || reviewed.changeKind === CHANGE_KINDS.RENAMED),
      isHidden: isHidden(graphAbstraction, filePath, this.#readFirstLine(filePath, lines)),
      declaredMembers: graphAbstraction.declaredMembers ?? [],
    });
  }

  #readFirstLine(filePath, lines) {
    return this.readFileLines(filePath)?.[lines?.from - 1] ?? "";
  }

  // The name of a nested type holds the types around it, and the name of a file holds the point before its extension.
  #readNameInTheSource({ name, scale, kind }) {
    const isAType = scale === "CLASS" && kind !== ABSTRACTION_KINDS.FILE;
    return isAType ? name.split(".").at(-1) || name : name;
  }

  // The small questions read no test code, no source holds what the change removes, and a file that cannot be read states nothing.
  #hasNoText(form, filePath, reviewed) {
    if (reviewed?.changeKind === CHANGE_KINDS.REMOVED || reviewed?.isTest || isTestPath(filePath)) return true;
    return form !== CodeForm.FOLDER && form !== CodeForm.FILE && !this.readFileLines(filePath)?.length;
  }

  #putEachNodeUnderANodeThatStands() {
    for (const node of this.nodeByRefMap.values()) {
      while (this.enclosingRefByLeftOutRefMap.has(node.enclosingRef)) node.enclosingRef = this.enclosingRefByLeftOutRefMap.get(node.enclosingRef);
    }
  }

  #putEachFolderUnderTheNearestFolder() {
    const folderByPathMap = new Map([...this.nodeByRefMap.values()].filter(isAFolder).map(folder => [folder.path, folder]));
    for (const folder of folderByPathMap.values()) folder.enclosingRef = undefined;
    for (const folder of folderByPathMap.values()) {
      for (let above = folder.path; above !== TOP_FOLDER && folder.enclosingRef === undefined;) {
        above = path.posix.dirname(above);
        folder.enclosingRef = folderByPathMap.get(above)?.ref;
      }
    }
  }

  #putEachMemberUnderTheTypeAroundIt() {
    const typesByPathMap = Map.groupBy([...this.nodeByRefMap.values()].filter(isAType), type => type.path);
    for (const node of this.nodeByRefMap.values()) {
      const enclosing = this.nodeByRefMap.get(node.enclosingRef);
      if (!canTheGraphPlaceItTooFarOut(node, enclosing)) continue;

      const typesAround = (typesByPathMap.get(node.path) ?? []).filter(type => type !== node && node.lines !== undefined && this.#isAround(type, node));
      const innermost = findInnermostType(typesAround);
      if (innermost !== undefined) node.enclosingRef = innermost.ref;
    }
  }

  #keepOneNodeOfEachField() {
    for (const [ref, innerNodes] of this.#groupByEnclosingRef()) {
      if (!isAType(this.nodeByRefMap.get(ref) ?? {})) continue;

      for (const fieldsOfTheName of Map.groupBy(innerNodes.filter(node => isAField(node) && node.lines !== undefined), ({ name }) => name).values()) this.#joinFieldsOnTheSameLines(fieldsOfTheName);
    }
  }

  #joinFieldsOnTheSameLines(fieldsOfTheName) {
    const keptFields = [];
    for (const field of fieldsOfTheName.toSorted(compareByLineCount)) {
      const kept = keptFields.find(({ lines }) => holdsLine(field, lines.from) && holdsLine(field, lines.to));
      if (kept === undefined) {
        keptFields.push(field);
        continue;
      }
      kept.isReviewed ||= field.isReviewed;
      kept.judgedIds.push(...field.judgedIds);
      this.nodeByRefMap.delete(field.ref);
    }
  }

  #isAround(type, node) {
    if (!holdsLine(type, node.lines.from) || !holdsLine(type, node.lines.to)) return false;
    const holdsMoreLines = type.lines.to - type.lines.from > node.lines.to - node.lines.from;
    return !isAType(node) || holdsMoreLines || node.qualifiedName.startsWith(`${type.qualifiedName}.`);
  }

  #replaceEachFileThatIsItsOnlyType() {
    const innerNodesByRefMap = this.#groupByEnclosingRef();
    for (const file of [...this.nodeByRefMap.values()].filter(({ form }) => form === CodeForm.FILE)) {
      const [onlyInner, ...others] = innerNodesByRefMap.get(file.ref) ?? [];
      if (onlyInner === undefined || others.length > 0 || !isAType(onlyInner)) continue;
      if (!isAFileNamedByTheLanguage(file.path) && !isTheSameNameAcrossConventions(onlyInner.name, readFileStem(file.path))) continue;

      onlyInner.enclosingRef = file.enclosingRef;
      onlyInner.isReviewed ||= file.isReviewed;
      onlyInner.judgedIds.push(...file.judgedIds);
      this.nodeByRefMap.delete(file.ref);
    }
  }

  #groupByEnclosingRef() {
    const innerNodesByRefMap = Map.groupBy(this.nodeByRefMap.values(), ({ enclosingRef }) => enclosingRef);
    for (const [ref, innerNodes] of innerNodesByRefMap) innerNodes.sort(ref === undefined || isAFolder(this.nodeByRefMap.get(ref) ?? {}) ? compareByPath : compareByLine);
    return innerNodesByRefMap;
  }

  #findRoot() {
    let [root] = (this.innerNodesByRefMap.get(undefined) ?? []).filter(isAFolder);
    while (root !== undefined && !root.isReviewed) {
      const innerNodes = this.listInnerNodes(root);
      if (innerNodes.length !== 1 || !isAFolder(innerNodes[0])) break;
      root = innerNodes[0];
    }
    return root;
  }

  #addMembersThatTheGraphLacks(type) {
    const members = this.listInnerNodes(type);
    const added = listMembersThatTheGraphLacks(type, members, this.readFileLines(type.path)).map(({ signature, ...member }) => ({
      ...member,
      ref: `${type.ref}#${member.name}:${member.lines.from}`,
      enclosingRef: type.ref,
      path: type.path,
      judgedIds: [],
      isReviewed: false,
      isHidden: isHiddenByItsText({ text: signature.text, name: member.name, indent: LEAST_INDENT_OF_A_MEMBER }, type.path),
      declaredMembers: [],
    }));
    for (const member of added) this.nodeByRefMap.set(member.ref, member);
    this.innerNodesByRefMap.set(type.ref, [...members, ...added].sort(compareByLine));
  }

  #listEnclosingNodes(node) {
    const enclosingNodes = [];
    let current = node;
    while (current !== undefined && current !== this.root) {
      current = this.nodeByRefMap.get(current.enclosingRef);
      if (current !== undefined) enclosingNodes.push(current);
    }
    return enclosingNodes;
  }

  #listInTreeOrder(chosen) {
    const isAnOutermost = node => node === this.root || !chosen.has(this.nodeByRefMap.get(node.enclosingRef));
    const listFrom = node => [node, ...this.listInnerNodes(node).filter(inner => chosen.has(inner)).flatMap(listFrom)];
    return [...chosen].filter(isAnOutermost).flatMap(outermost => listFrom({ ...outermost, enclosingRef: undefined }));
  }
}

export function isListedAsAPart(node, enclosing) {
  if (node.form === CodeForm.LOCAL || standsOnlyForARelationOrADecision(node)) return false;
  if (enclosing === undefined || !holdsMembers(enclosing)) return true;
  return !node.isHidden && !isAConstructor(node, enclosing);
}
