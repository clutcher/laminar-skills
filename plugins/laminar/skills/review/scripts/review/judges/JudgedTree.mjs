import { isAMethodWithNoBody, Scale } from "../../abstractions/Abstraction.mjs";
import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { JudgedAbstraction } from "./JudgedAbstraction.mjs";

function createTargetsInTheirOrder({ judgedOrder, fieldGroups = [] }) {
  const groupByIdMap = new Map(fieldGroups.flatMap(({ ids }) => ids.map(id => [id, ids])));
  return judgedOrder
    .filter(({ id }) => (groupByIdMap.get(id)?.[0] ?? id) === id)
    .map(({ id }) => new TargetAbstractionIds(groupByIdMap.get(id) ?? [id]));
}

const readMovedPlaces = ({ judgedOrder }) => new Map(judgedOrder
  .filter(({ listedUnderAbstractionId }) => listedUnderAbstractionId !== undefined)
  .map(({ id, listedUnderAbstractionId }) => [id, listedUnderAbstractionId ?? undefined]));

// The abstractions of the review in the order in which they are judged, each under the judged one that encloses it. The fields of 1 group are 1 of them.
export class JudgedTree {
  #inOrder;
  #enclosingIdByIdMap;
  #judgedByIdMap;
  #innerOnesByIdMap;

  constructor(given) {
    const listed = createTargetsInTheirOrder(given.runFacts).map(target => new JudgedAbstraction(target, given));
    this.#inOrder = listed;
    this.#judgedByIdMap = new Map(listed.map(judged => [judged.id, judged]));
    this.#enclosingIdByIdMap = this.#createEnclosingIds(given);
    this.#innerOnesByIdMap = Map.groupBy(listed, judged => this.#enclosingIdByIdMap.get(judged.id));
  }

  // A method that a shape plans with no body stands under nothing.
  #createEnclosingIds({ abstractionsFile, runFacts }) {
    const movedIdByIdMap = readMovedPlaces(runFacts);
    const readEnclosingId = ({ id }) => {
      if (movedIdByIdMap.has(id)) return movedIdByIdMap.get(id);
      const abstraction = abstractionsFile.findAbstractionOrDecision(id);
      return isAMethodWithNoBody(abstraction) || !this.#judgedByIdMap.has(abstraction.enclosingAbstractionId) ? undefined : abstraction.enclosingAbstractionId;
    };
    return new Map(this.#inOrder.map(judged => [judged.id, readEnclosingId(judged)]));
  }

  listInOrder() {
    return this.#inOrder.filter(judged => !judged.isAMethodWithNoBody);
  }

  listMethodsWithNoBody() {
    return this.#inOrder.filter(judged => judged.isAMethodWithNoBody);
  }

  find(id) {
    return this.#judgedByIdMap.get(id);
  }

  findEnclosing({ id }) {
    return this.#judgedByIdMap.get(this.#enclosingIdByIdMap.get(id));
  }

  findApplication(judged) {
    let enclosing = this.findEnclosing(judged);
    while (enclosing !== undefined && enclosing.scale !== Scale.SYSTEM) enclosing = this.findEnclosing(enclosing);
    return enclosing;
  }

  listInner({ id }) {
    return this.#innerOnesByIdMap.get(id) ?? [];
  }

  listEveryInner(judged) {
    return this.listInner(judged).flatMap(inner => [inner, ...this.listEveryInner(inner)]);
  }
}

const treeByFactsMap = new WeakMap();

// 1 run asks for the tree in each call of a judge that reads it.
export function getJudgedTree(given) {
  if (!treeByFactsMap.has(given.runFacts)) treeByFactsMap.set(given.runFacts, new JudgedTree(given));
  return treeByFactsMap.get(given.runFacts);
}
