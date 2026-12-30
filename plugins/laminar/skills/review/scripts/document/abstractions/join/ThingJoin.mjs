import { SCALES } from "../../../abstractions/Abstraction.mjs";
import { createPlaceKey } from "../../../abstractions/SourcePlace.mjs";
import { normalizeStatedText } from "../../../abstractions/StatedTextMatch.mjs";
import { HeadingLookup } from "../HeadingLookup.mjs";
import { DeclaredForm } from "../reading/Reading.mjs";
import { isAnEndpointName } from "../../extract/EndpointName.mjs";
import { createJoinKey, createJoinKeyWithoutTheSectionNumber } from "./NameKey.mjs";
import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";

export const ReadingOrigin = Object.freeze({
  BLOCK: "block",
  TABLE: "table",
  LIST: "list",
  SENTENCE: "sentence",
});

export const EnclosingStatement = Object.freeze({
  FORMAL_BLOCK: "formal block",
  TEXT: "table, list or sentence",
});

export const HEADING_REASON = "heading";

const SKILL_REASON = "skill or agent file";

const SOURCE_WORDS_OF_A_FIELD = Object.freeze(["field", "column", "attribute", "property"]);

const WORD_BY_DECLARED_FORM_MAP = Object.freeze({
  [DeclaredForm.TYPE_OF_A_SCHEMA]: "type",
  [DeclaredForm.TABLE_OF_A_DATABASE]: "table",
  [DeclaredForm.TYPE_OF_A_DATABASE]: "database type",
  [DeclaredForm.TYPE_OF_A_CONTRACT]: "contract type",
});

const NOT_A_WORD_PATTERN = /[^\p{L}\p{N}]+/gu;

const createEntryKey = (readingIndex, key) => `${readingIndex}/${key}`;

export function joinPlaces(places) {
  const placesByLinesMap = new Map(places.map(place => [createPlaceKey(place), place]));
  return [...placesByLinesMap.values()].sort((first, second) => first.fromLine - second.fromLine || first.toLine - second.toLine);
}

export function joinStatedTexts(statedTexts) {
  const statedTextsByTextMap = new Map();
  for (const statedText of statedTexts) {
    const text = `${statedText.columnName ?? ""}|${normalizeStatedText(statedText.text)}`;
    if (!statedTextsByTextMap.has(text)) statedTextsByTextMap.set(text, statedText);
  }
  return [...statedTextsByTextMap.values()];
}

const createWordsText = text => ` ${createNameKeyOfAThing(text).replace(NOT_A_WORD_PATTERN, " ").trim()} `;

const listStatementsOfTheEntry = ({ visiblePart, internals, limits, furtherStatements, changeText }) =>
  [visiblePart, internals, ...limits, ...furtherStatements, changeText].filter(statedText => statedText !== undefined);

const isOnlyASentence = entry => entry.origin === ReadingOrigin.SENTENCE;

const saysSomething = entry => !isOnlyASentence(entry) || entry.isRule || listStatementsOfTheEntry(entry).length > 0;

const isStatedBelowAHeading = entry => entry.origin !== ReadingOrigin.BLOCK && saysSomething(entry);

function findFirstLineStatedBelowAHeading(entries) {
  const statedEntry = entries.find(entry => entry.isARowOrItem) ?? entries.find(isStatedBelowAHeading);
  if (statedEntry !== undefined) return statedEntry.name.place.fromLine;
  const enclosedRuleLines = entries.flatMap(entry => entry.placesOfTheEnclosedRules).map(place => place.fromLine);
  return enclosedRuleLines.sort((first, second) => first - second)[0];
}

class DocumentPlaces {
  constructor(headings) {
    this.headingLookup = new HeadingLookup(headings);
    this.source = headings[0].namePlace.source;
  }

  createStatedText(statedText) {
    if (statedText === undefined) return undefined;
    const { text, fromLine, toLine = fromLine, columnName, textWithTheHeaders, isTheTypeOfAField, isABodyOfCode, saysWhenTheStateEnds } = statedText;
    return { text, ...(columnName === undefined ? {} : { columnName }), ...(textWithTheHeaders === undefined ? {} : { textWithTheHeaders }), ...(isTheTypeOfAField ? { isTheTypeOfAField } : {}), ...(isABodyOfCode ? { isABodyOfCode } : {}), ...(saysWhenTheStateEnds ? { saysWhenTheStateEnds } : {}), place: this.headingLookup.createPlaceWithItsHeading({ source: this.source, fromLine, toLine }) };
  }
}

