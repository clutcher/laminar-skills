import { Scale } from "../../../abstractions/Abstraction.mjs";
import { ChangeWord } from "../../judges/JudgedAbstraction.mjs";
import { getJudgedTree } from "../../judges/JudgedTree.mjs";

const MOST_NAMES_SHOWN = 3;

const CREATED = new Set([ChangeWord.CREATED]);

const REMOVED = new Set([ChangeWord.REMOVED]);

const CHANGED = new Set([ChangeWord.INTERNALS_CHANGED, ChangeWord.BOUNDARY_CHANGED]);

const MOVED = new Set([ChangeWord.MOVED, ChangeWord.RENAMED]);

const TOUCHED = new Set([...CHANGED, ...MOVED, ...CREATED, ...REMOVED]);

const SCALES_FROM_THE_LARGEST = Object.freeze([Scale.SYSTEM, Scale.MODULE, Scale.CLASS, Scale.METHOD, Scale.VARIABLE]);

// A namespace has no scale and is read as a class.
const readScale = ({ scale = Scale.CLASS }) => scale;

const readScaleRank = judged => SCALES_FROM_THE_LARGEST.indexOf(readScale(judged));

const isAVariable = judged => readScale(judged) === Scale.VARIABLE;

const isOfTheWords = (judged, changeWords) => judged !== undefined && changeWords.has(judged.changeWord);

const isALocalVariable = (judged, tree) => isAVariable(judged) && tree.findEnclosing(judged)?.scale === Scale.METHOD;

const isTheTopOfItsWords = (judged, tree, changeWords) => isOfTheWords(judged, changeWords) && !isOfTheWords(tree.findEnclosing(judged), changeWords);

const isAChangeNamedOnItsOwn = (judged, tree) => isOfTheWords(judged, CHANGED) && !tree.listInner(judged).some(inner => isOfTheWords(inner, TOUCHED) && !isAVariable(inner));

const formatName = judged => `${judged.scaleWord.toLowerCase()} \`${judged.shownName}\``;

const joinNames = names => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]);

const formatNames = abstractions => {
  const ordered = [...abstractions].sort((left, right) => readScaleRank(left) - readScaleRank(right));
  const shown = ordered.slice(0, MOST_NAMES_SHOWN).map(formatName);
  const more = ordered.length - shown.length;
  return joinNames(more ? [...shown, `${more} more`] : shown);
};

const formatVerbPhrase = (verb, abstractions) => (abstractions.length ? `${verb} ${formatNames(abstractions)}` : "");

const formatFileNames = files => {
  const shown = files.slice(0, MOST_NAMES_SHOWN).map(file => `\`${file}\``);
  const more = files.length - shown.length;
  return joinNames(more ? [...shown, `${more} more`] : shown);
};

const formatFileCount = files => `${files} file${files === 1 ? "" : "s"}`;

const formatWhatTheChangeMade = (created, moved, removed) => {
  const phrases = [formatVerbPhrase("created", created), formatVerbPhrase("moved", moved), formatVerbPhrase("removed", removed)].filter(Boolean);
  return phrases.length ? `The change ${joinNames(phrases)}.` : "The change created, moved and removed no abstraction.";
};

const formatWhatTheChangeChanged = (changed, files) => (changed.length
  ? `It changed ${formatNames(changed)}, in ${formatFileCount(files)}.`
  : `It changed no other abstraction, in ${formatFileCount(files)}.`);

const formatTheChangedFiles = (changedFiles, files) => (changedFiles.length
  ? `It changed ${formatFileNames(changedFiles)}.`
  : formatWhatTheChangeChanged([], files));

export function formatChangeSummary(given, changedFiles) {
  const tree = getJudgedTree(given);
  const everyAbstraction = tree.listInOrder().filter(judged => !isALocalVariable(judged, tree));
  const listTopOf = changeWords => everyAbstraction.filter(judged => isTheTopOfItsWords(judged, tree, changeWords));
  const created = listTopOf(CREATED);
  const moved = listTopOf(MOVED);
  const removed = listTopOf(REMOVED);
  const changed = everyAbstraction.filter(judged => isAChangeNamedOnItsOwn(judged, tree));
  const fileCount = given.runFacts.counts.files;
  const namesNoAbstraction = ![...created, ...moved, ...removed, ...changed].length;
  const whatItChanged = namesNoAbstraction ? formatTheChangedFiles(changedFiles, fileCount) : formatWhatTheChangeChanged(changed, fileCount);
  return `${formatWhatTheChangeMade(created, moved, removed)} ${whatItChanged}`;
}
