import { CHANGE_KINDS, isADeclaredType, readLanguageFamily, Scale, splitNameWords, TestCode } from "../../../../code/index.mjs";
import { findSharedBusinessStems, holdsEveryBusinessStem, standForTheSameThing } from "../walks/decisions/NearTwinTypeSearch.mjs";
import { namesTheWorkOfAClass } from "../walks/variantTypes/VariantNames.mjs";
import { hasChangesInSpan } from "./ChangedSpans.mjs";
import { listDeclaringLines } from "./DeclaringLines.mjs";

export const MAX_SAME_WORD_TYPES = 4;

// The languages and frameworks name the list of what a component, a function or a program takes by these words, so such a type holds the parameters of a call and stands for no thing of the business.
const PARAMETER_LIST_WORDS = new Set(["props", "params", "args"]);

const isACreatedProductionClass = abstraction => abstraction.scale === Scale.CLASS.name && abstraction.changeKind === CHANGE_KINDS.CREATED && !abstraction.isTest && Boolean(abstraction.lines);

const readSpan = type => ({ from: type.place.startLine, to: type.place.endLine });

const readNameWithItsOuterTypes = type => (type.enclosingAbstraction && isADeclaredType(type.enclosingAbstraction) ? `${readNameWithItsOuterTypes(type.enclosingAbstraction)}.${type.name}` : type.name);

const namesAParameterList = name => PARAMETER_LIST_WORDS.has(splitNameWords(name).at(-1));

const namesAThing = name => !namesTheWorkOfAClass(name) && !namesAParameterList(name);

const isAThingWithAField = type => isADeclaredType(type) && type.members.length > 0 && namesAThing(type.name);

const countSharedStems = (left, right) => findSharedBusinessStems(readNameWithItsOuterTypes(left), readNameWithItsOuterTypes(right)).length;

const mayStandForTheSameThing = (left, right) => standForTheSameThing(left.name, right.name)
  && holdsEveryBusinessStem(readNameWithItsOuterTypes(left), readNameWithItsOuterTypes(right));

export class SameWordTypes {
  #unchangedTypes = null;

  constructor(references, change) {
    this.references = references;
    this.changedFileByPathMap = new Map(change.files.map(file => [file.path, file]));
    this.testCode = new TestCode(filePath => this.readLines(filePath));
  }

  listLines(abstraction) {
    if (!this.references.graph || !isACreatedProductionClass(abstraction)) return [];
    const createdType = this.references.abstractionLookup.findAbstractionAt(abstraction.path, abstraction.lines.from, abstraction.name);
    if (!createdType || !isAThingWithAField(createdType)) return [];
    return this.findSameWordTypes(createdType).flatMap(type => listDeclaringLines(type, this.readLines(type.place.file)));
  }

  findSameWordTypes(createdType) {
    const family = readLanguageFamily(createdType.place.file);
    return this.listUnchangedTypes()
      .filter(type => readLanguageFamily(type.place.file) === family && mayStandForTheSameThing(createdType, type))
      .sort((left, right) => countSharedStems(createdType, right) - countSharedStems(createdType, left))
      .slice(0, MAX_SAME_WORD_TYPES);
  }

  listUnchangedTypes() {
    this.#unchangedTypes ??= this.references.graph.listAbstractionsDeclaredAfterTheChangeInPlaceOrder()
      .filter(type => isAThingWithAField(type) && this.isUnchangedProductionCode(type));
    return this.#unchangedTypes;
  }

  isUnchangedProductionCode(type) {
    const changedFile = this.changedFileByPathMap.get(type.place.file);
    if (changedFile && hasChangesInSpan(changedFile, readSpan(type))) return false;
    return this.readLines(type.place.file).length > 0 && !this.testCode.isTestCode(type.place.file, readSpan(type));
  }

  readLines(filePath) {
    return this.references.readFileLines(filePath) || [];
  }
}
