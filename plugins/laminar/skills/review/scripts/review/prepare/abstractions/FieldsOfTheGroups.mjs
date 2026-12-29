import { buildShownName, givesItsNameToWhatStandsInside } from "../../abstractions/ReviewedAbstractions.mjs";
import { findLineOfTheName } from "./statements/NameLines.mjs";

const listIdsOfTheFields = ({ id, fields }) => fields.map((_, index) => `${id}.${index + 1}`);

// The ids that the file gives a judged abstraction: its own, or 1 for each field of a group.
export const listIdsOfTheJudged = judged => (judged.fields ? listIdsOfTheFields(judged) : [judged.id]);

export const listFieldGroups = judgedAbstractions => judgedAbstractions.filter(({ fields }) => fields).map(group => ({ ids: listIdsOfTheFields(group) }));

// What is known of a group holds for each of its fields.
export const giveEachFieldTheValueOfItsGroup = (valueByIdMap, judgedAbstractions) => new Map(judgedAbstractions.flatMap(judged => listIdsOfTheJudged(judged).map(id => [id, valueByIdMap.get(judged.id)])));

function createField({ shownName, body, ...group }, { field, id, nameOfTheEnclosing, readFileLines }) {
  const [{ source }] = group.places;
  const { from, to } = field.lines;
  const readLine = line => readFileLines(source)?.[line - 1] ?? "";
  const created = { ...group, id, name: field.name, namePlace: { source, fromLine: findLineOfTheName(readLine, field.name, field.lines) }, places: [{ source, fromLine: from, toLine: to }] };
  return buildShownName(created, nameOfTheEnclosing) === field.displayName ? created : { ...created, shownName: field.displayName };
}

// The builder keeps the fields of a class that changed together as 1 group. The file gives each field its own abstraction, with the marks of the group.
export function giveEachFieldItsAbstraction(abstractions, judgedAbstractions, readFileLines) {
  const groupByIdMap = new Map(judgedAbstractions.filter(({ fields }) => fields).map(group => [group.id, group]));
  const abstractionByIdMap = new Map(abstractions.map(abstraction => [abstraction.id, abstraction]));
  const shownNameByIdMap = new Map(judgedAbstractions.map(({ id, displayName }) => [id, displayName]));
  const findNameOfTheEnclosing = ({ enclosingAbstractionId }) => {
    const enclosing = abstractionByIdMap.get(enclosingAbstractionId);
    return givesItsNameToWhatStandsInside(enclosing) ? shownNameByIdMap.get(enclosing.id) ?? enclosing.shownName ?? enclosing.name : null;
  };
  return abstractions.flatMap(abstraction => {
    const group = groupByIdMap.get(abstraction.id);
    if (group === undefined) return [abstraction];
    const ids = listIdsOfTheFields(group);
    return group.fields.map((field, index) => createField(abstraction, { field, id: ids[index], nameOfTheEnclosing: findNameOfTheEnclosing(abstraction), readFileLines }));
  });
}
