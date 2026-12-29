import { formatNames } from "../../../../scripts/collections/NameList.mjs";

export const WayOfChange = Object.freeze({
  ASKS_THE_OWNER: "asks the owner",
  ITSELF: "itself",
  NOT_SAID: "not said",
});

export const HowLong = Object.freeze({
  STAYS: "stays",
  ENDS: "ends",
  ONCE: "once",
  OPTION: "option",
  NOT_SAID: "not said",
});

export const WhatItDoes = Object.freeze({
  CHANGES: "changes",
  ONLY_ADDS: "only adds",
});

const WORD = /[\p{L}\p{N}]+/gu;

export function findDataWithoutOneOwner(answers, fields) {
  const owners = listDistinctOwners(fields.owners);
  if (owners.length > 1) return askWhichOwnerIsRight(owners, fields);
  const findChange = owners.length === 1 ? findChangeBesideTheOwner : findChangeWithNoOwner;
  return askWhereAFindingRestsOnAnOpenHeading(answers, fields, findChange);
}

function askWhereAFindingRestsOnAnOpenHeading(answers, fields, findChange) {
  const decision = findChange(answers, fields);
  const openWriters = listWritersOfAnOpenHeading(answers, fields);
  if (decision?.why === undefined || openWriters.length === 0) return decision;

  const decisionWithoutThem = findChange(leaveOutTheWriters(answers, openWriters), fields);
  if (decisionWithoutThem?.why !== undefined) return decisionWithoutThem;

  const names = formatWriterNames(openWriters, fields.writers);
  return { consider: `The text shows ${names} only under a heading such as today or an option. Does the change of ${fields.name} there go on when the plan is done, and which 1 abstraction then owns it?`, cites: decision.cites };
}

const getTimes = ({ howLongEachWriterWrites, howLongEachWriterWritesTheOwnedData }) => (howLongEachWriterWrites ?? howLongEachWriterWritesTheOwnedData)?.times ?? [];

function listWritersOfAnOpenHeading(answers, { writersUnderTheirHeadings }) {
  const standsInItsHeading = ({ number, words }) => isQuotedFrom(findWriter(number, writersUnderTheirHeadings).headingPaths, words);
  return getTimes(answers).filter(time => time.lasts === HowLong.NOT_SAID && standsInItsHeading(time)).map(({ number }) => number);
}

function leaveOutTheWriters(answers, writerNumbers) {
  const leaveOut = howLong => howLong && { times: howLong.times.filter(({ number }) => !writerNumbers.includes(number)) };
  return { ...answers, howLongEachWriterWrites: leaveOut(answers.howLongEachWriterWrites), howLongEachWriterWritesTheOwnedData: leaveOut(answers.howLongEachWriterWritesTheOwnedData) };
}

function findChangeBesideTheOwner(answers, fields) {
  const { whoChangesTheOwnedData, howLongEachWriterWritesTheOwnedData, whoChangesWhatTheOwnerWrote } = answers;
  if (whoChangesTheOwnedData === undefined || howLongEachWriterWritesTheOwnedData === undefined) return undefined;

  const lastingChanges = listLastingChangesOfTheOwnedData(answers);
  if (!isChangedBesideTheOwner(answers, fields)) return findChangeOutsideTheOwner(lastingChanges, fields);
  if (whoChangesWhatTheOwnerWrote === undefined) return undefined;

  const addingWriters = listWritersThatOnlyAdd(whoChangesWhatTheOwnerWrote, fields);
  return findChangeOutsideTheOwner(lastingChanges.filter(({ number }) => !addingWriters.includes(number)), fields);
}

export const isChangedBesideTheOwner = (answers, fields) => findChangeOutsideTheOwner(listLastingChangesOfTheOwnedData(answers), fields)?.why !== undefined;

function listLastingChangesOfTheOwnedData({ whoChangesTheOwnedData, howLongEachWriterWritesTheOwnedData }) {
  const lastingWriters = listLastingWriters(howLongEachWriterWritesTheOwnedData);
  return whoChangesTheOwnedData.changes.filter(({ number }) => lastingWriters.includes(number));
}

export function hasSeveralOwners({ whoWritesTheSameData, whoChangesItWithoutTheOwner, howLongEachWriterWrites }, fields) {
  return findSeveralOwners(listDataOfLastingWriters(whoWritesTheSameData, howLongEachWriterWrites), whoChangesItWithoutTheOwner.changes, fields)?.why !== undefined;
}

