import path from "node:path";
import { ReviewScope, Scale, isAMethodWithNoBody } from "../../../abstractions/Abstraction.mjs";
import { ABSTRACTION_KINDS, Scale as CodeScale, isTheSameNameAcrossConventions } from "../../../code/index.mjs";
import { SCALES_OF_A_FOLDER } from "../../abstractions/ReviewedAbstractions.mjs";
import { ContextAbstractions } from "./ContextAbstractions.mjs";
import { isANamespace } from "./statements/GraphDeclarations.mjs";

export const DECLARES_METHODS_OUTSIDE_THE_TYPE = /\.(go|rs|cpp|cc|cxx|hpp|h|swift)$/;

const countLinesAfterTheFirst = ({ fromLine, toLine }) => toLine - fromLine;

const compareByLineCount = (left, right) => countLinesAfterTheFirst(left.place) - countLinesAfterTheFirst(right.place);

const readNameOfTheType = name => name?.replaceAll("::", ".");

const startsInside = (outer, inner) => outer.fromLine !== undefined && inner.fromLine !== undefined && outer.fromLine <= inner.fromLine && inner.fromLine <= outer.toLine;

const holdsTheLines = (outer, inner) => startsInside(outer, inner) && inner.toLine <= outer.toLine;

// The extract step gives the primary constructor of Kotlin the lines of the whole body of its class, so those lines say nothing about what stands in it.
const holdsTheLinesOfItsClass = ({ name, places: [place] }) => name === "constructor" && place.source.endsWith(".kt");

// The extract step ends the last field of a class in Python 1 blank line after the class, so where no type holds all the lines, the type that holds the first line counts.
const findInnermostAround = (typesWithPlaces, place) => [holdsTheLines, startsInside]
  .map(isAround => typesWithPlaces.filter(typeWithPlace => isAround(typeWithPlace.place, place)).sort(compareByLineCount)[0])
  .find(Boolean);

export const listDeclaredTypesOfTheCodeGraph = codeGraph => (codeGraph?.abstractions ?? [])
  .filter(declared => declared.scale === CodeScale.CLASS.name && declared.kind !== ABSTRACTION_KINDS.FILE && declared.place?.startLine !== undefined && !isANamespace(declared))
  .map(({ reviewId, name, qualifiedName, place }) => ({ reviewId, name, qualifiedName, source: place.file, fromLine: place.startLine, toLine: place.endLine }));

const isNoType = declared => declared.scale === CodeScale.METHOD.name || declared.scale === CodeScale.VARIABLE.name || declared.kind === ABSTRACTION_KINDS.FILE || isANamespace(declared);

// By source, the names that stand in it for no type, such as of a method, a variable, a namespace or the file, so no context type takes such a name.
export const listNamesOfNoTypeBySourceMap = codeGraph => new Map([...Map.groupBy((codeGraph?.abstractions ?? []).filter(isNoType), ({ place }) => place?.file)]
  .map(([source, declared]) => [source, new Set(declared.flatMap(({ name, qualifiedName }) => [name, qualifiedName]).map(readNameOfTheType))]));

// The review ids of what the code graph places in the file itself, beside every type, such as a free function of Go.
export const listReviewIdsBesideTheTypes = codeGraph => {
  const abstractions = codeGraph?.abstractions ?? [];
  const idsOfTheFiles = new Set(abstractions.filter(({ kind }) => kind === ABSTRACTION_KINDS.FILE).map(({ id }) => id));
  return new Set(abstractions.filter(({ enclosingAbstractionId }) => idsOfTheFiles.has(enclosingAbstractionId)).map(({ reviewId }) => reviewId));
};

// The review ids of the files that are abstractions of the review, such as a file of functions or a file that gives its name to a type in it.
export const listReviewIdsOfTheFiles = codeGraph => new Set((codeGraph?.abstractions ?? []).filter(({ kind, reviewId }) => kind === ABSTRACTION_KINDS.FILE && reviewId).map(({ reviewId }) => reviewId));

const readLastSegmentOfTheName = name => name.slice(name.lastIndexOf(".") + 1);

// A method stands inside a class that holds all its lines and more, such as the class of its whole file, so that class is not one the method declares.
const isDeclaredInTheMethod = (method, type) => startsInside(method, type) && !(holdsTheLines(type, method) && countLinesAfterTheFirst(type) > countLinesAfterTheFirst(method));

