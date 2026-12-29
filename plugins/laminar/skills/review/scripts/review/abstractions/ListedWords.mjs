import { ReviewScope, Scale, isAMethodWithNoBody } from "../../abstractions/Abstraction.mjs";
import { Scale as CodeScale, formatDisplayName } from "../../code/index.mjs";
import { WORD_OF_THE_SCALE_BY_LISTED_SCALE_MAP } from "./FileForm.mjs";
import { stopOnTheFile } from "./ReviewedAbstractionStop.mjs";

export const omitWhatIsUnknown = fields => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));

const readWordOfTheScale = scale => {
  if (scale === undefined) return CodeScale.CLASS.name;
  return WORD_OF_THE_SCALE_BY_LISTED_SCALE_MAP.get(scale) ?? stopOnTheFile(`holds the scale ${scale}, which the reader does not know`);
};

// Only a type and a method give their name to what stands inside them.
export const givesItsNameToWhatStandsInside = enclosing => enclosing?.scale === Scale.CLASS || enclosing?.scale === Scale.METHOD;

// The tree of the scripts lists an abstraction under the one that encloses it, where that one is judged; run-facts.json says it only where the tree differs.
export function findListedUnderByTheEnclosing(listed, enclosing) {
  if (!enclosing || enclosing.reviewScope === ReviewScope.CONTEXT_ONLY || isAMethodWithNoBody(listed)) return undefined;
  return enclosing.id;
}

// The shown name of an abstraction starts or ends with the name of the type or the method around it, or holds none.
export function readTheTypeOfAShownName({ scale, name }, shownName) {
  const word = readWordOfTheScale(scale);
  if (word === CodeScale.CLASS.name) return shownName.endsWith(`.${name}`) ? shownName.slice(0, -name.length - 1) : null;
  if (word === CodeScale.VARIABLE.name && shownName.startsWith(`${name} in `)) return shownName.slice(name.length + 4);
  return shownName.endsWith(`#${name}`) ? shownName.slice(0, -name.length - 1) : null;
}

export const buildShownName = ({ scale, name }, nameOfTheEnclosing) => formatDisplayName(readWordOfTheScale(scale), name, nameOfTheEnclosing);

// The shown names of the abstractions of the list, each worked out from the link where the file holds none.
export class ShownNames {
  #listedByIdMap;
  #shownNameByIdMap = new Map();
  #idsBeingRead = new Set();

  constructor(listedByIdMap) {
    this.#listedByIdMap = listedByIdMap;
  }

  read(listed) {
    if (listed.shownName !== undefined) return listed.shownName;
    if (!this.#shownNameByIdMap.has(listed.id)) {
      if (this.#idsBeingRead.has(listed.id)) stopOnTheFile(`encloses ${listed.id} in itself`);
      this.#idsBeingRead.add(listed.id);
      this.#shownNameByIdMap.set(listed.id, buildShownName(listed, this.findNameOfTheEnclosing(listed)));
    }
    return this.#shownNameByIdMap.get(listed.id);
  }

  findNameOfTheEnclosing(listed) {
    const enclosing = this.#listedByIdMap.get(listed.enclosingAbstractionId);
    return givesItsNameToWhatStandsInside(enclosing) ? this.read(enclosing) : null;
  }
}
