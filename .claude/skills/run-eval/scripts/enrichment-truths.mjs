#!/usr/bin/env node
// Reads the abstractions and the enrichments of 1 run folder and lists what in the enrichments cannot be true. It compares with no older form.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findDriver, isTestPath, splitTextIntoLines } from "../../../../plugins/laminar/skills/review/scripts/code/index.mjs";
import { readCallEffects } from "../../../../plugins/laminar/skills/review/scripts/code/extract/finders/LanguageStrategies.mjs";

const USAGE = "usage: enrichment-truths.mjs [--sources <folder below the run folder>] <run folder>...";

const SOURCES_OPTION = "--sources";

const SOURCE_FOLDER_OF_THE_RUN = "source";

const CONTEXT_ONLY = "context only";

const MODES_THAT_READ_SOURCES = new Set(["PATCH", "REPOSITORY"]);

const PATCH_MODE = "PATCH";

// The texts of a shape are lines of the model and not of a file.
const SHAPE_MODE = "SHAPE";

const ENRICHMENTS_OF_A_SEARCH = new Set(["testFriction", "outsideDeclaration", "namedDeclarations", "possiblePlacesOfTheSameDecision", "reachingTests", "loopsThroughTheMethod", "slice"]);

const ENRICHMENTS_OF_THE_OWN_LINES = new Set(["openConstructs", "changedBranches", "commentsWithTheCodeBelow", "callsInsideCallArguments", "functionsInsideCallArguments"]);

// The lines of these lists are the own lines of their first target.
const ENRICHMENTS_OF_THE_LINES_OF_THE_FIRST_TARGET = new Set(["inOutOperation", "rebuiltValue", "typeUsedAsAParameter", "pathFromTheEntry", "pathBehindTheEntry", "memberGroups"]);

// The annotations above a declaration change with it and stand outside its own lines.
const LINES_OF_ANNOTATIONS_ABOVE = 10;

const LISTING_LINE_PATTERN = /^folder (.+)$/;

const ENRICHMENTS_THAT_NAME_THEIR_TARGETS = new Set(["chainGroup", "typesNamedByAVariantWord"]);

const WORD_KINDS_OF_THE_OWN_LINES = new Set(["LITERAL", "READ_IDENTIFIER", "SHARED_READS", "DERIVED_VALUE", "WINDOW"]);

// The text of these items is made by a script and copied from no line.
const ROLES_WITH_A_MADE_TEXT = new Set(["side", "leftOut", "namePattern"]);

export const EnrichmentUntruth = Object.freeze({
  TARGET_IS_NO_ABSTRACTION: "R1 a target id is no abstraction of the run",
  ITEMS_NAME_OTHER_ABSTRACTIONS: "R2 the items name other abstractions than the target",
  ITEM_STANDS_ELSEWHERE: "R3 an item with a record id stands outside the lines of that abstraction",
  OWN_LINE_STANDS_ELSEWHERE: "R4 an own line stands outside the target",
  CALLER_IS_NO_ITEM: "R5 a caller of a chain method is neither a method nor a stop",
  PLACE_WITH_2_TEXTS: "R6 1 place has 2 texts",
  TEXT_IS_NOT_IN_ITS_SOURCE: "R7 a text does not stand in its source at its line",
  CHANGED_BRANCH_ON_NO_CHANGED_LINE: "E3 a changed branch stands on no changed line",
  MISSING_ENRICHMENT: "E4 a judged abstraction lacks an enrichment",
  LOOP_ON_THE_WRONG_SIDE: "E5 a loop or a hop does not fit the lines of its method",
  NO_OWN_LINE_IN_THE_ABSTRACTION: "E6 no own line stands in the abstraction",
  MORE_CHANGED_BRANCHES_THAN_BRANCHES: "E7 more changed branches than branches",
  ANOTHER_TESTED_TYPE: "E8 the tested type is not the abstraction",
  FRICTION_OUTSIDE_THE_TESTS: "E9 the friction stands in no test that reaches the class",
  WORDS_OF_ANOTHER_ABSTRACTION: "E10 the searched words are not of the abstraction",
  MODULE_ROOT_NOT_ABOVE: "E11 the module root does not stand above the abstraction",
  DECLARATION_NOT_NAMED: "E12 the test names none of the declarations",
  OUTSIDE_DECLARATION_WITHOUT_THE_NAME: "E13 the declaration outside does not hold the name",
  PRODUCTION_FILE_IN_A_TEST_FOLDER: "E14 a folder of placed test files holds a production file",
  SIGN_WITH_NO_GROUND: "E15 a sign has no ground in the own lines",
  PATCH_SEARCH_NOT_SAID: "E16 a search must say that it looked at the patch only, and only then",
  COMMENT_AT_THE_WRONG_ABSTRACTION: "E17 a comment does not belong to its abstraction",
});

