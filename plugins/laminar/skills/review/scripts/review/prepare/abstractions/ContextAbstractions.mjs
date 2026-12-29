import path from "node:path";
import { ReviewScope, Scale } from "../../../abstractions/Abstraction.mjs";
import { DeclaredAbstractions } from "./DeclaredAbstractions.mjs";

const createIdOfTheContext = (source, fullName) => `context:${source}:${fullName}`;

const isAnotherDeclaration = (abstraction, fromLine) => fromLine !== undefined && abstraction.places[0].fromLine !== undefined && abstraction.places[0].fromLine !== fromLine;

// The abstractions that the file of a run holds only as context and never judges. Each is made once, and its id says the source and the full name.
export class ContextAbstractions {
  #contextByIdMap = new Map();
  #createFolderPlace;
  #createFilePlace;
  #countLines;
  #abstractionsOfTheRun;

  // The places come from the listing of the folders of the run; countLines gives the count of the lines of a file, 0 where the run read none.
  constructor({ createFolderPlace = () => undefined, createFilePlace = () => undefined, countLines = () => 0, abstractionsOfTheRun = new DeclaredAbstractions([]) } = {}) {
    this.#createFolderPlace = createFolderPlace;
    this.#createFilePlace = createFilePlace;
    this.#countLines = countLines;
    this.#abstractionsOfTheRun = abstractionsOfTheRun;
  }

  // The context types of 1 full name at different lines, such as 2 local classes, are 2 abstractions.
  addType({ source, name, qualifiedName, fromLine, toLine }) {
    return this.#addDeclaration({ scale: Scale.CLASS, source, name, fullName: qualifiedName, fromLine, toLine });
  }

  // Gives the id of the abstraction that the run holds for a type, a method or a value, and makes a context abstraction only where it holds none.
  giveIdOf(declaration) {
    return this.#abstractionsOfTheRun.findIdOf(declaration) ?? this.#addDeclaration({ enclosingAbstractionId: this.#abstractionsOfTheRun.findIdOfTheTypeAround(declaration), ...declaration });
  }

  // A file is named with its extension, because a type of the file takes the name without it.
  addFile(source, enclosingAbstractionId) {
    const id = createIdOfTheContext(source, source);
    if (!this.#contextByIdMap.has(id)) {
      const lineCount = this.#countLines(source);
      const place = lineCount ? { source, fromLine: 1, toLine: lineCount } : { source };
      this.#addContext({ id, scale: Scale.CLASS, name: path.posix.basename(source), namePlace: this.#createFilePlace(source), places: [place], ...(enclosingAbstractionId ? { enclosingAbstractionId } : {}) });
    }
    return id;
  }

  addFolder(folderPath, enclosingAbstractionId) {
    const listedPlace = this.#createFolderPlace(folderPath);
    const id = createIdOfTheContext(listedPlace?.source, folderPath);
    if (!this.#contextByIdMap.has(id)) {
      this.#addContext({ id, scale: Scale.MODULE, name: folderPath, namePlace: listedPlace, places: [listedPlace], ...(enclosingAbstractionId ? { enclosingAbstractionId } : {}) });
    }
    return id;
  }

  list() {
    return [...this.#contextByIdMap.values()];
  }

  #addDeclaration({ scale, source, name, fullName, fromLine, toLine, nameLine = fromLine, enclosingAbstractionId }) {
    const id = this.#findFreeId(createIdOfTheContext(source, fullName), fromLine);
    if (!this.#contextByIdMap.has(id)) {
      const namePlace = nameLine === undefined ? { source } : { source, fromLine: nameLine };
      const place = fromLine === undefined ? { source } : { source, fromLine, toLine };
      this.#addContext({ id, scale, name, namePlace, places: [place], ...(enclosingAbstractionId === undefined ? {} : { enclosingAbstractionId }) }, fullName);
    }
    return id;
  }

  #findFreeId(firstId, fromLine) {
    let id = firstId;
    for (let number = 2; this.#isTheIdOfAnother(id, fromLine); number += 1) id = `${firstId}~${number}`;
    return id;
  }

  // The run can hold a step of a method under the name of the method that the step calls.
  #isTheIdOfAnother(id, fromLine) {
    if (this.#contextByIdMap.has(id)) return isAnotherDeclaration(this.#contextByIdMap.get(id).abstraction, fromLine);
    return this.#abstractionsOfTheRun.holdsTheId(id);
  }

  #addContext(abstraction, shownName = abstraction.name) {
    this.#contextByIdMap.set(abstraction.id, { abstraction: { ...abstraction, reviewScope: ReviewScope.CONTEXT_ONLY }, shownName });
  }
}
