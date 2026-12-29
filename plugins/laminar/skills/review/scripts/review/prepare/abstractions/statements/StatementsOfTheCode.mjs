import { BodyAvailability, Mention, ReviewScope } from "../../../../abstractions/Abstraction.mjs";
import { FOLDER_LISTING_FILE } from "../../../abstractions/FolderListing.mjs";
import { listUsesInTheFile } from "./CallersInTheFile.mjs";
import { listCalledOperations, listCallsInLoops } from "./CallsInLoops.mjs";
import { CodeForm, isADecidingLine, isAFolder, isAMethod, mustANodeBeOpened, readScale } from "./CodeNode.mjs";
import { CodeTree, isListedAsAPart } from "./CodeTree.mjs";
import { listDecidingLines } from "./DecidingLines.mjs";
import { listStepsOfTheMethod } from "./MethodSteps.mjs";
import { StatedCode } from "./StatedCode.mjs";

const createKeyWhereGiven = (key, value) => (value === undefined ? {} : { [key]: value });

const createIdOfTheContext = (source, name) => `context:${source}:${name || "unnamed"}`;

const isAFileNode = ({ form }) => form === CodeForm.FILE;

const isNamedAndPlacedAs = ({ name, places: [place] }, node) => name === node.name && place.source === node.path;

const standsAroundTheLine = ({ places: [place] }, line) => place.fromLine === undefined || (place.fromLine - 1 <= line && line <= (place.toLine ?? place.fromLine));

function addTheStepsOfEachReviewedMethod(nodes, readFileLines) {
  return nodes.flatMap(node => {
    const isAReviewedMethod = isAMethod(node) && node.isReviewed;
    return isAReviewedMethod ? [node, ...listStepsOfTheMethod(node, readFileLines(node.path))] : [node];
  });
}

const listDecidersOutside = (decidingLines, refs) => new Map(decidingLines.map(({ decider }) => decider).filter(decider => decider !== undefined && !refs.has(decider.ref)).map(decider => [decider.ref, decider])).values();

const keepTheEnclosingWhereShown = refs => node => (refs.has(node.enclosingRef) ? node : { ...node, enclosingRef: undefined });

// What the source of a code run states about its abstractions: the text of each declaration, the types, methods and values around it, the steps of each judged method, the lines that decide, and the calls between them.
export class StatementsOfTheCode {
  #readFileLines;
  #nodesOfTheTree;
  #everyMethod;
  #statedCode;
  #idByRefMap = new Map();
  #takenIds = new Set();

  // reviewedAbstractions is the tree of the abstractions of the change, as the builder of the tree gives it; readFileLines gives the lines of a file of the run, or null.
  constructor({ graphAbstractions, reviewedAbstractions }, readFileLines) {
    const tree = new CodeTree(graphAbstractions, reviewedAbstractions, readFileLines);
    this.#readFileLines = readFileLines;
    this.#nodesOfTheTree = addTheStepsOfEachReviewedMethod(tree.listNodesOfTheReview(), readFileLines);
    this.#everyMethod = tree.listEveryMethod().filter(({ lines }) => lines !== undefined);
  }

