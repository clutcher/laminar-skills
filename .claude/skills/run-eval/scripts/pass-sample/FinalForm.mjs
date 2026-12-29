import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { ReviewScope } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { CHANGE_MODES, chooseRepositoryToRead, findDeployableRoots, findDriver, splitTextIntoLines } from "../../../../../plugins/laminar/skills/review/scripts/code/index.mjs";
import { writeJsonFile } from "../../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { writeRunFacts } from "../../../../../plugins/laminar/skills/review/scripts/run-files/RunFactsFile.mjs";
import { buildShownName, givesItsNameToWhatStandsInside } from "../../../../../plugins/laminar/skills/review/scripts/review/abstractions/ReviewedAbstractions.mjs";
import { numberTheJudgeCalls } from "../../../../../plugins/laminar/skills/review/scripts/review/judges/JudgeCalls.mjs";
import { ContextAbstractions } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/ContextAbstractions.mjs";
import { FOLDER_LISTING_FILE } from "../../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";
import { DeclaredAbstractions } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/DeclaredAbstractions.mjs";

const SOURCE_FOLDER = "source";

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const omitTheMissing = facts => Object.fromEntries(Object.entries(facts).filter(([, value]) => value !== undefined && value !== null));

const omitTheEmpty = facts => Object.fromEntries(Object.entries(facts).filter(([, value]) => value !== undefined && value !== null && Object.keys(value).length > 0));

const listTree = tree => tree.flatMap(item => [item, ...listTree(item.innerAbstractions ?? [])]);

const listItems = old => [...listTree(old.abstractions), ...listTree(old.methodsWithNoBody ?? [])];

const listFieldIds = ({ id, fields }) => fields.map((_, index) => `${id}.${index + 1}`);

export const listIdsOfTheItem = item => (item.fields ? listFieldIds(item) : [item.id]);

const createWordPattern = name => new RegExp(`(?<![\\w$])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w$])`);

// The present review keeps the fields of a group as 1 abstraction, and the final form gives each field its own.
class FieldsOfTheGroups {
  constructor(items, readLines) {
    this.groupByIdMap = new Map(items.filter(({ fields }) => fields).map(item => [item.id, item]));
    this.readLines = readLines;
  }

  splitAll(abstractions) {
    const shownNameByIdMap = new Map(abstractions.map(({ id, name, shownName }) => [id, shownName ?? name]));
    const abstractionByIdMap = new Map(abstractions.map(abstraction => [abstraction.id, abstraction]));
    return abstractions.flatMap(abstraction => {
      const group = this.groupByIdMap.get(abstraction.id);
      if (group === undefined) return [abstraction];
      const enclosing = abstractionByIdMap.get(abstraction.enclosingAbstractionId);
      const nameOfTheEnclosing = enclosing !== undefined && givesItsNameToWhatStandsInside(enclosing) ? shownNameByIdMap.get(enclosing.id) : null;
      return group.fields.map((field, index) => this.createField(abstraction, field, listFieldIds(group)[index], nameOfTheEnclosing));
    });
  }

  createField({ shownName, body, ...abstraction }, field, id, nameOfTheEnclosing) {
    const { source } = abstraction.places[0];
    const created = { ...abstraction, id, name: field.name, namePlace: { source, fromLine: this.findNameLine(source, field) }, places: [{ source, fromLine: field.lines.from, toLine: field.lines.to }] };
    return buildShownName(created, nameOfTheEnclosing) === field.displayName ? created : { ...created, shownName: field.displayName };
  }

  findNameLine(source, { name, lines }) {
    const own = this.readLines(source).slice(lines.from - 1, lines.to);
    const pattern = createWordPattern(name);
    const at = own.findIndex(line => pattern.test(line));
    return lines.from + Math.max(at, own.findIndex(line => line.includes(name)), 0);
  }
}

const cutTheSourceFolder = source => source.replace(new RegExp(`^${SOURCE_FOLDER}/`), "");

function cutTheSourceFolders(value) {
  if (Array.isArray(value)) return value.map(cutTheSourceFolders);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, held]) => [key, key === "source" && typeof held === "string" ? cutTheSourceFolder(held) : cutTheSourceFolders(held)]));
}