function findChangeWithNoOwner(answers, fields) {
  const { whoWritesTheSameData, whoChangesItWithoutTheOwner, howLongEachWriterWrites, whoChangesWhatAnotherWrote } = answers;
  if (whoWritesTheSameData === undefined || whoChangesItWithoutTheOwner === undefined || howLongEachWriterWrites === undefined) return undefined;

  const { changes } = whoChangesItWithoutTheOwner;
  const dataOfLastingWriters = listDataOfLastingWriters(whoWritesTheSameData, howLongEachWriterWrites);
  if (!hasSeveralOwners(answers, fields)) return findSeveralOwners(dataOfLastingWriters, changes, fields);
  if (whoChangesWhatAnotherWrote === undefined) return undefined;

  const addingWriters = listWritersThatOnlyAdd(whoChangesWhatAnotherWrote, fields);
  const dataThatAWriterChanges = dataOfLastingWriters.filter(({ writers }) => listWritersThatAskNobody(writers, changes).some(number => !addingWriters.includes(number)));
  return findSeveralOwners(dataThatAWriterChanges, changes, fields);
}

function listDataOfLastingWriters({ shared }, howLong) {
  const lastingWriters = listLastingWriters(howLong);
  return listDataOfSeveralWriters(shared.map(({ data, writers }) => ({ data, writers: writers.filter(number => lastingWriters.includes(number)) })));
}

function listLastingWriters({ times }) {
  return times.filter(({ words, lasts }) => [HowLong.STAYS, HowLong.NOT_SAID].includes(lasts) || words.trim() === "").map(({ number }) => number);
}

function listWritersThatOnlyAdd({ writes }, fields) {
  return writes.filter(({ number, words, does }) => does === WhatItDoes.ONLY_ADDS && isQuotedFrom(listTextsOnTheWriter(number, fields), words)).map(({ number }) => number);
}

function listWritersThatAskNobody(writerNumbers, changes) {
  return changes.filter(({ number, change }) => change !== WayOfChange.ASKS_THE_OWNER && writerNumbers.includes(number)).map(({ number }) => number);
}

function listTextsOnTheWriter(writerNumber, { statements, writers }) {
  const { statedAs, asks = "" } = findWriter(writerNumber, writers);
  return [statedAs, asks, ...statements.map(({ text }) => text)];
}

function listChangesThatTheTextProves(changes, fields) {
  return changes.map(answer => {
    const isProved = answer.change !== WayOfChange.ITSELF || isQuotedFrom(listTextsOnTheWriter(answer.number, fields), answer.words);
    return isProved ? answer : { ...answer, change: WayOfChange.NOT_SAID };
  });
}

export function isQuotedFrom(texts, words) {
  const quote = joinWords(words);
  return quote !== "" && texts.some(text => ` ${joinWords(text)} `.includes(` ${quote} `));
}

const joinWords = text => text.toLowerCase().match(WORD)?.join(" ") ?? "";

function findSeveralOwners(dataOfSeveralWriters, statedChanges, fields) {
  const { name, writers, possiblePairs } = fields;
  const changes = listChangesThatTheTextProves(statedChanges, fields);
  const dataChangedBySeveral = dataOfSeveralWriters
    .map(({ data, writers: numbers }) => ({ data, writers: listWritersOfTheWay(numbers, changes, WayOfChange.ITSELF) }))
    .filter(({ writers: numbers }) => numbers.length > 1);
  const dataWithSeveralOwners = dataChangedBySeveral.filter(({ writers: numbers }) => holdsTwoThings(numbers, writers, possiblePairs) && findServiceOfAll(numbers, writers) === undefined);
  if (dataWithSeveralOwners.length > 0) {
    const sentences = listDataByItsWriters(dataWithSeveralOwners).map(({ data, writers: numbers }) => `${formatWriterNames(numbers, writers)} each change ${name} on their own${listTheDataBesideTheName(data, name)}.`);
    return { why: `${sentences.join(" ")} No 1 abstraction owns the change.`, cites: { writers: listDistinctWriters(dataWithSeveralOwners) } };
  }
  if (dataChangedBySeveral.length > 0) {
    const questions = dataChangedBySeveral.map(({ writers: numbers }) => createQuestionOnTheChangers(numbers, writers, name));
    return { consider: [...new Set(questions)].join(" "), cites: { writers: listDistinctWriters(dataChangedBySeveral) } };
  }

  const dataWithAnOpenChange = dataOfSeveralWriters.filter(({ writers: numbers }) => listWritersThatAskNobody(numbers, changes).length > 1);
  if (dataWithAnOpenChange.length === 0) return undefined;

  const sentences = listDataByItsWriters(dataWithAnOpenChange).map(({ data, writers: numbers }) => `${formatWriterNames(numbers, writers)} change ${name}${listTheDataBesideTheName(data, name)}.`);
  return { consider: `${sentences.join(" ")} Which 1 abstraction owns each piece of data, so that every other one asks it for the change?`, cites: { writers: listDistinctWriters(dataWithAnOpenChange) } };
}

function listDataByItsWriters(dataOfSeveralWriters) {
  const groupsByWritersMap = Map.groupBy(dataOfSeveralWriters, ({ writers }) => writers.join(","));
  return [...groupsByWritersMap.values()].map(group => ({ writers: group[0].writers, data: group.map(({ data }) => data) }));
}

