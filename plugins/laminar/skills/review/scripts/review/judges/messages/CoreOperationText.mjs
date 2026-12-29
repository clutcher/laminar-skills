import { CORE_OPERATION } from "../../../enrichments/declarations/CoreOperation.mjs";
import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { ChangeWord, JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { fenceLines, formatChangeWord, formatSpanInItsSource, listLines, writeRelationText } from "./RelationText.mjs";
import { countLeftOut, quote } from "./ShownLines.mjs";

const SECTIONS_IN_THEIR_ORDER = Object.freeze(["interface", "implementation"]);

const listSectionItems = type => SECTIONS_IN_THEIR_ORDER.flatMap(name => type.items.listByRole("section").filter(section => section.name === name));

export const listSectionsOfACoreOperation = items => listSectionItems(items.findByRole("type")).map(section => ({ name: section.name, lines: listLines(section) }));

const listLinesOfTheSections = type => listSectionItems(type).flatMap(listLines);

const formatFolder = (folder, level) => (level && folder.startsWith(`${level}/`) ? folder.slice(level.length + 1) : folder);

const listFolders = item => item.items.listByRole("folder").map(({ place }) => place.source);

function formatCore(core) {
  const level = core.place.source;
  const importedBy = core.items.listByRole("importingGroup").map(group => listFolders(group).map(folder => formatFolder(folder, level)).join(" + "));
  return `Core: ${listFolders(core).join(" + ")} · imported by ${importedBy.join(", ")} · imports none of them · no calls outside the process`;
}

const formatImplementation = implementation => (implementation === undefined ? "" : ` · implemented by ${quote(implementation.name)} · ${formatSpanInItsSource(implementation.place)}`);

const formatOwnOutput = ({ name, items }) => `Own output taken back: ${quote(name)} takes ${quote(items.findByRole("parameterType").name)}, the result of ${quote(items.findByRole("resultOf").name)}`;

const formatNeighbor = neighbour => [
  `Neighbor: ${quote(neighbour.name)} · ${formatSpanInItsSource(neighbour.place)}${formatImplementation(neighbour.items.findByRole("implementation"))}`,
  fenceLines(listLinesOfTheSections(neighbour)),
].join("\n");

const CHANGE_WORDS_FROM_THE_STRONGEST = Object.freeze([ChangeWord.CREATED, ChangeWord.BOUNDARY_CHANGED, ChangeWord.INTERNALS_CHANGED]);

// The type stands in the target also where only its methods changed, so it says nothing of the change beside them.
function readStrongestChangeWord(target, typeId, given) {
  const changedIds = target.ids.length === 1 ? target.ids : target.ids.filter(id => id !== typeId);
  const changeWords = changedIds.map(id => new JudgedAbstraction(new TargetAbstractionIds([id]), given).changeWord);
  return CHANGE_WORDS_FROM_THE_STRONGEST.find(changeWord => changeWords.includes(changeWord)) ?? changeWords[0];
}

export function writeCoreOperationText(target, judgeCall, given) {
  const { items } = given.enrichments.findEnrichment(CORE_OPERATION, target);
  const type = items.findByRole("type");
  const { name } = given.abstractionsFile.findAbstractionOrDecision(type.recordId);
  const ownOutput = items.listByRole("ownOutput");
  const neighbours = items.listByRole("neighbour");
  const neighbourCount = neighbours.length + countLeftOut({ items }, "neighbours");
  return writeRelationText({ judgeCall, relationWord: "core operation", shownName: name, ownSource: type.place.source }, {
    blocks: [
      [
        formatCore(items.findByRole("core")),
        `Operation: ${quote(name)} · ${formatSpanInItsSource(type.place)} · ${formatChangeWord(readStrongestChangeWord(target, type.recordId, given))}${formatImplementation(items.findByRole("implementation"))}`,
        ...(ownOutput.length > 0 ? ownOutput.map(formatOwnOutput) : ["Own output taken back: none"]),
        fenceLines(listLinesOfTheSections(type)),
      ].join("\n"),
      `Neighbors: ${neighbours.length} of ${neighbourCount}`,
      ...neighbours.map(formatNeighbor),
    ],
    places: [type, ...neighbours].flatMap(listLinesOfTheSections).map(({ place }) => place),
  }, given);
}