export const KnownException = Object.freeze({
  SEARCH_OF_A_ONE_LINE_METHOD: "the search of a method of 1 line may read a line of the change beside it",
});

const isOfOneLine = ({ scale, places: [{ fromLine, toLine = fromLine }] }) => scale === "method" && fromLine === toLine;

const listItems = items => (items ?? []).flatMap(item => [item, ...listItems(item.items)]);

const listByRole = (holder, role) => (holder?.items ?? []).filter(item => item.role === role);

const standsUnder = (filePath, folder) => filePath === folder || filePath.startsWith(`${folder}/`);

const holdsLine = (spans, line) => spans.some(([from, to]) => from <= line && line <= to);

const readLastName = name => String(name).split(/[#.]/).at(-1).split(" in ")[0].split(":").at(-1);

const COMMENT_SIGN_PATTERN = /^\s*(\/\*+|\/\/+|#+|\*\/|\*|--|<!--)/gm;

const CUT_MARK_PATTERN = /…|\.\.\./;

const SHORTEST_LINE_THAT_TELLS = 8;

const flatten = text => String(text).replace(COMMENT_SIGN_PATTERN, "").replace(/\*\/|-->/g, "").replace(/\s+/g, "");

// A text starts on its line, and a cut text holds its parts in their order. A head of a method joins the annotations above onto the line of its signature, so a text may also hold that whole line.
function standsAtTheLine(text, sourceLines, { fromLine, toLine = fromLine }) {
  const firstLine = flatten(sourceLines[fromLine - 1] ?? "");
  if (firstLine.length >= SHORTEST_LINE_THAT_TELLS && flatten(text).includes(firstLine)) return true;
  const below = flatten(sourceLines.slice(fromLine - 1, Math.max(toLine, fromLine + splitTextIntoLines(String(text)).length + 10)).join("\n"));
  let from = 0;
  return flatten(text).split(CUT_MARK_PATTERN).filter(Boolean).every((part, index) => {
    const at = below.indexOf(part, from);
    from = at + part.length;
    return at >= 0 && (index > 0 || at <= firstLine.length);
  });
}

const isTheSameText = (left, right) => {
  const [first, second] = [left, right].map(text => flatten(text).split(CUT_MARK_PATTERN)[0]);
  return first.includes(second) || second.includes(first);
};

class EnrichmentTruthCheck {
  constructor({ abstractions }, { enrichments }, { mode, readSourceLines = () => null }) {
    this.abstractions = abstractions;
    this.enrichments = enrichments;
    this.mode = mode;
    this.readSourceLines = readSourceLines;
    this.abstractionByIdMap = new Map(abstractions.map(abstraction => [abstraction.id, abstraction]));
    this.enrichmentByKeyMap = new Map(enrichments.filter(({ target }) => target).map(enrichment => [`${enrichment.name} ${enrichment.target.ids.join()}`, enrichment]));
    this.changedLinesByPathMap = readChangedLines(enrichments);
    this.textByPlaceMap = new Map();
    this.untruths = [];
    this.exceptions = [];
  }

  run() {
    for (const enrichment of this.enrichments) this.checkTheTexts(enrichment);
    for (const enrichment of this.enrichments.filter(({ target }) => target)) this.checkTheAboutOne(enrichment);
    this.checkThatNothingIsMissing();
    return { untruths: this.untruths, exceptions: this.exceptions };
  }

  tell(kind, enrichment, detail = "") {
    this.untruths.push({ kind, detail: `${enrichment.name ?? ""} ${(enrichment.target?.ids ?? []).join(" ")} ${detail}`.trim() });
  }

  // The copy of a file of a patch holds the changed lines only, and an empty line where the patch changes nothing.
  isLeftEmptyByThePatch(sourceLines, { fromLine }) {
    return this.mode === PATCH_MODE && (sourceLines[fromLine - 1] ?? "") === "";
  }

  checkTheTexts(enrichment) {
    for (const { role, text, place } of listItems(enrichment.items)) {
      if (text === undefined || place?.fromLine === undefined || ROLES_WITH_A_MADE_TEXT.has(role)) continue;
      const key = `${place.source}:${place.fromLine}`;
      const known = this.textByPlaceMap.get(key);
      if (known !== undefined && !isTheSameText(known, text)) this.tell(EnrichmentUntruth.PLACE_WITH_2_TEXTS, enrichment, key);
      this.textByPlaceMap.set(key, known ?? text);
      const sourceLines = this.mode === SHAPE_MODE ? null : this.readSourceLines(place.source);
      if (sourceLines && !this.isLeftEmptyByThePatch(sourceLines, place) && !standsAtTheLine(text, sourceLines, place)) this.tell(EnrichmentUntruth.TEXT_IS_NOT_IN_ITS_SOURCE, enrichment, `${key} ${text.slice(0, 60)}`);
    }
  }

  checkTheAboutOne(enrichment) {
    const found = enrichment.target.ids.map(id => this.abstractionByIdMap.get(id));
    if (found.some(abstraction => !abstraction)) return this.tell(EnrichmentUntruth.TARGET_IS_NO_ABSTRACTION, enrichment);
    this.checkTheNamedAbstractions(enrichment, found);
    this.checkTheOwnLines(enrichment, found);
    this.checkTheSigns(enrichment, found);
    return this.checkTheSearch(enrichment, found);
  }

  checkTheNamedAbstractions(enrichment, found) {
    const { name, items, target: { ids } } = enrichment;
    const named = items.filter(item => item.recordId);
    if (ENRICHMENTS_THAT_NAME_THEIR_TARGETS.has(name) && [...new Set(named.map(item => item.recordId))].sort().join() !== [...ids].sort().join()) this.tell(EnrichmentUntruth.ITEMS_NAME_OTHER_ABSTRACTIONS, enrichment);
    if (name === "coreOperation" && !ids.includes(named[0]?.recordId)) this.tell(EnrichmentUntruth.ITEMS_NAME_OTHER_ABSTRACTIONS, enrichment);
    for (const item of named) {
      const abstraction = this.abstractionByIdMap.get(item.recordId);
      if (abstraction && !meets(abstraction.places, item.place)) this.tell(EnrichmentUntruth.ITEM_STANDS_ELSEWHERE, enrichment, item.name);
    }
    if (name === "rebuiltValue" && readLastName(listByRole(enrichment, "valueType")[0].name) !== found[1]?.name) this.tell(EnrichmentUntruth.OWN_LINE_STANDS_ELSEWHERE, enrichment, "value type");
    if (name !== "chainGroup") return;
    const itemNames = new Set(items.map(item => item.name));
    for (const caller of named.flatMap(item => listByRole(item, "calledAt"))) {
      if (!itemNames.has(caller.name)) this.tell(EnrichmentUntruth.CALLER_IS_NO_ITEM, enrichment, caller.name);
    }
  }

  checkTheOwnLines(enrichment, found) {
    const { name, items } = enrichment;
    const places = found.flatMap(abstraction => abstraction.places);
    const linesOfTheFirstTarget = items.filter(item => item.role === "line" || (name === "memberGroups" && (item.role === "field" || item.role === "method")));
    if (ENRICHMENTS_OF_THE_LINES_OF_THE_FIRST_TARGET.has(name)) {
      for (const { place } of linesOfTheFirstTarget.filter(item => item.place)) {
        if (!meets(found[0].places, place)) this.tell(EnrichmentUntruth.OWN_LINE_STANDS_ELSEWHERE, enrichment, `${place.source}:${place.fromLine}`);
      }
    }
    const ownPlaces = this.listOwnPlaces(enrichment);
    if (ownPlaces.length && !ownPlaces.some(place => meets(places, place))) this.tell(EnrichmentUntruth.NO_OWN_LINE_IN_THE_ABSTRACTION, enrichment);
    this.checkTheChangedBranches(enrichment, places[0].source);
    this.checkTheLoops(enrichment, places);
    this.checkTheComments(enrichment, found);
  }

  listOwnPlaces({ name, items }) {
    if (name === "slice") return items.filter(item => item.role === "section" && item.name === "ownLines").flatMap(section => listByRole(section, "line")).flatMap(line => (line.place && line.text.trim() ? [line.place] : []));
    if (!ENRICHMENTS_OF_THE_OWN_LINES.has(name)) return [];
    return items.filter(item => item.place).map(item => (item.role === "comment" ? listByRole(item, "codeBelow")[0].place : item.place));
  }

  readLinesAbove({ places: [{ source, fromLine }] }) {
    const sourceLines = this.readSourceLines(source);
    return sourceLines && fromLine ? sourceLines.slice(Math.max(0, fromLine - 1 - LINES_OF_ANNOTATIONS_ABOVE), fromLine).join("\n") : "";
  }

  // A folder stands in the listing of the folders, so its path is the line of the listing.
  readPathOf({ places: [{ source, fromLine }] }) {
    const listed = fromLine === undefined ? null : LISTING_LINE_PATTERN.exec(this.readSourceLines(source)?.[fromLine - 1] ?? "");
    return listed?.[1] ?? source;
  }

  readOwnText(ids) {
    const slice = this.enrichmentByKeyMap.get(`slice ${ids.join()}`);
    return listByRole(slice, "section").filter(section => section.name === "ownLines").flatMap(section => listByRole(section, "line")).map(line => line.text);
  }

  checkTheChangedBranches(enrichment, filePath) {
    if (enrichment.name !== "changedBranches") return;
    const changed = this.changedLinesByPathMap.get(filePath);
    if (changed && !changed.isAdded && listByRole(enrichment, "changedLine").some(({ place }) => !holdsLine(changed.spans, place.fromLine))) this.tell(EnrichmentUntruth.CHANGED_BRANCH_ON_NO_CHANGED_LINE, enrichment);
    if (listByRole(enrichment, "changedBranchCount")[0].value > listByRole(enrichment, "branchCount")[0].value) this.tell(EnrichmentUntruth.MORE_CHANGED_BRANCHES_THAN_BRANCHES, enrichment);
  }

  checkTheLoops(enrichment, places) {
    if (enrichment.name !== "loopsThroughTheMethod") return;
    for (const loop of listByRole(enrichment, "loop")) {
      const goesDown = listByRole(loop, "direction")[0].value === "down";
      if (goesDown !== meets(places, loop.place)) this.tell(EnrichmentUntruth.LOOP_ON_THE_WRONG_SIDE, enrichment, "loop");
      const hops = listByRole(loop, "endMethod").flatMap(method => listByRole(method, "hop"));
      if (hops.length && !hops.some(hop => meets(places, hop.place))) this.tell(EnrichmentUntruth.LOOP_ON_THE_WRONG_SIDE, enrichment, "hop");
    }
  }

  checkTheComments(enrichment, found) {
    if (enrichment.name !== "commentsWithTheCodeBelow") return;
    const [{ scale, places: [{ source }] }] = found;
    for (const comment of listByRole(enrichment, "comment")) {
      const isInAJudgedMethod = () => this.abstractions.some(method => method.scale === "method" && method.reviewScope !== CONTEXT_ONLY
        && method.places[0].source === source && method.places[0].fromLine <= comment.place.fromLine && comment.place.toLine <= method.places[0].toLine);
      if (scale === "class" && isInAJudgedMethod()) this.tell(EnrichmentUntruth.COMMENT_AT_THE_WRONG_ABSTRACTION, enrichment, "inside a judged method");
      const codeBelow = listByRole(comment, "codeBelow")[0].text;
      if (scale === "variable" && !found.some(abstraction => codeBelow.includes(abstraction.name))) this.tell(EnrichmentUntruth.COMMENT_AT_THE_WRONG_ABSTRACTION, enrichment, "no name below");
    }
  }

  checkTheSigns(enrichment, found) {
    if (enrichment.name !== "signsInTheReviewedLines") return;
    const words = this.readOwnText(enrichment.target.ids);
    const driver = findDriver(found[0].places[0].source);
    // The signs of a test are read from the lines of its setup too.
    if (listByRole(enrichment, "hiddenDependency").length && words.length && found[0].applicationRole?.testRole === undefined && !readCallEffects(driver?.diffDriver).holdsAHiddenDependency(words)) this.tell(EnrichmentUntruth.SIGN_WITH_NO_GROUND, enrichment, "hiddenDependency");
    if (listByRole(enrichment, "interactionAssertion").length && found[0].applicationRole?.testRole === undefined) this.tell(EnrichmentUntruth.SIGN_WITH_NO_GROUND, enrichment, "interactionAssertion");
  }

  checkTheSearch(enrichment, found) {
    const { name, items, target: { ids } } = enrichment;
    const [abstraction] = found;
    const filePath = this.readPathOf(abstraction);
    const words = this.readOwnText(ids).join("\n");
    if (ENRICHMENTS_OF_A_SEARCH.has(name) && (this.mode === PATCH_MODE) !== items.some(item => item.role === "searchedOnlyThePatch" || listByRole(item, "searchedOnlyThePatch").length)) this.tell(EnrichmentUntruth.PATCH_SEARCH_NOT_SAID, enrichment);
    if (name === "reachingTests") {
      const tested = listByRole(enrichment, "testedType")[0].name;
      if (tested !== abstraction.name && tested !== abstraction.name.split(".").at(-1)) this.tell(EnrichmentUntruth.ANOTHER_TESTED_TYPE, enrichment, tested);
    }
    if (name === "testFriction") this.checkTheFriction(enrichment, abstraction);
    if (name === "possiblePlacesOfTheSameDecision") this.checkTheSameWords(enrichment, found, words && `${words}\n${this.readLinesAbove(abstraction)}`);
    if (name === "namedDeclarations" && words && listByRole(enrichment, "declaration").length && !listByRole(enrichment, "declaration").some(declaration => words.includes(declaration.name.split(".").at(-1)))) this.tell(EnrichmentUntruth.DECLARATION_NOT_NAMED, enrichment);
    if (name === "outsideDeclaration" && listByRole(enrichment, "line").length && !listByRole(enrichment, "line").some(line => line.text.includes(abstraction.name.split(".").at(-1)))) this.tell(EnrichmentUntruth.OUTSIDE_DECLARATION_WITHOUT_THE_NAME, enrichment);
    if (name === "moduleAroundTheFolder") this.checkTheModule(enrichment, abstraction, filePath);
  }

  checkTheFriction(enrichment, abstraction) {
    let holder = abstraction;
    while (holder && !this.enrichmentByKeyMap.has(`reachingTests ${holder.id}`)) holder = this.abstractionByIdMap.get(holder.enclosingAbstractionId);
    const tests = new Set(listByRole(this.enrichmentByKeyMap.get(`reachingTests ${holder?.id}`), "test").map(test => test.place.source));
    const filePath = abstraction.places[0].source;
    if (listByRole(enrichment, "friction").some(({ place }) => place.source !== filePath && !tests.has(place.source))) this.tell(EnrichmentUntruth.FRICTION_OUTSIDE_THE_TESTS, enrichment);
  }

  checkTheSameWords(enrichment, found, words) {
    const names = new Set([...found.map(abstraction => abstraction.name), found.map(abstraction => abstraction.name).join(", ")]);
    const isInTheOwnLines = name => {
      const searched = name.split(/[^\p{L}\p{N}_]+/u).filter(word => word.length > 3);
      return !searched.length || searched.some(word => words.includes(word));
    };
    for (const sameWords of listByRole(enrichment, "sameWords")) {
      const isOfAnother = sameWords.kind === "NAME_STEMS" ? !names.has(sameWords.name) : WORD_KINDS_OF_THE_OWN_LINES.has(sameWords.kind) && words && !isInTheOwnLines(sameWords.name);
      if (!isOfAnother) continue;
      if (isOfOneLine(found[0])) this.exceptions.push({ kind: KnownException.SEARCH_OF_A_ONE_LINE_METHOD, detail: `${found[0].id} ${sameWords.name}` });
      else this.tell(EnrichmentUntruth.WORDS_OF_ANOTHER_ABSTRACTION, enrichment, sameWords.name);
    }
    const root = listByRole(enrichment, "moduleRoot")[0]?.place.source;
    if (root && !standsUnder(this.readPathOf(found[0]), root)) this.tell(EnrichmentUntruth.MODULE_ROOT_NOT_ABOVE, enrichment, root);
  }

  checkTheModule(enrichment, abstraction, filePath) {
    const root = listByRole(enrichment, "moduleRoot")[0]?.place.source;
    if (abstraction.scale !== "module" || (root && !standsUnder(filePath, root))) this.tell(EnrichmentUntruth.MODULE_ROOT_NOT_ABOVE, enrichment, root ?? "");
    const isInTheFolder = changedPath => path.posix.dirname(changedPath) === filePath;
    if (listByRole(enrichment, "holdsOnlyPlacedTestFiles").length && ![...this.changedLinesByPathMap.keys()].filter(isInTheFolder).every(isTestPath)) this.tell(EnrichmentUntruth.PRODUCTION_FILE_IN_A_TEST_FOLDER, enrichment);
  }

  // A run of a text request reads no sources, so only a run of code must hold a slice for each item.
  checkThatNothingIsMissing() {
    if (!MODES_THAT_READ_SOURCES.has(this.mode)) return;
    const listIdsAbout = name => new Set(this.enrichments.filter(enrichment => enrichment.name === name).flatMap(enrichment => enrichment.target.ids));
    const [sliced, friction, reached] = ["slice", "testFriction", "reachingTests"].map(listIdsAbout);
    for (const { id, scale, reviewScope } of this.abstractions.filter(abstraction => abstraction.reviewScope !== CONTEXT_ONLY)) {
      const about = { name: "", target: { ids: [id] } };
      if (!sliced.has(id)) this.tell(EnrichmentUntruth.MISSING_ENRICHMENT, about, `slice ${scale} ${reviewScope ?? ""}`);
      if (scale === "class" && reached.has(id) !== friction.has(id)) this.tell(EnrichmentUntruth.MISSING_ENRICHMENT, about, "friction of a searched class");
    }
  }
}

const meets = (places, at) => places.some(place => place.source === at.source
  && (place.fromLine === undefined || at.fromLine === undefined || (at.fromLine <= (place.toLine ?? place.fromLine) && (at.toLine ?? at.fromLine) >= place.fromLine)));

function readChangedLines(enrichments) {
  const files = listByRole(enrichments.find(enrichment => enrichment.name === "changedLinesOfTheFiles"), "file");
  return new Map(files.map(file => [file.place.source, {
    isAdded: listByRole(file, "added").length > 0,
    spans: listByRole(file, "changed").map(({ place }) => [place.fromLine, place.toLine ?? place.fromLine]),
  }]));
}

export const findUntruthsOfTheEnrichments = (abstractionsFile, enrichmentsFile, evidence) => new EnrichmentTruthCheck(abstractionsFile, enrichmentsFile, evidence).run();

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

function createReaderOfTheSources(sourceFolders) {
  return source => {
    const filePath = sourceFolders.map(folder => path.join(folder, source)).find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
    return filePath ? splitTextIntoLines(fs.readFileSync(filePath, "utf8")) : null;
  };
}

function findUntruthsOfTheRunFolder(runFolder, sourceFolder) {
  const [abstractionsFile, enrichmentsFile, { mode }] = ["abstractions.json", "enrichments.json", "run-facts.json"].map(name => readJson(path.join(runFolder, name)));
  return findUntruthsOfTheEnrichments(abstractionsFile, enrichmentsFile, { mode, readSourceLines: createReaderOfTheSources([sourceFolder, SOURCE_FOLDER_OF_THE_RUN].map(folder => path.resolve(runFolder, folder))) });
}

function runTruthCheck(given) {
  const at = given.indexOf(SOURCES_OPTION);
  const sourceFolder = at < 0 ? SOURCE_FOLDER_OF_THE_RUN : given[at + 1];
  const runFolders = at < 0 ? given : given.toSpliced(at, 2);
  if (!runFolders.length || !sourceFolder) {
    console.error(USAGE);
    process.exit(2);
  }
  let count = 0;
  for (const runFolder of runFolders) {
    const { untruths, exceptions } = findUntruthsOfTheRunFolder(runFolder, sourceFolder);
    for (const { kind, detail } of exceptions) console.log(`${runFolder}: known exception: ${kind}: ${detail}`);
    for (const { kind, detail } of untruths) console.log(`${runFolder}: ${kind}: ${detail}`);
    count += untruths.length;
  }
  console.log(`truth check of the enrichments: ${runFolders.length} run folder(s), ${count} untruth(s)`);
  process.exit(count ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runTruthCheck(process.argv.slice(2));
