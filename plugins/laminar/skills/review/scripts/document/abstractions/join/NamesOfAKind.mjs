import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";

const KIND = "(?:table|entity|field|column|attribute|property)";

const GAP = "(?:[^\\S\\n]+|[^\\S\\n]*\\n[^\\S\\n]*)";

const MARKED_NAME = "`(?<name>[^`\\n]+)`";

const NAME_AFTER_ITS_KIND = new RegExp(`(?<![\\p{L}\\p{N}_-])${KIND}${GAP}${MARKED_NAME}`, "giu");

const NAME_BEFORE_ITS_KIND = new RegExp(`${MARKED_NAME}${GAP}${KIND}(?![\\p{L}\\p{N}_-])`, "giu");

function createMarkedNameByKeyMap(sourceLines) {
  const text = sourceLines.join("\n");
  const matches = [NAME_AFTER_ITS_KIND, NAME_BEFORE_ITS_KIND].flatMap(pattern => [...text.matchAll(pattern)]);
  return new Map(matches.map(({ 0: nameWithItsKind, groups }) => [createNameKeyOfAThing(nameWithItsKind), groups.name]));
}

export function removeTheKindsBesideMarkedNames(readings, sourceLines) {
  const markedNameByKeyMap = createMarkedNameByKeyMap(sourceLines);
  const createWithoutItsKind = abstraction => {
    const markedName = markedNameByKeyMap.get(createNameKeyOfAThing(abstraction.name.text));
    return markedName === undefined ? abstraction : { ...abstraction, name: { ...abstraction.name, text: markedName } };
  };
  return readings.map(reading => ({ ...reading, abstractions: reading.abstractions.map(createWithoutItsKind) }));
}
