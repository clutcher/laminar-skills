import { RelationKind } from "../abstractions/Abstraction.mjs";
import { isAPlaceInCode } from "../abstractions/SourcePlace.mjs";
import { collapseWhitespace, hasContent, numberTheLines, readName } from "../abstractions/StatedLines.mjs";
import { comesFromAPresentAbstraction, getRelationOrder } from "./RelationFields.mjs";

export function listStatedOwnerships({ id }, abstractionsFile, indexedFile) {
  const ownershipsOfTheData = indexedFile.listRelationsTo(id).filter(relation => relation.kind === RelationKind.OWNS);
  const statedOwnerships = ownershipsOfTheData.filter(ownership => comesFromAPresentAbstraction(ownership, indexedFile));
  return statedOwnerships.sort(getRelationOrder(abstractionsFile));
}

export function listInnermostOwners(statedOwnerships, indexedFile) {
  const enclosingOwnerIds = new Set(statedOwnerships.flatMap(({ fromId }) => indexedFile.listEnclosingAbstractions(fromId).map(({ id }) => id)));
  const innermostOwnerships = statedOwnerships.filter(({ fromId }) => !enclosingOwnerIds.has(fromId));
  return numberTheLines(innermostOwnerships.map(({ fromId, statement: { text, place } }) => ({
    name: collapseWhitespace(indexedFile.findAbstractionOrDecision(fromId).name),
    statedAs: collapseWhitespace(text),
    abstractionId: fromId,
    place,
  })));
}

function findTheAbstractionAround(thing, indexedFile) {
  return indexedFile.isTheTitleOfADecision(thing.id) ? thing : indexedFile.findAbstractionOrDecision(thing.enclosingAbstractionId);
}

export function findTheOnlyStatedOwner(thing, abstractionsFile, indexedFile) {
  const owners = listInnermostOwners(listStatedOwnerships(thing, abstractionsFile, indexedFile), indexedFile);
  return new Set(owners.map(({ name }) => name)).size === 1 ? { name: owners[0].name, place: owners[0].place } : undefined;
}

export function findDeciderOfTheDecision(thing, abstractionsFile, indexedFile) {
  if (!hasContent(thing.decision)) return undefined;

  const owner = findTheOnlyStatedOwner(thing, abstractionsFile, indexedFile);
  if (owner !== undefined) return owner;
  if (!isAPlaceInCode(thing.decision.place)) return undefined;

  const around = findTheAbstractionAround(thing, indexedFile);
  const name = readName(around);
  return name === undefined ? undefined : { name, place: around.namePlace };
}
