import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";
import { readCellText } from "../../extract/text/TextBlocks.mjs";
import { ItemStart } from "./TextGroups.mjs";
import { TextAsk } from "./TextQuestions.mjs";

const FEWEST_NAMES_OF_A_SET = 2;

function listOutermostNamedItems({ items }, answer) {
  const startByNumberMap = new Map(answer.items.map(item => [item.number, item.starts]));
  const outermostNamedItems = [];
  let levelOfTheOpenName = Infinity;
  items.forEach((item, index) => {
    if (item.level > levelOfTheOpenName) return;
    const isNamed = startByNumberMap.get(index + 1) === ItemStart.NAME;
    levelOfTheOpenName = isNamed ? item.level : Infinity;
    if (isNamed) outermostNamedItems.push({ nameKey: createNameKeyOfAThing(item.name), fromLine: item.fromLine, toLine: item.toLine });
  });
  return outermostNamedItems;
}

function listNameSets(answers, groups) {
  const piecesOfTheLists = answers
    .filter(({ askedPart, answer }) => askedPart.ask === TextAsk.ITEMS && answer !== undefined)
    .map(({ askedPart, answer }) => {
      const list = groups.find(({ number }) => number === askedPart.groupNumber).lists[askedPart.listIndex];
      return { headingPath: list.headingPath, structureLine: list.structureLine, items: listOutermostNamedItems(list, answer) };
    });
  return [...Map.groupBy(piecesOfTheLists, ({ structureLine }) => structureLine).values()].map(pieces => {
    const items = pieces.flatMap(piece => piece.items);
    return { headingPath: pieces[0].headingPath, items, nameKeys: [...new Set(items.map(({ nameKey }) => nameKey))].sort() };
  });
}

function listNameKeysOutsideTheSets(answers, groups, namesOfTheBlocks, items) {
  const standsInAnItem = ({ fromLine }) => items.some(item => fromLine >= item.fromLine && fromLine <= item.toLine);
  const namesInSentences = answers
    .filter(({ askedPart, answer }) => askedPart.ask === TextAsk.NAMES && answer !== undefined)
    .flatMap(({ askedPart, answer }) => {
      const { sentences } = groups.find(({ number }) => number === askedPart.groupNumber);
      return answer.names.filter(({ sentence }) => !standsInAnItem(sentences[sentence - 1])).map(({ name }) => name);
    });
  const headingNames = groups.flatMap(({ headings }) => headings.map(({ text }) => text));
  const cellTexts = groups.flatMap(({ tables }) => tables.flatMap(({ rows }) => rows.flatMap(({ cells }) => cells.map(readCellText))));
  return new Set([...namesInSentences, ...headingNames, ...cellTexts, ...namesOfTheBlocks.map(({ text }) => text)].map(createNameKeyOfAThing));
}

export function listLinesOfTheReturningLabels(answers, groups, namesOfTheBlocks) {
  const nameSets = listNameSets(answers, groups).filter(({ nameKeys }) => nameKeys.length >= FEWEST_NAMES_OF_A_SET);
  const returningSets = [...Map.groupBy(nameSets, ({ nameKeys }) => nameKeys.join("\n")).values()].filter(sets => new Set(sets.map(({ headingPath }) => headingPath)).size > 1);
  const linesOfTheLabels = returningSets.flatMap(sets => {
    const items = sets.flatMap(set => set.items);
    const nameKeysOutsideTheSets = listNameKeysOutsideTheSets(answers, groups, namesOfTheBlocks, items);
    const namesThingsOfTheText = sets[0].nameKeys.every(nameKey => nameKeysOutsideTheSets.has(nameKey));
    return namesThingsOfTheText ? [] : items.map(({ fromLine }) => fromLine);
  });
  return new Set(linesOfTheLabels);
}