const STATED_TEXT_KEYS = ["sourceWord", "visiblePart", "internals", "furtherStatements", "mention"];

// The texts, the steps, the members and the relations that the present engine works out from a code run. Its ids are no ids of the final form, so each abstraction that the run lists nowhere takes an id of its source and its name.
class StatedTexts {
  constructor(abstractions, stated) {
    this.abstractions = abstractions;
    this.stated = cutTheSourceFolders(stated.abstractionsFile);
    this.idByStatedIdMap = new Map();
    this.takenIds = new Set();
    const isAsked = ({ reviewScope }) => reviewScope !== ReviewScope.CONTEXT_ONLY;
    const inOrder = [...this.stated.abstractions.filter(isAsked), ...this.stated.abstractions.filter(statedOne => !isAsked(statedOne))];
    for (const statedOne of inOrder) this.idByStatedIdMap.set(statedOne.id, this.findIdOf(statedOne) ?? this.createId(statedOne));
  }

  findIdOf({ scale, name, places: [place] }) {
    if (scale === undefined) return undefined;
    const found = this.abstractions.find(abstraction => !this.takenIds.has(abstraction.id) && abstraction.scale === scale && this.isTheSame(abstraction, name, place));
    if (found !== undefined) this.takenIds.add(found.id);
    return found?.id;
  }

  // A folder and a file that stands for itself are found by their line in the listing. A declaration is found by its lines, because only a stated text names what stands around it.
  isTheSame({ name: ownName, namePlace, places: [own] }, name, { source, heading, fromLine }) {
    if (source === FOLDER_LISTING_FILE) return namePlace.source === source && namePlace.heading === heading;
    if (ownName !== name || own.source !== source || namePlace.source === FOLDER_LISTING_FILE) return false;
    return own.fromLine === undefined || (own.fromLine - 1 <= fromLine && fromLine <= (own.toLine ?? own.fromLine));
  }

  createId({ name, places: [{ source }] }) {
    const firstId = `context:${source}:${name || "unnamed"}`;
    let id = firstId;
    for (let number = 2; this.takenIds.has(id) || this.abstractions.some(abstraction => abstraction.id === id); number += 1) id = `${firstId}~${number}`;
    this.takenIds.add(id);
    return id;
  }

  readId = statedId => (statedId === undefined ? undefined : this.idByStatedIdMap.get(statedId) ?? statedId);

  joinTo(content) {
    const statedByIdMap = new Map(this.stated.abstractions.map(statedOne => [this.readId(statedOne.id), statedOne]));
    const joined = this.abstractions.map(abstraction => (statedByIdMap.has(abstraction.id) ? this.addTheTexts(abstraction, statedByIdMap.get(abstraction.id)) : abstraction));
    const ownIds = new Set(this.abstractions.map(({ id }) => id));
    const added = [...statedByIdMap].filter(([id]) => !ownIds.has(id)).map(([id, { enclosingAbstractionId, ...statedOne }]) => omitTheMissing({ ...statedOne, id, reviewScope: ReviewScope.CONTEXT_ONLY, enclosingAbstractionId: this.readId(enclosingAbstractionId) }));
    const decisions = this.stated.decisions.map(decision => omitTheMissing({ ...decision, titleAbstractionId: this.readId(decision.titleAbstractionId), enclosingAbstractionId: this.readId(decision.enclosingAbstractionId) }));
    const relations = this.stated.relations.map(relation => ({ ...relation, fromId: this.readId(relation.fromId), toId: this.readId(relation.toId) }));
    return { ...content, abstractions: [...joined, ...added], decisions, relations };
  }

  addTheTexts(abstraction, statedOne) {
    const texts = Object.fromEntries(STATED_TEXT_KEYS.filter(key => statedOne[key] !== undefined).map(key => [key, statedOne[key]]));
    const body = { ...statedOne.body, ...abstraction.body };
    return { ...abstraction, ...texts, ...(Object.keys(body).length === 0 ? {} : { body }) };
  }
}