  // The folders and the files that need a line in the listing of the folders of the run.
  listContextPaths() {
    const [folders, files] = [this.#nodesOfTheTree.filter(isAFolder), this.#nodesOfTheTree.filter(node => !isAFolder(node))];
    return { folderPaths: folders.map(folder => folder.path), filePaths: files.map(file => file.path) };
  }

  // Gives each abstraction of the change its texts, and adds the context around it with the steps of each judged method.
  addTo(abstractions, folderListing) {
    this.#statedCode = new StatedCode(this.#nodesOfTheTree, folderListing, this.#readFileLines);
    return this.#joinTheNodes(this.#nodesOfTheTree, abstractions);
  }

  // By the id of a type, a method or a value, the id of what the source shows directly around it.
  createNearestIdByIdMap() {
    const inCode = this.#nodesOfTheTree.filter(node => !isAFolder(node) && !isAFileNode(node) && this.#idByRefMap.has(node.enclosingRef));
    return new Map(inCode.map(({ ref, enclosingRef }) => [this.#idByRefMap.get(ref), this.#idByRefMap.get(enclosingRef)]));
  }

  // Adds what the enrichments of the run name: the calls in the loops, the lines that decide and the uses of a judged method in its file. loopsByTheEndMethod and findLoopLineOfTheCall come from LoopsOfTheMethods, inOutOperations and entryBoundaries hold the places that may decide.
  addWhatTheEnrichmentsName(abstractions, { inOutOperations, entryBoundaries, ...loops }) {
    const reviewedMethods = this.#nodesOfTheTree.filter(node => isAMethod(node) && node.isReviewed);
    const calls = listCallsInLoops(loops, reviewedMethods, this.#readFileLines);
    const decidingLines = listDecidingLines({ inOutOperations, entryBoundaries }, this.#everyMethod, this.#readFileLines);
    const refsOfTheTree = new Set(this.#nodesOfTheTree.map(({ ref }) => ref));
    const deciders = [...listDecidersOutside(decidingLines, refsOfTheTree)].map(keepTheEnclosingWhereShown(refsOfTheTree));
    const refsOfTheShownMethods = new Set([...refsOfTheTree, ...deciders.map(({ ref }) => ref)]);
    const uses = listUsesInTheFile(reviewedMethods, this.#everyMethod, this.#readFileLines).filter(({ fromRef }) => refsOfTheShownMethods.has(fromRef));

    this.#statedCode.addNodes([...deciders, ...decidingLines]);
    const withTheDeciders = this.#joinTheNodes(deciders, abstractions);
    const decisions = decidingLines.map(line => this.#createDecision(line, withTheDeciders));
    const calledOperations = listCalledOperations(calls);
    this.#statedCode.addNodes(calledOperations);
    const joined = this.#joinTheNodes(calledOperations, withTheDeciders);
    return { abstractions: joined, decisions, relations: [...uses, ...calls].map(relation => this.#createRelation(relation)) };
  }

  #joinTheNodes(nodes, abstractions) {
    const takenIds = this.#takenIds;
    const ownIds = new Set(abstractions.map(({ id }) => id));
    // A judged abstraction takes its texts first, so no context with its name and its lines takes them.
    for (const node of nodes) this.#keepTheId(node, node.judgedIds?.map(judgedId => this.#findIdOfTheJudged(judgedId, node, abstractions)).find(Boolean));
    for (const node of nodes.filter(({ ref }) => !this.#idByRefMap.has(ref))) this.#keepTheId(node, abstractions.find(abstraction => !takenIds.has(abstraction.id) && this.#isTheSame(abstraction, node))?.id);
    for (const node of nodes.filter(({ ref }) => !this.#idByRefMap.has(ref))) this.#keepTheId(node, this.#findFreeId(node, ownIds));

    const nodeByIdMap = new Map(nodes.map(node => [this.#idByRefMap.get(node.ref), node]));
    const joined = abstractions.map(abstraction => (nodeByIdMap.has(abstraction.id) ? this.#addTheTexts(abstraction, nodeByIdMap.get(abstraction.id)) : abstraction));
    const added = [...nodeByIdMap].filter(([id]) => !ownIds.has(id)).map(([id, node]) => this.#createContext(id, node));
    return [...joined, ...added];
  }

  #keepTheId({ ref }, id) {
    if (id === undefined) return;
    this.#idByRefMap.set(ref, id);
    this.#takenIds.add(id);
  }

  // The fields of a group carry the id of the group and a number each, so a field is known by its name.
  #findIdOfTheJudged(judgedId, node, abstractions) {
    const isTheJudged = ({ id, name }) => id === judgedId || (id.startsWith(`${judgedId}.`) && name === node.name);
    return abstractions.find(abstraction => !this.#takenIds.has(abstraction.id) && isTheJudged(abstraction))?.id;
  }

  #isTheSame(abstraction, node) {
    const { scale, namePlace } = abstraction;
    if (readScale(node) === undefined || scale !== readScale(node)) return false;
    if (isAFolder(node) || isAFileNode(node)) return namePlace.source === FOLDER_LISTING_FILE && namePlace.heading === node.path;
    return namePlace.source !== FOLDER_LISTING_FILE && isNamedAndPlacedAs(abstraction, node) && standsAroundTheLine(abstraction, this.#statedCode.createNamePlace(node).fromLine);
  }

  #findFreeId(node, ownIds) {
    const firstId = createIdOfTheContext(this.#statedCode.createNamePlace(node).source, node.name);
    let id = firstId;
    for (let number = 2; this.#takenIds.has(id) || ownIds.has(id); number += 1) id = `${firstId}~${number}`;
    return id;
  }

  // A body that a shape or a scale already calls not given stays so.
  #addTheTexts(abstraction, node) {
    const { body, ...texts } = this.#createTexts(node);
    const wholeBody = { ...body, ...abstraction.body };
    const enclosingAbstractionId = abstraction.enclosingAbstractionId ?? this.#findIdOfTheFolderAround(node);
    return { ...abstraction, ...texts, ...(Object.keys(wholeBody).length === 0 ? {} : { body: wholeBody }), ...createKeyWhereGiven("enclosingAbstractionId", enclosingAbstractionId) };
  }

  // The tree of the change knows only the folders that it lists, and the nearest folder above a folder can stand here alone.
  #findIdOfTheFolderAround(node) {
    return isAFolder(node) ? this.#idByRefMap.get(node.enclosingRef) : undefined;
  }

  #createContext(id, node) {
    const namePlace = this.#statedCode.createNamePlace(node);
    return {
      id,
      ...createKeyWhereGiven("scale", readScale(node)),
      name: node.name,
      namePlace,
      ...createKeyWhereGiven("enclosingAbstractionId", this.#idByRefMap.get(node.enclosingRef)),
      ...this.#createTexts(node),
      reviewScope: ReviewScope.CONTEXT_ONLY,
      places: [namePlace],
    };
  }

  #createTexts(node) {
    const furtherStatements = this.#listFurtherStatements(node);
    const internals = this.#statedCode.createInternals(node);
    const holdsABody = mustANodeBeOpened(node) && (!isAMethod(node) || internals !== undefined);
    return {
      ...createKeyWhereGiven("sourceWord", this.#statedCode.createSourceWord(node)),
      ...createKeyWhereGiven("visiblePart", this.#statedCode.createVisiblePart(node)),
      ...createKeyWhereGiven("internals", internals),
      ...(furtherStatements.length === 0 ? {} : { furtherStatements }),
      ...createKeyWhereGiven("mention", this.#isShownAsAPart(node) ? undefined : Mention.NOT_AS_A_PART),
      ...createKeyWhereGiven("body", holdsABody ? { availability: BodyAvailability.MUST_BE_OPENED } : undefined),
    };
  }

  #createDecision(line, abstractions) {
    const id = this.#findFreeId(line, new Set(abstractions.map(abstraction => abstraction.id)));
    this.#keepTheId(line, id);
    return { id, ...createKeyWhereGiven("enclosingAbstractionId", this.#idByRefMap.get(line.enclosingRef)), statements: [this.#statedCode.createDecisionOfTheDecidingLine(line)] };
  }

  #createRelation({ relation, fromRef, toRef, text, around, ...spot }) {
    return {
      kind: relation,
      fromId: this.#idByRefMap.get(fromRef),
      toId: this.#idByRefMap.get(toRef),
      statement: { text, place: this.#statedCode.createPlaceOfTheRelation(this.#statedCode.findNode(fromRef), spot) },
      ...createKeyWhereGiven("surroundingBlocks", around),
    };
  }

  #isShownAsAPart(node) {
    return isListedAsAPart(node, this.#statedCode.findNode(node.enclosingRef)) && !this.#statedCode.isAFieldOnlyByItsAnnotation(node) && !this.#statedCode.isANestedTypeOrAConstant(node);
  }

  #listFurtherStatements(node) {
    if (node.form === CodeForm.FIELD || node.form === CodeForm.LOCAL) return this.#statedCode.listLinesThatSetTheValue(node);
    if (isAMethod(node) || node.form === CodeForm.STEP || isADecidingLine(node)) return [];

    const visiblePartOfTheNode = this.#statedCode.createVisiblePart(node);
    const isOnTheHead = ({ place }) => !isAFolder(node) && place.source === visiblePartOfTheNode?.place.source && place.toLine <= visiblePartOfTheNode.place.toLine;
    return this.#statedCode.listInnerNodes(node)
      .filter(inner => this.#isShownAsAPart(inner))
      .map(inner => this.#statedCode.createVisiblePart(inner))
      .filter(statedText => statedText !== undefined && !isOnTheHead(statedText));
  }
}
