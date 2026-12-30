import { cutBeforeThePunctuation, normalizeWords } from "../list-under-review/WordsOfAName.mjs";

const DIRECT_PART = "here";

const NO_PLACE = "none";

const NO_THING = "";

const CODE_WORD_AT_THE_END = /\s+(class|method|function|file|folder|field|entry)$/i;

const ELSEWHERE_BEFORE_A_PLACE = /^elsewhere\s*[:,-]\s*/i;

const DIRECTLY_AROUND_A_PLACE = /^directly (?:in|under)\s+|\s+directly$/gi;

const LEAD_OF_A_PLACE = /^((another thing|something smaller|a smaller thing|a function|a method|step|says):\s*|(a |the )?(job )?(class|function|method|file|folder)\s+)?((it is|likely|probably|only|a|an|the)\s+)*((details?|parts?|pieces?) of|belongs to|helps|inside|for)\s+/i;

const ONLY_A_NUMBER = /^\d+$/;

const NAMES_THE_WHOLE_ITSELF = /\bitself$/;

function groupByThing(details) {
  const detailsByWordsMap = Map.groupBy(details, ({ thing }) => normalizeWords(thing));
  return [...detailsByWordsMap.values()].map(sameDetails => ({ thing: sameDetails[0].thing, members: sameDetails.map(({ number }) => number) }));
}

function keepGroupsWithNoNameOfTheirOwn(groups, list) {
  return groups
    .filter(({ thing }) => !list.isTheName(thing))
    .filter(({ members }) => members.length > 0)
    .filter(group => !list.isNamedByItsColumn(group));
}

const removeTheEntryOfEachThing = (groups, list) => groups.map(({ thing, members }) => ({ thing, members: list.removeTheEntryOfTheThing(members, thing) }));

export function readGroupsOfWhichAreTogether({ anyGroup, groups }, list) {
  if (anyGroup !== "some") return [];
  return keepGroupsWithNoNameOfTheirOwn(groups, list);
}

export function readGroupsOfASmallerThing({ first, groups }, list) {
  if (first !== "some about a smaller thing") return [];
  return keepGroupsWithNoNameOfTheirOwn(removeTheEntryOfEachThing(groups, list), list);
}

export function readGroupsOfTheDetails({ entries }, list) {
  const details = entries.filter(({ answer }) => answer === "detail").map(({ number, of }) => ({ number, thing: of.trim() }));
  return keepGroupsWithNoNameOfTheirOwn(removeTheEntryOfEachThing(groupByThing(details), list), list);
}

function readThingOfThePlace({ number, place }, list) {
  const statedPlace = cutBeforeThePunctuation(place.trim().replace(ELSEWHERE_BEFORE_A_PLACE, "").replace(LEAD_OF_A_PLACE, "")).replace(DIRECTLY_AROUND_A_PLACE, "");
  if (NAMES_THE_WHOLE_ITSELF.test(statedPlace)) return NO_THING;

  const entryName = ONLY_A_NUMBER.test(statedPlace) ? list.getEntryName(Number(statedPlace)) : undefined;
  const thing = entryName ?? statedPlace.replace(CODE_WORD_AT_THE_END, "");
  const isADirectPart = normalizeWords(thing) === DIRECT_PART || list.isAWordForTheWhole(thing) || list.isTheEntryItself(thing, number);
  return isADirectPart ? NO_THING : thing;
}

export function readGroupsOfThePlaces({ entries }, list) {
  const details = entries.map(entry => ({ number: entry.number, thing: readThingOfThePlace(entry, list) })).filter(({ thing }) => thing !== NO_THING);
  const hasADirectPart = details.length < entries.length;
  return keepGroupsWithNoNameOfTheirOwn(removeTheEntryOfEachThing(groupByThing(details), list), list).filter(({ members }) => hasADirectPart || members.length > 1);
}

export function readGroupsOfTheSchema({ places }, list) {
  const groups = groupByThing(places.map(({ number, place }) => ({ number, thing: place.trim() })));
  const groupsOfAPlace = groups.filter(({ thing }) => ![NO_PLACE, NO_THING].includes(normalizeWords(thing)));
  return keepGroupsWithNoNameOfTheirOwn(removeTheEntryOfEachThing(groupsOfAPlace, list), list).filter(({ members }) => members.length > 1 && !list.isTheWholeList(members));
}

export function readGroupsOfTheNamesThatListSteps({ numbers }, list) {
  return keepGroupsWithNoNameOfTheirOwn(numbers.map(number => ({ thing: NO_THING, members: [number] })), list);
}