const LISTED_SCALE_BY_WORD_MAP = new Map([["METHOD", "method"], ["CLASS", "class"], ["VARIABLE", "variable"]]);

// Gives the id of the final form for each id of the trial: the fields of a group in place of the group, and the rule of ContextAbstractions for a thing that the run lists nowhere.
class FinalIds {
  constructor(abstractions) {
    this.abstractions = abstractions;
    this.contextAbstractions = new ContextAbstractions({ abstractionsOfTheRun: new DeclaredAbstractions(abstractions) });
    this.idByTrialIdMap = new Map();
  }

  addContexts(contexts) {
    for (const { id, scale, name, displayName, path: source, lines } of contexts) {
      this.idByTrialIdMap.set(id, this.giveIdOf({ scale: LISTED_SCALE_BY_WORD_MAP.get(scale), source, name, fullName: displayName, fromLine: lines.from, toLine: lines.to }));
    }
  }

  giveIdOf(declaration) {
    const enclosingName = declaration.fullName.split("#")[0];
    const enclosing = declaration.fullName.includes("#") ? this.abstractions.find(({ scale, name, shownName, places: [{ source }] }) => scale === "class" && source === declaration.source && (shownName ?? name) === enclosingName) : undefined;
    return this.contextAbstractions.giveIdOf({ ...declaration, enclosingAbstractionId: enclosing?.id });
  }

  read = trialId => this.idByTrialIdMap.get(trialId) ?? trialId;

  listContexts = () => this.contextAbstractions.list().map(({ abstraction, shownName }) => (shownName === abstraction.name ? abstraction : { ...abstraction, shownName }));

  replaceIn(value) {
    if (Array.isArray(value)) return value.map(each => this.replaceIn(each));
    if (value === null || typeof value !== "object") return typeof value === "string" ? this.read(value) : value;
    return Object.fromEntries(Object.entries(value).map(([key, held]) => [key, ["ids", "recordId", "target", "items"].includes(key) || (typeof held === "object") ? this.replaceIn(held) : held]));
  }
}

// A class that stands for its file and a key of a key tree have lines that no script read.
function createReaderOfTheOwnLines(items) {
  const enclosingByIdMap = new Map(items.flatMap(item => (item.innerAbstractions ?? []).map(inner => [inner.id, item])));
  return item => {
    const driver = findDriver(item.path);
    if (driver?.holdsKeyTrees) return false;
    return item.scale !== "CLASS" || (item.kind !== "FILE" && (Boolean(driver?.fileHoldsTypesOnly) || enclosingByIdMap.get(item.id)?.scale === "CLASS"));
  };
}

const convertToPlainData = value => JSON.parse(JSON.stringify(value));

// Nothing found and nobody looked are told apart by the form checks. The comparison with today reads only what was found.
function leaveOutTheEmpty(value) {
  if (Array.isArray(value)) return value.map(leaveOutTheEmpty);
  if (value === null || typeof value !== "object") return value;
  const held = Object.entries(value).map(([key, inner]) => [key, leaveOutTheEmpty(inner)]);
  return Object.fromEntries(held.filter(([, inner]) => inner && (typeof inner !== "object" || Object.keys(inner).length > 0)));
}

const addTheMemberCount = (enrichment, memberCount) => (enrichment.name !== "reachingTests" || memberCount === undefined ? enrichment : { ...enrichment, items: [enrichment.items[0], { role: "memberCount", value: memberCount }, ...enrichment.items.slice(1)] });

const createChangedLinesOfTheFiles = changedLines => ({
  name: "changedLinesOfTheFiles",
  items: Object.entries(changedLines).map(([source, { lines, removedAfter, added }]) => ({
    role: "file",
    place: { source },
    items: [
      ...lines.map(([fromLine, toLine]) => ({ role: "changed", place: { source, fromLine, toLine } })),
      ...removedAfter.map(fromLine => ({ role: "removedAfter", place: { source, fromLine } })),
      ...(added ? [{ role: "added" }] : []),
    ],
  })),
});

const withoutEmptyItems = value => (Array.isArray(value) ? value.map(withoutEmptyItems) : value !== null && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key, held]) => !(key === "items" && held.length === 0)).map(([key, held]) => [key, withoutEmptyItems(held)])) : value);

