import { listAbstractionsAndDecisionsOfTheFile } from "./AbstractionsAndDecisions.mjs";

const indexedFileByFileMap = new WeakMap();

export class AbstractionsFile {
  #abstractionsAndDecisions;
  #abstractionOrDecisionByIdMap;
  #innerOnesByEnclosingIdMap;
  #changeByAbstractionIdMap;
  #titleIds;
  #relationsByFromIdMap;
  #relationsByToIdMap;

  constructor(abstractionsFile) {
    this.sourceRoot = abstractionsFile.sourceRoot;
    this.relations = abstractionsFile.relations ?? [];
    this.#abstractionsAndDecisions = listAbstractionsAndDecisionsOfTheFile(abstractionsFile);
    this.#titleIds = new Set((abstractionsFile.decisions ?? []).map(({ titleAbstractionId }) => titleAbstractionId));
    this.#changeByAbstractionIdMap = new Map((abstractionsFile.changes ?? []).map(change => [change.abstractionId, change]));
    this.#abstractionOrDecisionByIdMap = new Map(this.#abstractionsAndDecisions.map(listed => [listed.id, listed]));
    const enclosedOnes = this.#abstractionsAndDecisions.filter(({ enclosingAbstractionId }) => enclosingAbstractionId !== undefined);
    this.#innerOnesByEnclosingIdMap = Map.groupBy(enclosedOnes, ({ enclosingAbstractionId }) => enclosingAbstractionId);
  }

  // Every abstraction of a file is read from 1 index, because an index for each of them makes the time of a large run grow with the square of its size.
  static getIndexOf(abstractionsFile) {
    if (!indexedFileByFileMap.has(abstractionsFile)) indexedFileByFileMap.set(abstractionsFile, new AbstractionsFile(abstractionsFile));
    return indexedFileByFileMap.get(abstractionsFile);
  }

  listRelationsFrom(id) {
    this.#relationsByFromIdMap ??= Map.groupBy(this.relations, ({ fromId }) => fromId);
    return this.#relationsByFromIdMap.get(id) ?? [];
  }

  listRelationsTo(id) {
    this.#relationsByToIdMap ??= Map.groupBy(this.relations, ({ toId }) => toId);
    return this.#relationsByToIdMap.get(id) ?? [];
  }

  findAbstractionOrDecision(id) {
    return this.#abstractionOrDecisionByIdMap.get(id);
  }

  findChange(abstractionId) {
    return this.#changeByAbstractionIdMap.get(abstractionId);
  }

  isTheTitleOfADecision(abstractionId) {
    return this.#titleIds.has(abstractionId);
  }

  listAbstractionsAndDecisions() {
    return this.#abstractionsAndDecisions;
  }

  listAbstractionsAndDecisionsOfTheIds(ids) {
    return ids.map(id => this.findAbstractionOrDecision(id)).filter(listed => listed !== undefined);
  }

  listInnerAbstractionsAndDecisions(abstractionId) {
    return this.#innerOnesByEnclosingIdMap.get(abstractionId) ?? [];
  }

  listEnclosingAbstractions(id) {
    const enclosed = this.findAbstractionOrDecision(id);
    const visitedAbstractions = new Set();
    let current = enclosed;
    while (current !== undefined && !visitedAbstractions.has(current)) {
      visitedAbstractions.add(current);
      current = this.findAbstractionOrDecision(current.enclosingAbstractionId);
    }
    visitedAbstractions.delete(enclosed);
    return [...visitedAbstractions];
  }
}