function createEntry(abstraction, { origin = ReadingOrigin.BLOCK }, readingIndex, documentPlaces) {
  const createStatedText = statedText => documentPlaces.createStatedText(statedText);
  const name = createStatedText(abstraction.name);
  return {
    entryKey: createEntryKey(readingIndex, abstraction.key),
    enclosingEntryKey: abstraction.enclosingKey === undefined ? undefined : createEntryKey(readingIndex, abstraction.enclosingKey),
    readingIndex,
    origin,
    nameKey: createJoinKey(name.text),
    headingId: documentPlaces.headingLookup.findSectionIdAboveTheLine(name.place.fromLine),
    placesOfTheEnclosedRules: [],
    isRule: abstraction.decision !== undefined,
    name,
    sourceWord: createStatedText(abstraction.sourceWord),
    visiblePart: createStatedText(abstraction.visiblePart),
    internals: createStatedText(abstraction.internals),
    limits: (abstraction.limits ?? []).map(createStatedText),
    furtherStatements: (abstraction.furtherStatements ?? []).map(createStatedText),
    decision: createStatedText(abstraction.decision),
    decisionLabel: abstraction.decisionLabel,
    change: abstraction.change,
    changeText: createStatedText(abstraction.changeText),
    furtherChangeTexts: (abstraction.furtherChangeTexts ?? []).map(createStatedText),
    isAFieldOfStoredData: abstraction.isAFieldOfStoredData === true,
    isARowOrItem: abstraction.isARowOrItem === true,
    lineOfTheItemWithNoName: abstraction.lineOfTheItemWithNoName,
    isATypeOfCode: abstraction.isATypeOfCode === true,
    scale: abstraction.scale,
    declaredForm: abstraction.declaredForm,
    joinsOnlyInItsOwner: abstraction.joinsOnlyInItsOwner === true,
    isAPartOfTheForm: abstraction.isAPartOfTheForm === true,
    isNamedByAStandard: abstraction.isNamedByAStandard === true,
    isABodyField: abstraction.isABodyField === true,
    mentioningSentences: abstraction.mentioningSentences ?? [],
    reason: abstraction.reason,
  };
}

const listAbstractionsAndMentions = ({ abstractions, mentions = [] }) => [...abstractions, ...mentions.map((name, index) => ({ key: `mention-${index + 1}`, name }))];

const listDeclaredForms = entries => [...new Set(entries.map(entry => entry.declaredForm))].filter(declaredForm => declaredForm !== undefined);

const isJoinedOnlyInItsOwner = entry => entry.joinsOnlyInItsOwner && entry.enclosing !== undefined;

const createKeyInsideTheOwner = ({ enclosing, nameKey, isAPartOfTheForm }) => `${enclosing.thingKey} > ${isAPartOfTheForm ? "part " : ""}${nameKey}`;

function setKeyInsideTheOwner(entry) {
  if (!isJoinedOnlyInItsOwner(entry)) return;
  setKeyInsideTheOwner(entry.enclosing);
  entry.thingKey = createKeyInsideTheOwner(entry);
}

function setThingKeys(allEntries) {
  setThingKeysOfTheNames(allEntries.filter(entry => !isJoinedOnlyInItsOwner(entry)));
  for (const entry of allEntries) setKeyInsideTheOwner(entry);
}

function setThingKeysOfTheNames(entries) {
  for (const [nameKey, entriesOfTheName] of Map.groupBy(entries, entry => entry.nameKey)) {
    const isDeclaredInTwoForms = listDeclaredForms(entriesOfTheName).length > 1;
    for (const entry of entriesOfTheName) entry.thingKey = isDeclaredInTwoForms && entry.declaredForm !== undefined ? `${entry.declaredForm} ${nameKey}` : nameKey;
  }
}