export class FinalForm {
  constructor({ todayFolder, runFolder, forms, present }) {
    this.todayFolder = todayFolder;
    this.runFolder = runFolder;
    this.forms = forms;
    this.present = present;
    this.old = readJson(path.join(todayFolder, "review-abstractions.json"));
    this.prepared = readJson(path.join(todayFolder, "prepare.json"));
    this.items = listItems(this.old);
    this.faults = [];
  }

  // The folder holds the stored files of the run already, with the file of the present review in its converted form.
  async write() {
    const converted = readJson(path.join(this.runFolder, "review-abstractions.json"));
    const isOnCode = [CHANGE_MODES.REPOSITORY, CHANGE_MODES.PATCH].includes(this.old.mode);
    const own = new FieldsOfTheGroups(this.items, source => this.readLines(source)).splitAll(this.withoutTheLinesOfTheRemoved(converted.abstractions));
    const base = { version: converted.version, sourceRoot: SOURCE_FOLDER, sources: converted.sources.map(source => this.addTheLineCount(source)), abstractions: own, decisions: [], relations: [] };
    const joined = isOnCode ? await this.joinTheStatedTexts(base, own) : base;

    const lists = this.forms.convertTheLists({ ...this.old, abstractionsOfTheChange: [] });
    const finalIds = new FinalIds(joined.abstractions);
    finalIds.addContexts(lists.records.contexts);
    const enrichments = this.createEnrichments(lists, finalIds, converted);
    const runFacts = this.createRunFacts(converted, lists, finalIds, isOnCode);
    const relations = [...joined.relations, ...this.createRelationsOfTheUses(lists, finalIds)];
    const hasNoChange = this.forms.hasNoChange(this.items, this.old.mode);
    const content = {
      version: joined.version,
      sourceRoot: joined.sourceRoot,
      sources: this.addTheSourcesThatAPlaceNames(joined.sources, [joined, finalIds.listContexts()]),
      abstractions: this.forms.putInTreeOrder([...joined.abstractions, ...finalIds.listContexts()]),
      decisions: joined.decisions,
      ...(hasNoChange ? {} : { changes: this.createChanges() }),
      relations,
    };
    this.writeTheFiles(content, enrichments, runFacts);
    return this.faults;
  }

  // The present review gives a removed class the lines 1 to 1, which hold no line of it.
  withoutTheLinesOfTheRemoved(abstractions) {
    const removedIds = new Set(this.items.filter(({ changeKind, lines }) => changeKind === "REMOVED" && lines?.from === 1 && lines.to === 1).map(({ id }) => id));
    return abstractions.map(abstraction => (removedIds.has(abstraction.id) ? { ...abstraction, namePlace: { source: abstraction.namePlace.source }, places: [{ source: abstraction.places[0].source }] } : abstraction));
  }

  // The count of a planned file of a shape is not known, so its source holds none.
  addTheLineCount(source) {
    const lineCount = this.readLines(source.path).length;
    return source.lineCount !== undefined || lineCount === 0 ? source : { ...source, lineCount };
  }

  readLines(source) {
    const file = path.join(this.runFolder, SOURCE_FOLDER, source);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? splitTextIntoLines(fs.readFileSync(file, "utf8")) : [];
  }

  async joinTheStatedTexts(base, own) {
    try {
      const stated = await this.present.readStatedTextsOfTheCode(this.runFolder);
      return new StatedTexts(own, stated).joinTo(base);
    } catch (error) {
      this.faults.push(`no stated texts of the code: ${error.message}`);
      return base;
    }
  }