// A placed abstraction is 1 abstraction of the file of a run with what the tree of today says about its place: the type name it shows around it, its own shown name, the id it is listed under, and whether the change only mentions it.
export class EnclosingIds {
  constructor(placedAbstractions, declaredTypes, idsBesideTheTypes = new Set(), idsOfTheFiles = new Set(), { namesOfNoTypeBySourceMap = new Map(), contextAbstractions = new ContextAbstractions() } = {}) {
    this.placedByIdMap = new Map(placedAbstractions.map(placed => [placed.abstraction.id, placed]));
    this.classesBySourceMap = Map.groupBy(placedAbstractions.filter(({ abstraction }) => abstraction.scale === Scale.CLASS && abstraction.reviewScope !== ReviewScope.CONTEXT_ONLY), ({ abstraction }) => abstraction.places[0].source);
    this.methodsBySourceMap = Map.groupBy(placedAbstractions.filter(({ abstraction }) => abstraction.scale === Scale.METHOD), ({ abstraction }) => abstraction.places[0].source);
    this.declaredTypes = declaredTypes;
    this.typesBySourceMap = Map.groupBy(declaredTypes.filter(type => !this.placedByIdMap.has(type.reviewId)), ({ source }) => source);
    this.idsBesideTheTypes = idsBesideTheTypes;
    this.idsOfTheFiles = idsOfTheFiles;
    this.namesOfNoTypeBySourceMap = namesOfNoTypeBySourceMap;
    this.contextAbstractions = contextAbstractions;
  }

  findEnclosingIdOf(abstractionId) {
    const placed = this.placedByIdMap.get(abstractionId);
    const listedUnder = this.placedByIdMap.get(placed.listedUnderId);
    if (!listedUnder) return this.findIdOfTheTypeOfAMethodWithNoBody(placed);

    const [place] = placed.abstraction.places;
    if (place.fromLine === undefined || listedUnder.abstraction.scale === Scale.METHOD) return placed.listedUnderId;

    const classes = this.listClassesBeside(placed.abstraction);
    // A variable that is not listed under a method is a field, also where a method declares it, such as in a constructor of Python.
    const methodAround = placed.abstraction.scale === Scale.VARIABLE ? undefined : this.findMethodAround(placed.abstraction);
    if (methodAround) {
      const classesInTheMethod = classes.filter(other => isDeclaredInTheMethod(methodAround.places[0], other.abstraction.places[0]));
      return this.findIdOfTheClassAround(placed.abstraction, classesInTheMethod) ?? methodAround.id;
    }

    const idOfTheNamedType = placed.enclosingTypeName ? this.findIdOfTheNamedType(placed, classes) : undefined;
    return idOfTheNamedType ?? this.findIdOfTheClassAround(placed.abstraction, classes) ?? this.findIdOfTheFileBeside(placed, classes) ?? this.findIdOfTheFolderFrom(listedUnder);
  }

  listClassesBeside({ id, places: [place] }) {
    return (this.classesBySourceMap.get(place.source) ?? []).filter(({ abstraction }) => abstraction.id !== id);
  }

  // A method that a shape plans with no body is listed under nothing, and its type is the class of its file that its name says.
  findIdOfTheTypeOfAMethodWithNoBody(placed) {
    return isAMethodWithNoBody(placed.abstraction) && placed.enclosingTypeName ? this.findIdOfTheNamedType(placed, this.listClassesBeside(placed.abstraction)) : undefined;
  }

  findMethodAround({ id, places: [place] }) {
    const isLarger = method => countLinesAfterTheFirst(method) > countLinesAfterTheFirst(place);
    const methodsAround = (this.methodsBySourceMap.get(place.source) ?? [])
      .map(({ abstraction }) => abstraction)
      .filter(method => method.id !== id && !holdsTheLinesOfItsClass(method) && holdsTheLines(method.places[0], place) && isLarger(method.places[0]));
    return methodsAround.sort((left, right) => countLinesAfterTheFirst(left.places[0]) - countLinesAfterTheFirst(right.places[0]))[0];
  }

  // The lines of the declaration of a class: a class that gives its file its name stands in the file with the lines of the whole file, and the code graph knows the lines of the class alone and of each extension of it.
  listOwnPlacesOfTheClass({ abstraction }) {
    const [place] = abstraction.places;
    const own = this.declaredTypes.find(type => type.reviewId === abstraction.id && type.source === place.source);
    if (!own) return [place];
    const extensions = this.declaredTypes.filter(type => !type.reviewId && type.source === own.source && type.qualifiedName === own.qualifiedName);
    return [own, ...extensions];
  }