function listEntries(readings, documentPlaces) {
  const entries = readings.flatMap((reading, readingIndex) =>
    listAbstractionsAndMentions(reading).map(abstraction => createEntry(abstraction, reading, readingIndex, documentPlaces)),
  );
  const entriesByEntryKeyMap = new Map(entries.map(entry => [entry.entryKey, entry]));
  for (const entry of entries) entry.enclosing = entriesByEntryKeyMap.get(entry.enclosingEntryKey);
  setThingKeys(entries);
  for (const rule of entries.filter(entry => entry.isRule)) rule.enclosing?.placesOfTheEnclosedRules.push(rule.decision.place);
  return entries.sort((first, second) => first.name.place.fromLine - second.name.place.fromLine);
}

function listSentencesByEntryKeyMap(readings, entries) {
  const sentencesByEntryKeyMap = new Map(entries.map(entry => [entry.entryKey, listStatementsOfTheEntry(entry).map(statedText => statedText.text)]));
  for (const entry of entries) {
    if (entry.isRule) sentencesByEntryKeyMap.get(entry.enclosing?.entryKey)?.push(entry.decision.text);
  }
  readings.forEach((reading, readingIndex) => {
    for (const { fromKey, toKey, text } of reading.relations) {
      if (text === undefined) continue;
      for (const key of [fromKey, toKey]) sentencesByEntryKeyMap.get(createEntryKey(readingIndex, key))?.push(text.text);
    }
  });
  return sentencesByEntryKeyMap;
}

const listEntryKeysInRelations = readings =>
  new Set(readings.flatMap(({ relations }, readingIndex) => relations.flatMap(({ fromKey, toKey }) => [createEntryKey(readingIndex, fromKey), createEntryKey(readingIndex, toKey)])));

const isStatedByAFormalBlock = entry => entry.origin === ReadingOrigin.BLOCK;

function listEnclosingKeysOutsideTheFormalBlocks(statedEntries) {
  const formalKeys = new Set(statedEntries.filter(isStatedByAFormalBlock).map(entry => entry.enclosing.thingKey));
  if (formalKeys.size !== 1) return new Set();
  return new Set(statedEntries.map(entry => entry.enclosing.thingKey).filter(key => !formalKeys.has(key)));
}

function listEnclosingKeysThatOnlyASentenceStates(entries, statedEntries) {
  if (!entries.some(entry => entry.isARowOrItem)) return new Set();
  const keysOfTheStructures = new Set(statedEntries.filter(entry => !isOnlyASentence(entry)).map(entry => entry.enclosing.thingKey));
  return new Set(statedEntries.map(entry => entry.enclosing.thingKey).filter(key => !keysOfTheStructures.has(key)));
}

const isAFieldOfItsTable = ({ sourceWord }) => sourceWord !== undefined && SOURCE_WORDS_OF_A_FIELD.includes(sourceWord.text.trim().toLowerCase());

function listRowsAndItemsKeptApart(entries, headings, entryKeysInRelations) {
  const rowsAndItems = entries.filter(entry => entry.isARowOrItem && entry.enclosing === undefined);
  const standUnder1Heading = new Set(rowsAndItems.map(entry => entry.headingId)).size <= 1;
  if (standUnder1Heading || isAnEndpointName(entries[0].name.text) || findOnlyHeadingWithTheKey(headings, entries[0].nameKey) !== undefined) return [];

  const isNamedInARelation = entries.some(entry => entryKeysInRelations.has(entry.entryKey));
  return rowsAndItems.every(isAFieldOfItsTable) || !isNamedInARelation ? rowsAndItems : [];
}

const standsInTheLineOfARowOrItem = (entry, entryList) => entryList.some(other => other.isARowOrItem && other.name.place.fromLine === entry.name.place.fromLine);

function findEntryListOfTheSentence(entry, entryListByPlaceNameMap, sentences) {
  const entryLists = [...entryListByPlaceNameMap];
  const listOfItsLine = entryLists.find(([, entryList]) => standsInTheLineOfARowOrItem(entry, entryList));
  if (listOfItsLine !== undefined) return listOfItsLine[1];

  const wordsOfTheSentences = sentences.map(createWordsText);
  const namedLists = entryLists.filter(([{ name }]) => wordsOfTheSentences.some(words => words.includes(createWordsText(name))));
  return namedLists.length === 1 ? namedLists[0][1] : undefined;
}

