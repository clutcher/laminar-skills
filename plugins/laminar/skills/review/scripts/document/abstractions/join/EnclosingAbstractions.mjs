import { RelationKind } from "../../../abstractions/Abstraction.mjs";
import { HeadingLookup } from "../HeadingLookup.mjs";
import { EnclosingStatement } from "./ThingJoin.mjs";

function listOwnerRefsByRefMap(relations) {
  const ownerRefsByRefMap = new Map();
  for (const { relation, fromRef, toRef } of relations) {
    if (relation !== RelationKind.OWNS || fromRef === toRef) continue;
    ownerRefsByRefMap.set(toRef, (ownerRefsByRefMap.get(toRef) ?? new Set()).add(fromRef));
  }
  return ownerRefsByRefMap;
}

const createStatedRule = statedBy => thing => (thing.statedBy === statedBy ? thing.statedEnclosingRef : undefined);

function createOwnerRule(ownerRefsByRefMap) {
  return thing => {
    if (thing.isARowOrItem) return undefined;
    const ownerRefs = ownerRefsByRefMap.get(thing.ref);
    return ownerRefs?.size === 1 ? [...ownerRefs][0] : undefined;
  };
}

class EnclosingLinks {
  constructor(things) {
    this.enclosingRefsByRefMap = new Map(things.filter(thing => thing.isHeading && thing.enclosingRef !== undefined).map(thing => [thing.ref, thing.enclosingRef]));
    this.droppedRefsByRefMap = new Map();
  }

  addLink(ref, enclosingRef) {
    if (this.enclosingRefsByRefMap.has(ref)) return;
    if (this.isEnclosedOrTheSame(enclosingRef, ref)) {
      this.droppedRefsByRefMap.set(ref, [...this.listDroppedRefs(ref), enclosingRef]);
      return;
    }
    this.enclosingRefsByRefMap.set(ref, enclosingRef);
  }

  isEnclosedOrTheSame(ref, enclosingRef) {
    for (let current = ref; current !== undefined; current = this.enclosingRefsByRefMap.get(current)) {
      if (current === enclosingRef) return true;
    }
    return false;
  }

  findEnclosingRef(ref) {
    return this.enclosingRefsByRefMap.get(ref);
  }

  listDroppedRefs(ref) {
    return this.droppedRefsByRefMap.get(ref) ?? [];
  }
}

function findEnclosingHeadingRef(thing, headingLookup) {
  if (thing.isRule) return headingLookup.findSectionIdAboveTheLine(thing.namePlace.fromLine);
  if (thing.headingLine === undefined) return undefined;
  return headingLookup.findHeadingAboveTheLine(thing.headingLine)?.id;
}

export function setEnclosingAbstractions(things, headings, relations) {
  const statedRules = [
    createStatedRule(EnclosingStatement.FORMAL_BLOCK),
    createStatedRule(EnclosingStatement.TEXT),
    createOwnerRule(listOwnerRefsByRefMap(relations)),
  ];
  const links = new EnclosingLinks(things);
  const foundThings = things.filter(thing => !thing.isHeading);
  for (const findEnclosingRef of statedRules) {
    for (const thing of foundThings) {
      const enclosingRef = findEnclosingRef(thing);
      if (enclosingRef !== undefined) links.addLink(thing.ref, enclosingRef);
    }
  }

  const headingLookup = new HeadingLookup(headings);
  for (const thing of foundThings) {
    const headingRef = findEnclosingHeadingRef(thing, headingLookup);
    if (headingRef !== undefined) links.addLink(thing.ref, headingRef);
  }
  return things.map(thing => ({ ...thing, enclosingRef: links.findEnclosingRef(thing.ref), droppedEnclosingRefs: links.listDroppedRefs(thing.ref) }));
}