  findIdOfTheNamedType({ abstraction, enclosingTypeName }, classes) {
    const [place] = abstraction.places;
    const nameOfTheType = readNameOfTheType(enclosingTypeName);
    const isNamed = names => names.some(name => readNameOfTheType(name) === nameOfTheType);
    const namedClasses = classes.filter(other => isNamed([other.abstraction.name, other.shownName]));
    const shownNamesOfTheClasses = new Set(namedClasses.map(other => other.shownName));
    const namedTypes = (this.typesBySourceMap.get(place.source) ?? []).filter(type => isNamed([type.name, type.qualifiedName]) && !shownNamesOfTheClasses.has(type.qualifiedName));
    const typesOfTheName = [
      ...namedClasses.flatMap(other => this.listOwnPlacesOfTheClass(other).map(ownPlace => ({ id: other.abstraction.id, place: ownPlace }))),
      ...namedTypes.map(type => ({ type, place: type })),
    ];

    const around = findInnermostAround(typesOfTheName, place);
    if (around) return around.id ?? this.contextAbstractions.addType(around.type);
    // A free function carries the name of the type that names its file, which is no qualified name; the code graph also places a method of a nested type beside every type, where its name is qualified.
    const isAFreeFunction = this.idsBesideTheTypes.has(abstraction.id) && !nameOfTheType.includes(".");
    const declaresItOutside = abstraction.scale === Scale.METHOD && DECLARES_METHODS_OUTSIDE_THE_TYPE.test(place.source) && !isAFreeFunction;
    const classesDeclaredFor = namedClasses.length ? namedClasses : classes.filter(other => other.abstraction.name === readLastSegmentOfTheName(nameOfTheType));
    if (declaresItOutside && classesDeclaredFor.length === 1) return classesDeclaredFor[0].abstraction.id;
    if (abstraction.scale === Scale.CLASS && !namedClasses.length && !this.isTheNameOfNoType(place.source, nameOfTheType)) return this.contextAbstractions.addType({ source: place.source, name: enclosingTypeName, qualifiedName: enclosingTypeName });
    return undefined;
  }

  // A name that the file declares for a type is a type, also where a method, such as a constructor, has it too.
  isTheNameOfNoType(source, name) {
    if (this.declaredTypes.some(type => type.source === source && readNameOfTheType(type.qualifiedName) === name)) return false;
    const stem = path.posix.parse(source).name;
    return name === stem || (this.namesOfNoTypeBySourceMap.get(source)?.has(name) ?? false);
  }

  findIdOfTheClassAround(abstraction, classes) {
    const [place] = abstraction.places;
    const isLargeEnough = other => abstraction.scale !== Scale.CLASS || countLinesAfterTheFirst(other) > countLinesAfterTheFirst(place);
    const classesAround = classes
      .flatMap(other => this.listOwnPlacesOfTheClass(other).map(ownPlace => ({ id: other.abstraction.id, place: ownPlace })))
      .filter(other => holdsTheLines(other.place, place) && isLargeEnough(other.place));
    // A type with the lines of its whole file, such as a module of Ruby, stands in that file, so the file is the last of 2 with the same lines.
    const compareWithTheFileLast = (left, right) => compareByLineCount(left, right) || Number(this.idsOfTheFiles.has(left.id)) - Number(this.idsOfTheFiles.has(right.id));
    return classesAround.sort(compareWithTheFileLast)[0]?.id;
  }

  // A type beside the main type of its file is enclosed by the file: the abstraction of the file where it is one, and else a context abstraction, also where the main type carries the lines of the whole file.
  findIdOfTheFileBeside({ abstraction, listedUnderId, isAMention }, classes) {
    const isTheFile = other => this.idsOfTheFiles.has(other.id);
    if (abstraction.scale !== Scale.CLASS || isTheFile(abstraction) || this.standsWithTheLinesOfItsWholeFile(abstraction)) return undefined;
    const others = classes.map(other => other.abstraction);
    const theFile = others.find(isTheFile);
    if (theFile) return theFile.id;
    // A type that the change only mentions is declared elsewhere, so the file does not enclose it.
    const standsBeside = others.some(other => this.standsWithTheLinesOfItsWholeFile(other)) || this.standsBesideAMainType(abstraction);
    if (isAMention || !standsBeside) return undefined;
    return this.contextAbstractions.addFile(abstraction.places[0].source, this.findIdOfTheFolderFrom(this.placedByIdMap.get(listedUnderId)));
  }

  // The main type of a file takes the name of the file.
  standsBesideAMainType({ name, places: [{ source }] }) {
    const stem = path.posix.parse(source).name;
    const isNamedForTheFile = typeName => isTheSameNameAcrossConventions(typeName, stem);
    const declared = [
      ...this.declaredTypes.filter(type => type.source === source && type.name === type.qualifiedName),
      ...(this.classesBySourceMap.get(source) ?? []).filter(({ isAMention }) => !isAMention).map(({ abstraction }) => abstraction),
    ];
    return !isNamedForTheFile(name) && declared.some(type => isNamedForTheFile(type.name));
  }

  standsWithTheLinesOfItsWholeFile({ id, places: [place] }) {
    const own = this.declaredTypes.find(type => type.reviewId === id && type.source === place.source);
    return Boolean(own) && place.fromLine === 1 && countLinesAfterTheFirst(own) < countLinesAfterTheFirst(place);
  }

  findIdOfTheFolderFrom(placed) {
    let at = placed;
    while (at.listedUnderId && !SCALES_OF_A_FOLDER.has(at.abstraction.scale)) at = this.placedByIdMap.get(at.listedUnderId);
    return at.abstraction.id;
  }
}