const isAFieldOfASchema = ({ enclosing }) => enclosing?.declaredForm !== undefined;

const isAnItemUnderAnotherHeading = (entry, fields) => entry.isARowOrItem && fields.every(field => field.headingId !== entry.headingId);

function doTheSentencesNameATypeOfTheFields(sentences, fields) {
  const wordsOfTheTypes = fields.map(field => createWordsText(field.enclosing.name.text));
  return sentences.length > 0 && sentences.every(sentence => wordsOfTheTypes.some(words => createWordsText(sentence).includes(words)));
}

function listSentenceEntriesOfNoField(entries, fields, sentencesByEntryKeyMap) {
  const sentenceEntries = entries.filter(entry => isOnlyASentence(entry) && !standsInTheLineOfARowOrItem(entry, entries));
  const sentences = sentenceEntries.flatMap(entry => [...sentencesByEntryKeyMap.get(entry.entryKey), ...entry.mentioningSentences]);
  return doTheSentencesNameATypeOfTheFields(sentences, fields) ? [] : sentenceEntries;
}

function listEntriesKeptApartFromTheFields(entries, sentencesByEntryKeyMap) {
  const fields = entries.filter(isAFieldOfASchema);
  if (fields.length === 0) return [];
  const sentenceEntries = listSentenceEntriesOfNoField(entries, fields, sentencesByEntryKeyMap);
  return entries.filter(entry => sentenceEntries.includes(entry) || isAnItemUnderAnotherHeading(entry, fields));
}

function groupByThePlaceThatStatesThem(entries, rowsAndItemsKeptApart, absorbedKeys) {
  const declaredForms = listDeclaredForms(entries);
  const placeByKeyMap = new Map();
  const getPlace = (key, name) => {
    if (!placeByKeyMap.has(key)) placeByKeyMap.set(key, { name });
    return placeByKeyMap.get(key);
  };
  const findPlace = entry => {
    if (declaredForms.length > 1 && entry.declaredForm !== undefined) return getPlace(`as ${entry.declaredForm}`, WORD_BY_DECLARED_FORM_MAP[entry.declaredForm]);
    const isKeptApart = rowsAndItemsKeptApart.includes(entry);
    if (!isKeptApart && (entry.enclosing === undefined || absorbedKeys.has(entry.enclosing.thingKey))) return undefined;
    return isKeptApart ? getPlace(`under ${entry.headingId}`, entry.name.place.heading) : getPlace(`in ${entry.enclosing.thingKey}`, entry.enclosing.nameKey);
  };
  const entryListByPlaceNameMap = Map.groupBy(entries, findPlace);
  const entriesWithNoPlace = entryListByPlaceNameMap.get(undefined) ?? [];
  entryListByPlaceNameMap.delete(undefined);
  return { entryListByPlaceNameMap, entriesWithNoPlace };
}

function splitIntoThingsOfOneName(entries, headings, { sentencesByEntryKeyMap, entryKeysInRelations }) {
  const statedEntries = entries.filter(entry => entry.enclosing !== undefined);
  const absorbedKeys = new Set([...listEnclosingKeysOutsideTheFormalBlocks(statedEntries), ...listEnclosingKeysThatOnlyASentenceStates(entries, statedEntries)]);
  const rowsAndItemsKeptApart = listRowsAndItemsKeptApart(entries, headings, entryKeysInRelations);
  const { entryListByPlaceNameMap, entriesWithNoPlace } = groupByThePlaceThatStatesThem(entries, rowsAndItemsKeptApart, absorbedKeys);
  if (entryListByPlaceNameMap.size <= 1) return { entryLists: [entries], absorbedKeys, unclearEntries: [], rowsAndItemsKeptApart: [] };

  const unstatedEntries = [];
  const unclearEntries = [];
  for (const entry of entriesWithNoPlace) {
    const entryList = isOnlyASentence(entry) ? findEntryListOfTheSentence(entry, entryListByPlaceNameMap, sentencesByEntryKeyMap.get(entry.entryKey)) : unstatedEntries;
    (entryList ?? unclearEntries).push(entry);
  }
  const entryLists = [...entryListByPlaceNameMap.values(), unstatedEntries].filter(entryList => entryList.length > 0);
  return { entryLists: entryLists.map(entryList => entries.filter(entry => entryList.includes(entry))), absorbedKeys, unclearEntries, rowsAndItemsKeptApart };
}

