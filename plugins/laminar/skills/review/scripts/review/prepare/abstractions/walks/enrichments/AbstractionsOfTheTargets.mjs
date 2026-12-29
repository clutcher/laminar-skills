import { Scale } from "../../../../../abstractions/Abstraction.mjs";

const readSimpleName = displayName => String(displayName).split(/[#.]/).at(-1).split(" in ")[0].split(":").at(-1);

const listTree = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listTree(abstraction.innerAbstractions ?? [])]);

// What a list about several abstractions is about, as ids of abstractions: a method or a type that the run does not hold becomes a context abstraction.
export class AbstractionsOfTheTargets {
  #contextAbstractions;
  #abstractionByIdMap;

  constructor({ abstractions, methodsWithNoBody = [] }, contextAbstractions) {
    this.#contextAbstractions = contextAbstractions;
    this.#abstractionByIdMap = new Map(listTree([...abstractions, ...methodsWithNoBody]).map(abstraction => [abstraction.id, abstraction]));
  }

  findJudged(id) {
    return this.#abstractionByIdMap.get(id);
  }

  giveIdOfTheMethod(thing) {
    return this.#giveId(Scale.METHOD, thing);
  }

  giveIdOfTheType(thing) {
    return this.#giveId(Scale.CLASS, thing);
  }

  // A field of a schema is found by the line of its name, and an endpoint by the line of its method.
  giveIdOfTheBoundary({ route, path, name, displayName, line, to }) {
    return route
      ? this.#giveId(Scale.METHOD, { path, displayName, from: to, to })
      : this.#giveId(Scale.VARIABLE, { path, name, displayName, from: line, to });
  }

  #giveId(scale, { path, name, displayName, from, to }) {
    const fullName = displayName ?? name;
    return this.#contextAbstractions.giveIdOf({ scale, source: path, name: readSimpleName(fullName), fullName, fromLine: from, toLine: to });
  }
}