function listTheDataBesideTheName(data, name) {
  const dataWithAnotherName = data.filter(each => each.toLowerCase() !== name.toLowerCase());
  return dataWithAnotherName.length === 0 ? "" : `: ${formatNames(dataWithAnotherName)}`;
}

function findChangeOutsideTheOwner(statedChanges, fields) {
  const { name, writers, owners, possiblePairs } = fields;
  const changes = listChangesThatTheTextProves(statedChanges, fields);
  const [owner] = owners;
  const otherWriters = listNumbersOfTheOtherWriters(fields);
  const isMaybeTheOwner = number => isAPossiblePair(findWriter(number, writers).name, owner.name, possiblePairs);
  const citeOwnersAnd = numbers => ({ owners: owners.map(({ number }) => number), writers: numbers });

  const writersThatChangeItThemselves = listWritersOfTheWay(otherWriters, changes, WayOfChange.ITSELF);
  const writersBesideTheOwner = writersThatChangeItThemselves.filter(number => !isMaybeTheOwner(number));
  if (writersBesideTheOwner.length > 0) {
    const verb = writersBesideTheOwner.length === 1 ? "changes" : "change";
    return { why: `${owner.name} owns ${name}, and ${formatWriterNames(writersBesideTheOwner, writers)} ${verb} it too.`, cites: citeOwnersAnd(writersBesideTheOwner) };
  }
  if (writersThatChangeItThemselves.length > 0) {
    const questions = writersThatChangeItThemselves.map(number => createQuestionOnThePair([owner.name, findWriter(number, writers).name], name));
    return { consider: [...new Set(questions)].join(" "), cites: citeOwnersAnd(writersThatChangeItThemselves) };
  }

  const openWriters = listWritersOfTheWay(otherWriters, changes, WayOfChange.NOT_SAID);
  if (openWriters.length === 0) return undefined;

  const names = formatWriterNames(openWriters, writers);
  const question = openWriters.length === 1
    ? `Does ${names} ask it for the change, or does it change the data itself?`
    : `Do ${names} ask it for the change, or do they change the data themselves?`;
  return { consider: `${owner.name} owns ${name}. ${question}`, cites: citeOwnersAnd(openWriters) };
}

function askWhichOwnerIsRight(owners, { name, owners: statedOwnerships }) {
  const ownerNames = formatNames(owners.map(owner => owner.name));
  return { consider: `The text names ${ownerNames} as the owner of ${name}. Which 1 owns it?`, cites: { owners: statedOwnerships.map(({ number }) => number) } };
}

export const hasOneOwner = ({ owners }) => listDistinctOwners(owners).length === 1;

export const listNumbersOfTheOtherWriters = ({ writers }) => writers.filter(writer => !writer.isTheOwner).map(({ number }) => number);

function listDistinctOwners(owners) {
  return [...new Map(owners.map(owner => [owner.abstractionId, owner])).values()];
}

function holdsTwoThings(writerNumbers, writers, possiblePairs) {
  const names = writerNumbers.map(number => findWriter(number, writers).name);
  return names.some((name, index) => names.slice(index + 1).some(otherName => !isAPossiblePair(name, otherName, possiblePairs)));
}

function isAPossiblePair(name, otherName, possiblePairs) {
  return possiblePairs.some(([left, right]) => (left === name && right === otherName) || (left === otherName && right === name));
}

function findServiceOfAll(writerNumbers, writers) {
  const [firstServices, ...otherServices] = writerNumbers.map(number => findWriter(number, writers).servicesAround ?? []);
  return firstServices.find(({ abstractionId }) => otherServices.every(services => services.some(service => service.abstractionId === abstractionId)));
}

function createQuestionOnTheChangers(writerNumbers, writers, dataName) {
  const service = findServiceOfAll(writerNumbers, writers);
  if (service === undefined) return createQuestionOnThePair(writerNumbers.map(number => findWriter(number, writers).name), dataName);
  return `${formatWriterNames(writerNumbers, writers)} belong to ${service.name}, and each changes ${dataName} on its own. Does 1 part of ${service.name} make the change for all of them?`;
}

function createQuestionOnThePair(names, dataName) {
  return `The text names ${formatNames(names)}. Are they 1 thing? If they are ${names.length}, each changes the ${dataName} on its own.`;
}

export function listDataOfSeveralWriters(shared) {
  return shared.filter(({ writers }) => writers.length > 1);
}

function listWritersOfTheWay(writerNumbers, changes, way) {
  return changes.filter(({ number, change }) => change === way && writerNumbers.includes(number)).map(({ number }) => number);
}

function listDistinctWriters(dataOfSeveralWriters) {
  return [...new Set(dataOfSeveralWriters.flatMap(({ writers }) => writers))];
}

function formatWriterNames(writerNumbers, writers) {
  return formatNames(writerNumbers.map(number => findWriter(number, writers).name));
}

function findWriter(writerNumber, writers) {
  return writers.find(writer => writer.number === writerNumber);
}