const createPlaceKeyOfTheRule = rule => (rule.enclosing === undefined ? `under ${rule.headingId}` : `in ${rule.enclosing.thingKey}`);

function splitIntoRules(entries) {
  return [...Map.groupBy(entries, entry => `${createPlaceKeyOfTheRule(entry)}|${entry.decisionLabel ?? ""}|${entry.decision.columnName ?? ""}`).values()];
}

const listTextsOfTheField = (entries, field) => entries.map(entry => entry[field]).filter(statedText => statedText !== undefined);

function listStatementsOfTheDecision(statedTexts) {
  const statedTextByPlaceMap = new Map();
  for (const statedText of statedTexts.filter(candidate => candidate !== undefined)) {
    const placeKey = createPlaceKey(statedText.place);
    if (!statedTextByPlaceMap.has(placeKey)) statedTextByPlaceMap.set(placeKey, statedText);
  }
  return [...statedTextByPlaceMap.values()];
}

function mergeStatements(entries) {
  const [visiblePart, ...otherVisibleParts] = joinStatedTexts(listTextsOfTheField(entries, "visiblePart"));
  const [internals, ...otherInternals] = joinStatedTexts(listTextsOfTheField(entries, "internals"));
  const changedEntry = entries.find(entry => entry.change !== undefined) ?? entries.find(entry => entry.changeText !== undefined);
  const decidingEntry = entries.find(entry => entry.decision !== undefined);
  return {
    sourceWord: entries.find(entry => entry.sourceWord !== undefined)?.sourceWord,
    visiblePart,
    internals,
    limits: joinStatedTexts(entries.flatMap(entry => entry.limits)),
    furtherStatements: joinStatedTexts([...otherVisibleParts, ...otherInternals, ...entries.flatMap(entry => entry.furtherStatements)]),
    decision: decidingEntry?.decision,
    decisionStatements: listStatementsOfTheDecision([decidingEntry?.decision, ...listTextsOfTheField(entries, "decision")]),
    decisionLabel: decidingEntry?.decisionLabel,
    change: changedEntry?.change,
    changeText: changedEntry?.changeText,
    furtherChangeTexts: joinStatedTexts([...listTextsOfTheField(entries, "changeText"), ...entries.flatMap(entry => entry.furtherChangeTexts)]).filter(statedText => statedText.text !== changedEntry?.changeText?.text),
  };
}

const listPlacesOfTheEntry = entry => {
  const statedTexts = [entry.name, entry.sourceWord, entry.decision, ...listStatementsOfTheEntry(entry)].filter(statedText => statedText !== undefined);
  return [...statedTexts.map(statedText => statedText.place), ...entry.placesOfTheEnclosedRules];
};

const isNamedInATableOrList = ({ origin }) => origin === ReadingOrigin.TABLE || origin === ReadingOrigin.LIST;

function findLineOfTheItemWithNoName(entries) {
  const rowsAndItems = entries.filter(entry => entry.isARowOrItem);
  return rowsAndItems.every(entry => entry.lineOfTheItemWithNoName !== undefined) ? rowsAndItems[0]?.lineOfTheItemWithNoName : undefined;
}

const findWidestScale = entries => SCALES.findLast(scale => entries.some(entry => entry.scale === scale));

const listFieldsOfTheEntries = entries => ({
  entryKeys: entries.map(entry => entry.entryKey),
  structureReadings: [...new Set(entries.filter(entry => !isOnlyASentence(entry)).map(entry => entry.readingIndex))],
  placesInItsTablesAndLists: joinPlaces(entries.filter(isNamedInATableOrList).map(entry => entry.name.place)),
  isListItem: entries.some(entry => entry.origin === ReadingOrigin.LIST),
  isAFieldOfStoredData: entries.some(entry => entry.isAFieldOfStoredData),
  isARowOrItem: entries.some(entry => entry.isARowOrItem),
  lineOfTheItemWithNoName: findLineOfTheItemWithNoName(entries),
  isATypeOfCode: entries.some(entry => entry.isATypeOfCode),
  scale: findWidestScale(entries),
  joinsOnlyInItsOwner: entries.some(isJoinedOnlyInItsOwner),
  isAPartOfTheForm: entries.some(entry => entry.isAPartOfTheForm),
  isNamedByAStandard: entries.some(entry => entry.isNamedByAStandard),
  isABodyField: entries.some(entry => entry.isABodyField),
  declaredForms: listDeclaredForms(entries),
  isARowAnItemOrInABlock: entries.some(entry => entry.isARowOrItem || isStatedByAFormalBlock(entry)),
});

