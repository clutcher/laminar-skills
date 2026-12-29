import { namesTheSubject } from "../abstractions/Abstraction.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";

export const ABSTRACTION_PATH_SEPARATOR = " / ";

const joinNames = abstractions => abstractions.map(({ name }) => name).filter(name => name !== "").join(ABSTRACTION_PATH_SEPARATOR);

const isTheSubjectOfTheWholeSource = abstraction => namesTheSubject(abstraction) && abstraction.enclosingAbstractionId === undefined;

export class AbstractionPaths {
  constructor(abstractionsFile) {
    this.indexedFile = new AbstractionsFile(abstractionsFile);
  }

  readNameOfTheAbstraction(abstractionId) {
    return this.indexedFile.findAbstractionOrDecision(abstractionId)?.name ?? abstractionId;
  }

  listAbstractionsOfThePath(abstractionId) {
    const abstraction = this.indexedFile.findAbstractionOrDecision(abstractionId);
    if (abstraction === undefined) return [];

    return [...this.indexedFile.listEnclosingAbstractions(abstractionId).reverse(), abstraction];
  }

  createAbstractionPath(abstractionId) {
    const abstractions = this.listAbstractionsOfThePath(abstractionId);
    return abstractions.length === 0 ? abstractionId : joinNames(abstractions);
  }

  createPathAround(abstractionId) {
    const abstractions = this.listAbstractionsOfThePath(abstractionId);
    const abstraction = abstractions.pop();
    if (abstraction === undefined || this.isTheOnlySubjectOfItsName(abstraction)) return "";
    return joinNames(abstractions.filter(enclosing => !isTheSubjectOfTheWholeSource(enclosing)));
  }

  isTheOnlySubjectOfItsName(abstraction) {
    if (!namesTheSubject(abstraction)) return false;
    return this.indexedFile.listAbstractionsAndDecisions().filter(other => namesTheSubject(other) && other.name === abstraction.name).length === 1;
  }
}