  addTheSourcesThatAPlaceNames(sources, content) {
    const named = new Set([...JSON.stringify(content).matchAll(/"source":"([^"]+)"/g)].map(([, source]) => source));
    const listed = new Set(sources.map(source => source.path));
    const added = [...named].filter(source => !listed.has(source) && this.readLines(source).length > 0);
    return [...sources, ...added.map(source => ({ path: source, lineCount: this.readLines(source).length }))];
  }

  createChanges() {
    const run = { mode: this.old.mode, changedPaths: Object.keys(this.old.changedLines ?? {}) };
    return this.items.flatMap(item => this.forms.createChanges(item, run));
  }

  createEnrichments(lists, finalIds, converted) {
    const run = { mode: this.old.mode, changedPaths: Object.keys(this.old.changedLines ?? {}), isRead: createReaderOfTheOwnLines(this.items) };
    const memberCountByIdMap = new Map((converted.judgeInputs ?? []).map(({ judgedId, id = judgedId, memberCount }) => [id, memberCount]));
    const ofTheItems = this.items.flatMap(item => {
      const made = this.forms.createEnrichments(item, run);
      this.compareWithToday(item, made);
      return Object.values(convertToPlainData(made)).map(enrichment => addTheMemberCount(enrichment, memberCountByIdMap.get(item.id)));
    });
    const ofTheSchema = (this.old.codeForms ?? []).map(({ declaredBySchema: { displayName, file, line } }, index) => ({
      name: "declaredByTheSchema",
      target: { ids: [lists.content.relations.filter(({ kind }) => kind === "is the code form of")[index].fromId] },
      items: [{ role: "typeOfTheSchema", name: displayName, place: { source: file, fromLine: line } }],
    }));
    const ofTheLists = finalIds.replaceIn([...lists.content.enrichments, ...ofTheSchema]);
    return withoutEmptyItems([createChangedLinesOfTheFiles(this.old.changedLines ?? {}), ...ofTheItems, ...ofTheLists]).map(enrichment => ({ items: [], ...enrichment }));
  }

  // The proof of the sample: what a script reads of an item today can be made from the enrichments alone. The 2 other facts of an item are marks of its abstraction, and the scope of a search with no find is read for no test.
  compareWithToday(item, made) {
    const noInputs = Object.fromEntries(Object.keys(item).map(key => [key, null]));
    const readForComparison = inputs => leaveOutTheEmpty(convertToPlainData(this.forms.readWhatScriptsRead(inputs)));
    const back = readForComparison({ ...noInputs, ...this.forms.readOldInputs(made, item) });
    const { hiddenDependency, interactionAssertion } = item.facts ?? {};
    const isATestWithNoFind = item.isTest && !item.sameDecisionAt?.length;
    const wanted = readForComparison({ ...item, changedFacts: { hiddenDependency, interactionAssertion }, ...(isATestWithNoFind ? { searchScope: null } : {}) });
    for (const word of new Set([...Object.keys(back), ...Object.keys(wanted)])) {
      if (!isDeepStrictEqual(back[word], wanted[word])) this.faults.push(`${item.id} ${word} is not read back as it stands today: ${JSON.stringify(back[word])?.slice(0, 100)} for ${JSON.stringify(wanted[word])?.slice(0, 100)}`);
    }
  }

  createRelationsOfTheUses(lists, finalIds) {
    const itemByIdMap = new Map(this.items.map(item => [item.id, item]));
    return lists.content.relations.filter(({ kind }) => kind === "uses").map(({ fromId, toId }) => {
      const method = itemByIdMap.get(fromId) ?? lists.records.byId.get(fromId);
      return { kind: "depends", fromId: finalIds.read(fromId), toId: finalIds.read(toId), statement: this.findLineOfTheUse(method, itemByIdMap.get(toId).name) };
    });
  }

  findLineOfTheUse({ path: source, lines }, usedName) {
    const own = this.readLines(source).slice(lines.from - 1, lines.to);
    const at = Math.max(own.findIndex(line => createWordPattern(usedName).test(line)), 0);
    return { text: (own[at] ?? usedName).trim(), place: { source, fromLine: lines.from + at } };
  }

  createRunFacts(converted, lists, finalIds, isOnCode) {
    const { old, prepared } = this;
    const targetsByList = Object.fromEntries(this.forms.listNames.map(list => [list, lists.content.enrichments.filter(({ name }) => name === this.forms.declarationByListMap[list].name).map(({ target }) => target.ids)]));
    const reviewed = this.forms.addWhatTheTargetsNeed({ ...old, targetsByList }, prepared.filter);
    const fieldIdsByGroupIdMap = new Map(this.items.filter(({ fields }) => fields).map(item => [item.id, listFieldIds(item)]));
    const { judgeCalls } = this.forms.convertPrepared(prepared, reviewed);
    this.addTheEndMethods(finalIds);
    const calls = judgeCalls.map(({ target, ...call }) => ({ ...call, target: { ids: [...new Set(target.ids.flatMap(id => fieldIdsByGroupIdMap.get(id) ?? [finalIds.read(id)]))] } }));
    const listedUnderByIdMap = new Map((converted.judgeInputs ?? []).filter(inputs => "listedUnderAbstractionId" in inputs).map(({ judgedId, id = judgedId, listedUnderAbstractionId }) => [id, listedUnderAbstractionId]));
    const judgedOrder = this.items.flatMap(item => listIdsOfTheItem(item).map(id => ({ id, ...(listedUnderByIdMap.has(item.id) ? { listedUnderAbstractionId: listedUnderByIdMap.get(item.id) } : {}) })));
    const numbered = numberTheJudgeCalls(calls.map(({ id, ...call }) => call), judgedOrder);
    if (!isDeepStrictEqual(numbered.map(({ id, ...call }) => [id, call.judgeType, call.target.ids]), calls.map(({ id, judgeType, target }) => [id, judgeType, target.ids]))) this.faults.push("numberTheJudgeCalls gives other numbers than the stored run");

    return {
      mode: old.mode,
      modeReason: old.modeReason,
      target: old.target ?? "",
      counts: old.counts,
      excluded: old.excluded ?? [],
      notParsed: old.notParsed ?? [],
      ...omitTheEmpty({ leftOutFiles: old.leftOutFiles, changedLinesOfTheKindBase: old.changedLinesOfTheKindBase, wholeFiles: old.wholeFiles }),
      dependencies: old.dependencies,
      publicChangeKinds: old.publicChangeKinds,
      ...(isOnCode ? { codeGraphHash: this.hashTheCodeGraph(), applicationRoots: findDeployableRoots(chooseRepositoryToRead(old.mode, old.target) || "") } : omitTheMissing({ documents: old.documents, constantsWithNoValue: old.constantsWithNoValue, constantsNotRead: old.constantsNotRead })),
      filter: { paths: [], scales: [], judges: [], ...prepared.filter },
      judgedOrder,
      ...omitTheEmpty({ fieldGroups: [...fieldIdsByGroupIdMap.values()].map(ids => ({ ids })) }),
      judgeCalls: numbered,
      ...omitTheEmpty({ notAnswered: prepared.notAnswered, leftOutByThePaths: prepared.leftOutByThePaths, testBodiesLeftOut: prepared.testBodiesLeftOut }),
      ioRuleKey: prepared.ioRuleKey ?? "",
      ...(prepared.ioCachedRules ? { ioCachedRules: prepared.ioCachedRules } : {}),
    };
  }

  // The end method of a loop is asked about, also where the run lists it nowhere.
  addTheEndMethods(finalIds) {
    for (const { end } of this.prepared.codeUnderReview.filter(({ end: endMethod }) => endMethod)) {
      const isListed = this.items.some(({ scale, path: source, lines }) => scale === "METHOD" && source === end.path && lines?.from === end.from);
      if (!isListed) finalIds.addContexts([{ id: `context:${end.path}:${end.method}`, scale: "METHOD", name: end.method.split("#").at(-1), displayName: end.method, path: end.path, lines: { from: end.from, to: end.to } }]);
    }
  }

  hashTheCodeGraph() {
    return crypto.createHash("sha256").update(fs.readFileSync(path.join(this.todayFolder, "code-graph.json"))).digest("hex");
  }

  writeTheFiles(content, enrichments, runFacts) {
    writeJsonFile(path.join(this.runFolder, "abstractions.json"), content);
    writeJsonFile(path.join(this.runFolder, "enrichments.json"), { enrichments });
    writeRunFacts(this.runFolder, runFacts);
    writeJsonFile(path.join(this.runFolder, "prepare.json"), { mode: runFacts.mode, target: runFacts.target });
  }
}