function createThing({ entries, absorbedKeys, isKeptApartByItsHeading = false, isKeptApartByItsForm = false, isKeptApartFromAField = false }, number) {
  const [firstEntry] = entries;
  return {
    ref: `thing-${number}`,
    isHeading: false,
    isRule: firstEntry.isRule,
    name: firstEntry.name.text,
    namePlace: firstEntry.name.place,
    ...mergeStatements(entries),
    ...listFieldsOfTheEntries(entries),
    places: joinPlaces(entries.flatMap(listPlacesOfTheEntry)),
    reason: (entries.find(entry => !isOnlyASentence(entry)) ?? firstEntry).reason,
    saysSomething: entries.some(saysSomething),
    headingLine: findFirstLineStatedBelowAHeading(entries),
    isKeptApartByItsHeading,
    isKeptApartByItsForm,
    isKeptApartFromAField,
    entries,
    absorbedKeys,
  };
}

function listNamesAlsoSaidToEncloseTheHeading(entries, enclosingHeadingName) {
  const enclosingHeadingKey = createJoinKey(enclosingHeadingName);
  return [...new Set(entries.filter(entry => entry.enclosing !== undefined && entry.enclosing.nameKey !== enclosingHeadingKey).map(entry => entry.enclosing.name.text))];
}

function findTitleThatSaysSomethingElse({ name, namePlace, title }) {
  if (title === undefined || createNameKeyOfAThing(title.name) === createNameKeyOfAThing(name)) return undefined;

  const place = { source: namePlace.source, heading: title.name, fromLine: title.line, toLine: title.line };
  return { text: title.name, place };
}

function createHeadingThing(heading, entries, enclosingHeadingName = "") {
  const statements = mergeStatements(entries);
  const hasItsOwnInternals = heading.internals !== undefined && statements.internals !== undefined;
  const hasItsOwnVisiblePart = heading.visiblePart !== undefined && statements.visiblePart !== undefined;
  const titleStatements = [findTitleThatSaysSomethingElse(heading)].filter(statedText => statedText !== undefined);
  return {
    ref: heading.id,
    isHeading: true,
    isRule: false,
    isNamedInTheFrontMatter: heading.isNamedInTheFrontMatter === true,
    name: heading.name,
    namePlace: heading.namePlace,
    ...statements,
    visiblePart: heading.visiblePart ?? statements.visiblePart,
    internals: heading.internals ?? statements.internals,
    furtherStatements: joinStatedTexts([...titleStatements, ...(hasItsOwnVisiblePart ? [statements.visiblePart] : []), ...(hasItsOwnInternals ? [statements.internals] : []), ...statements.furtherStatements]),
    decision: heading.decision ?? statements.decision,
    decisionStatements: listStatementsOfTheDecision([heading.decision, ...statements.decisionStatements]),
    ...listFieldsOfTheEntries(entries),
    places: joinPlaces([...heading.places, ...titleStatements.map(({ place }) => place), ...entries.flatMap(listPlacesOfTheEntry)]),
    reason: heading.isNamedInTheFrontMatter ? SKILL_REASON : HEADING_REASON,
    saysSomething: true,
    enclosingRef: heading.enclosingAbstractionId,
    alsoSaidToStandIn: listNamesAlsoSaidToEncloseTheHeading(entries, enclosingHeadingName),
    entries,
  };
}

