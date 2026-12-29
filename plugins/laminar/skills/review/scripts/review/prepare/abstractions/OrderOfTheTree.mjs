import { Scale } from "../../../abstractions/Abstraction.mjs";
import { FOLDER_LISTING_FILE } from "../../abstractions/FolderListing.mjs";

const isAStep = ({ scale }) => scale === undefined;

const compareTexts = (left, right) => (left < right ? -1 : Number(left > right));

function readPath({ scale, name, places: [{ source, heading }] }) {
  if (scale === Scale.MODULE) return name;
  return source === FOLDER_LISTING_FILE ? heading : source;
}

// A value stands at the first of its lines, because the line of its name can stand in the head of the method around it.
const readLine = ({ scale, namePlace, places: [place] }) => (scale === Scale.VARIABLE ? place.fromLine : undefined) ?? namePlace.fromLine ?? 0;

function rankOnOneLine(abstraction) {
  if (isAStep(abstraction)) return 0;
  return abstraction.scale === Scale.VARIABLE ? 2 : 1;
}

const compareInAFolder = (left, right) => compareTexts(readPath(left), readPath(right));

const compareInCode = (left, right) => Number(isAStep(right)) - Number(isAStep(left)) || readLine(left) - readLine(right) || rankOnOneLine(left) - rankOnOneLine(right);

// The order of the tree: in a folder by path, in a type by the line of the name, and in a method its steps first and then its values. A method and a step that nothing encloses, which a relation or a decision brought, stand last.
export function putInTheOrderOfTheTree(abstractions) {
  const ids = new Set(abstractions.map(({ id }) => id));
  const innerByEnclosingIdMap = Map.groupBy(abstractions, ({ enclosingAbstractionId }) => enclosingAbstractionId);
  const listFrom = abstraction => {
    const inner = innerByEnclosingIdMap.get(abstraction.id) ?? [];
    return [abstraction, ...inner.toSorted(abstraction.scale === Scale.MODULE ? compareInAFolder : compareInCode).flatMap(listFrom)];
  };
  const outermost = abstractions.filter(({ enclosingAbstractionId }) => !ids.has(enclosingAbstractionId));
  const isBroughtByARelation = abstraction => isAStep(abstraction) || abstraction.scale === Scale.METHOD;
  return [...outermost.filter(abstraction => !isBroughtByARelation(abstraction)), ...outermost.filter(isBroughtByARelation)].flatMap(listFrom);
}
