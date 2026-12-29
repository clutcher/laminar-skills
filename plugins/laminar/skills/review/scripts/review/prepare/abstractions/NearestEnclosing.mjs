import { ReviewScope } from "../../../abstractions/Abstraction.mjs";
import { LISTED_UNDER_KEY, ShownNames, findListedUnderByTheEnclosing } from "../../abstractions/ReviewedAbstractions.mjs";

const createByIdMap = abstractions => new Map(abstractions.map(abstraction => [abstraction.id, abstraction]));

function standsInside(innerId, outerId, abstractionByIdMap) {
  if (outerId === undefined) return true;
  const visitedIds = new Set();
  for (let id = innerId; id !== undefined && !visitedIds.has(id); id = abstractionByIdMap.get(id)?.enclosingAbstractionId) {
    if (id === outerId) return true;
    visitedIds.add(id);
  }
  return false;
}

function leaveOutAKnownShownName({ shownName, ...abstraction }, namesByTheNearest) {
  return namesByTheNearest.read(abstraction) === shownName ? abstraction : { ...abstraction, shownName };
}

function createListedUnder(abstraction, listedUnder, { former, nearest }) {
  const listedUnderId = LISTED_UNDER_KEY in listedUnder ? listedUnder[LISTED_UNDER_KEY] ?? undefined : findListedUnderByTheEnclosing(abstraction, former);
  return listedUnderId === findListedUnderByTheEnclosing(abstraction, nearest) ? {} : { [LISTED_UNDER_KEY]: listedUnderId ?? null };
}

// The tree of the change knows only what the change lists, so it can put a type under the folder of its file, or a field under the file of its type. Where the run holds the nearer one, that one encloses. The shown name and the order of the judges keep what the tree of the change says.
export function encloseByTheNearest({ abstractions, listedUnderByIdMap }, nearestIdByIdMap) {
  const abstractionByIdMap = createByIdMap(abstractions);
  const isMoved = ({ id, reviewScope, enclosingAbstractionId }) => {
    const nearestId = nearestIdByIdMap.get(id);
    return reviewScope !== ReviewScope.CONTEXT_ONLY && nearestId !== undefined && nearestId !== enclosingAbstractionId && nearestId !== id && standsInside(nearestId, enclosingAbstractionId, abstractionByIdMap);
  };
  const movedIds = new Set(abstractions.filter(isMoved).map(({ id }) => id));
  const relinked = abstractions.map(abstraction => (movedIds.has(abstraction.id) ? { ...abstraction, enclosingAbstractionId: nearestIdByIdMap.get(abstraction.id) } : abstraction));
  const formerNames = new ShownNames(abstractionByIdMap);
  const named = relinked.map(abstraction => ({ ...abstraction, shownName: formerNames.read(abstractionByIdMap.get(abstraction.id)) }));
  const namesByTheNearest = new ShownNames(createByIdMap(named));
  const listedUnderOfTheMoved = [...movedIds].map(id => {
    const abstraction = abstractionByIdMap.get(id);
    return [id, createListedUnder(abstraction, listedUnderByIdMap.get(id), { former: abstractionByIdMap.get(abstraction.enclosingAbstractionId), nearest: abstractionByIdMap.get(nearestIdByIdMap.get(id)) })];
  });
  return {
    abstractions: named.map(abstraction => leaveOutAKnownShownName(abstraction, namesByTheNearest)),
    listedUnderByIdMap: new Map([...listedUnderByIdMap, ...listedUnderOfTheMoved]),
  };
}