function findOnlyHeadingWithTheKey(headings, nameKey) {
  const namedHeadings = headings.filter(heading => heading.name !== "");
  const headingsWithTheWholeName = namedHeadings.filter(heading => createJoinKey(heading.name) === nameKey);
  const headingsWithTheKey = headingsWithTheWholeName.length > 0 ? headingsWithTheWholeName : namedHeadings.filter(heading => createJoinKeyWithoutTheSectionNumber(heading.name) === nameKey);
  return headingsWithTheKey.length === 1 ? headingsWithTheKey[0] : undefined;
}

function findGroupInsideTheOwner(entry, groupsByNameKeyMap, sentencesByEntryKeyMap) {
  const groupsOfTheName = groupsByNameKeyMap.get(entry.nameKey) ?? [];
  if (entry.enclosing !== undefined) return groupsOfTheName.find(([{ enclosing }]) => enclosing.thingKey === entry.enclosing.thingKey);
  if (entry.isRule || !isOnlyASentence(entry)) return undefined;

  const sentences = [...sentencesByEntryKeyMap.get(entry.entryKey), ...entry.mentioningSentences];
  const namedGroups = groupsOfTheName.filter(group => doTheSentencesNameATypeOfTheFields(sentences, group));
  return namedGroups.length === 1 ? namedGroups[0] : undefined;
}

function separateGroupsInsideTheirOwners(entries, sentencesByEntryKeyMap) {
  const statedGroups = [...Map.groupBy(entries.filter(isJoinedOnlyInItsOwner), entry => entry.thingKey).values()];
  const statedGroupsByNameKeyMap = Map.groupBy(statedGroups, ([{ nameKey }]) => nameKey);
  const joinedEntriesByGroupMap = Map.groupBy(entries.filter(entry => !isJoinedOnlyInItsOwner(entry)), entry => findGroupInsideTheOwner(entry, statedGroupsByNameKeyMap, sentencesByEntryKeyMap));
  return {
    groupsInsideTheirOwners: statedGroups.map(group => sortByTheirNameLines([...group, ...(joinedEntriesByGroupMap.get(group) ?? [])])),
    otherEntries: joinedEntriesByGroupMap.get(undefined) ?? [],
  };
}

const sortByTheirNameLines = entries => entries.sort((first, second) => first.name.place.fromLine - second.name.place.fromLine);

function groupEntries(entries, headings, statedLinks) {
  const entriesByHeadingMap = new Map();
  const { groupsInsideTheirOwners, otherEntries } = separateGroupsInsideTheirOwners(entries, statedLinks.sentencesByEntryKeyMap);
  const groups = groupsInsideTheirOwners.map(entryList => ({ entries: entryList, absorbedKeys: new Set() }));
  const unclearGroups = [];
  const addThingsOfOneName = (entriesOfTheName, isKeptApartFromAField) => {
    const [{ nameKey }] = entriesOfTheName;
    const { entryLists, absorbedKeys, unclearEntries, rowsAndItemsKeptApart } = splitIntoThingsOfOneName(entriesOfTheName, headings, statedLinks);
    const heading = entryLists.length === 1 ? findOnlyHeadingWithTheKey(headings, nameKey) : undefined;
    if (heading !== undefined) {
      entriesByHeadingMap.set(heading, sortByTheirNameLines([...(entriesByHeadingMap.get(heading) ?? []), ...entryLists[0]]));
      return;
    }
    const isKeptApartByItsForm = listDeclaredForms(entriesOfTheName).length > 1;
    const things = entryLists.map(entryList => ({ entries: entryList, absorbedKeys, isKeptApartByItsForm, isKeptApartFromAField, isKeptApartByItsHeading: entryList.some(entry => rowsAndItemsKeptApart.includes(entry)) }));
    groups.push(...things);
    unclearGroups.push(...unclearEntries.map(entry => ({ entry, candidateGroups: things })));
  };
  for (const entriesOfTheName of Map.groupBy(otherEntries, entry => `${entry.isRule}|${entry.nameKey}`).values()) {
    if (entriesOfTheName[0].isRule) {
      groups.push(...splitIntoRules(entriesOfTheName).map(entryList => ({ entries: entryList, absorbedKeys: new Set() })));
      continue;
    }
    const entriesKeptApart = listEntriesKeptApartFromTheFields(entriesOfTheName, statedLinks.sentencesByEntryKeyMap);
    addThingsOfOneName(entriesOfTheName.filter(entry => !entriesKeptApart.includes(entry)), false);
    if (entriesKeptApart.length > 0) addThingsOfOneName(entriesKeptApart, true);
  }
  const groupsInDocumentOrder = groups.sort((first, second) => first.entries[0].name.place.fromLine - second.entries[0].name.place.fromLine);
  return { entriesByHeadingMap, groups: groupsInDocumentOrder, unclearGroups };
}

