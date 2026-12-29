import { Scale } from "../../../abstractions/Abstraction.mjs";

const isNamed = (abstraction, { name, fullName }) => abstraction.name === name || abstraction.shownName === fullName;

const standsAtTheLines = ({ places: [place] }, { fromLine, toLine }) => place.fromLine === fromLine && (place.toLine ?? place.fromLine) === toLine;

const crossesTheLines = ({ places: [place] }, { fromLine, toLine }) => place.fromLine <= toLine && (place.toLine ?? place.fromLine) >= fromLine;

const startsAtTheLine = ({ places: [place] }, { fromLine }) => place.fromLine === fromLine;

// The abstractions of the run by the file and the scale of a declaration. A type may stand at the lines of its whole file, so its lines only need to cross; 2 methods of 1 name are told apart by their first line.
export class DeclaredAbstractions {
  #abstractionsByKeyMap;
  #ids;

  constructor(abstractions) {
    this.#ids = new Set(abstractions.map(({ id }) => id));
    this.#abstractionsByKeyMap = Map.groupBy(abstractions, ({ scale, places: [place] }) => `${scale} ${place.source}`);
  }

  holdsTheId(id) {
    return this.#ids.has(id);
  }

  // The full name of a method starts with the full name of the type around it.
  findIdOfTheTypeAround({ source, fullName }) {
    const [nameOfTheType, nameInTheType] = fullName.split("#");
    if (nameInTheType === undefined) return undefined;
    return (this.#abstractionsByKeyMap.get(`${Scale.CLASS} ${source}`) ?? []).find(({ name, shownName = name }) => shownName === nameOfTheType)?.id;
  }

  findIdOf(declaration) {
    const named = (this.#abstractionsByKeyMap.get(`${declaration.scale} ${declaration.source}`) ?? []).filter(abstraction => abstraction.places[0].fromLine !== undefined && isNamed(abstraction, declaration));
    const isTheDeclaration = abstraction => crossesTheLines(abstraction, declaration) && (declaration.scale === Scale.CLASS || startsAtTheLine(abstraction, declaration));
    return (named.find(abstraction => standsAtTheLines(abstraction, declaration)) ?? named.find(isTheDeclaration))?.id;
  }
}