function findStatedEnclosing({ entries, absorbedKeys }, refsByEntryKeyMap) {
  const statedEntries = entries.filter(entry => entry.enclosing !== undefined && !absorbedKeys.has(entry.enclosing.thingKey) && refsByEntryKeyMap.has(entry.enclosing.entryKey));
  const formalEntry = statedEntries.find(entry => entry.origin === ReadingOrigin.BLOCK);
  const statedEntry = formalEntry ?? statedEntries[0];
  if (statedEntry === undefined) return {};
  return {
    statedEnclosingRef: refsByEntryKeyMap.get(statedEntry.enclosing.entryKey),
    statedBy: formalEntry === undefined ? EnclosingStatement.TEXT : EnclosingStatement.FORMAL_BLOCK,
  };
}

const listNamesSaidToEncloseIt = ({ entries, absorbedKeys }) =>
  [...new Set(entries.filter(entry => entry.enclosing !== undefined && absorbedKeys.has(entry.enclosing.thingKey)).map(entry => entry.enclosing.name.text))];

function createThingWithItsStatedEnclosing({ entries, absorbedKeys, ...thing }, refsByEntryKeyMap) {
  if (thing.isHeading) return thing;
  return {
    ...thing,
    ...findStatedEnclosing({ entries, absorbedKeys }, refsByEntryKeyMap),
    alsoSaidToStandIn: listNamesSaidToEncloseIt({ entries, absorbedKeys }),
  };
}

const createUnclearMention = ({ entry, candidateGroups }, thingsByGroupMap) => ({
  name: entry.name,
  candidateRefs: candidateGroups.map(group => thingsByGroupMap.get(group).ref),
  statements: listStatementsOfTheEntry(entry),
});

export function joinThings(readings, headings) {
  const documentPlaces = new DocumentPlaces(headings);
  const entries = listEntries(readings, documentPlaces);
  const { entriesByHeadingMap, groups, unclearGroups } = groupEntries(entries, headings, {
    sentencesByEntryKeyMap: listSentencesByEntryKeyMap(readings, entries),
    entryKeysInRelations: listEntryKeysInRelations(readings),
  });
  const headingNameByIdMap = new Map(headings.map(heading => [heading.id, heading.name]));
  const headingThings = headings.map(heading => createHeadingThing(heading, entriesByHeadingMap.get(heading) ?? [], headingNameByIdMap.get(heading.enclosingAbstractionId)));
  const thingsByGroupMap = new Map(groups.map((group, index) => [group, createThing(group, index + 1)]));
  const things = [...headingThings, ...thingsByGroupMap.values()];
  const refsByEntryKeyMap = new Map(things.flatMap(thing => thing.entryKeys.map(entryKey => [entryKey, thing.ref])));
  return {
    things: things.map(thing => createThingWithItsStatedEnclosing(thing, refsByEntryKeyMap)),
    unclearMentions: unclearGroups.map(unclearGroup => createUnclearMention(unclearGroup, thingsByGroupMap)),
    checkingTexts: readings.flatMap(reading => reading.checkingTexts ?? []).map(checkingText => documentPlaces.createStatedText(checkingText)),
  };
}

export function separateNamedOnlyThings(things, relations) {
  const connectedRefs = new Set([
    ...relations.flatMap(relation => [relation.fromRef, relation.toRef]),
    ...things.map(thing => thing.statedEnclosingRef),
  ]);
  const isNamedOnly = thing => !thing.saysSomething && thing.statedEnclosingRef === undefined && !connectedRefs.has(thing.ref);
  return {
    things: things.filter(thing => !isNamedOnly(thing)),
    namedOnly: things.filter(isNamedOnly).map(thing => ({ name: thing.name, namePlace: thing.namePlace })),
  };
}
