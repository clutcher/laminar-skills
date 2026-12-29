import { ChangeKind, ChangeLimit } from "../../../abstractions/AbstractionChange.mjs";
import { CHANGE_KINDS, CHANGE_MODES, PUBLIC_CHANGE_KINDS, Scale } from "../../../code/index.mjs";
import { ReviewedAbstractionStop } from "../../abstractions/ReviewedAbstractionStop.mjs";
import { listIdsOfTheJudged } from "./FieldsOfTheGroups.mjs";

const KIND_BY_WORD_MAP = new Map([
  [CHANGE_KINDS.CREATED, ChangeKind.CREATED],
  [CHANGE_KINDS.BOUNDARY_CHANGED, ChangeKind.BOUNDARY_MODIFIED],
  [CHANGE_KINDS.INTERNALS_CHANGED, ChangeKind.INTERNALS_MODIFIED],
  [CHANGE_KINDS.MOVED, ChangeKind.MOVED],
  [CHANGE_KINDS.RENAMED, ChangeKind.RENAMED],
  [CHANGE_KINDS.REMOVED, ChangeKind.REMOVED],
]);

const LIMIT_BY_MARK_OF_THE_FOLDER_MAP = new Map([
  ["holdsOnlyCreatedSubfolders", ChangeLimit.CREATED_SUBFOLDERS],
  ["holdsOnlyAnOpening", ChangeLimit.WHAT_THE_FOLDER_EXPOSES],
]);

const KIND_OF_THE_LINES_OF_A_SHAPE_MAP = new Map([
  [ChangeKind.CREATED, PUBLIC_CHANGE_KINDS.CREATED],
  [ChangeKind.MOVED, PUBLIC_CHANGE_KINDS.MOVED],
  [ChangeKind.RENAMED, PUBLIC_CHANGE_KINDS.MOVED],
]);

const standsIn = (folder, filePath) => filePath === folder || filePath.startsWith(`${folder}/`);

const isAPlanOfNoLines = (mode, kind) => mode === CHANGE_MODES.SHAPE || kind === ChangeKind.REMOVED;

function createWhatHappened({ id, changeKind, commentsOnly, scale, judgedWhole, path }, changedPaths) {
  if (scale === Scale.APPLICATION.name) return { kind: ChangeKind.MODIFIED };
  const isWithoutAChangedLine = judgedWhole && changeKind === CHANGE_KINDS.INTERNALS_CHANGED && !changedPaths.some(changedPath => standsIn(path, changedPath));
  if (isWithoutAChangedLine) return { kind: ChangeKind.UNCHANGED };
  // The extract step calls a change in comments alone a use, and no changed code uses the abstraction.
  if (commentsOnly) return { kind: ChangeKind.INTERNALS_MODIFIED };
  if (changeKind === CHANGE_KINDS.REFERENCE) return { isReferencedByTheChange: true };

  const kind = KIND_BY_WORD_MAP.get(changeKind);
  if (kind === undefined) throw new ReviewedAbstractionStop(`the change of ${id} has the word ${changeKind}, which has no kind`);
  return { kind };
}

const listLimits = ({ commentsOnly, module }) => [
  ...(commentsOnly ? [ChangeLimit.COMMENTS] : []),
  ...[...LIMIT_BY_MARK_OF_THE_FOLDER_MAP].filter(([mark]) => module?.[mark]).map(([, limit]) => limit),
];

export const readKindOfTheLinesOfAShape = kind => KIND_OF_THE_LINES_OF_A_SHAPE_MAP.get(kind) ?? PUBLIC_CHANGE_KINDS.MODIFIED;

function stopOnAShapeWith2Kinds({ id, publicChangeKind }, kind) {
  const wanted = readKindOfTheLinesOfAShape(kind);
  if (publicChangeKind !== wanted) throw new ReviewedAbstractionStop(`the shape gives ${id} the kinds ${kind} and ${publicChangeKind}`);
}

function createChangesOf(judged, { mode, changedPaths }) {
  const what = createWhatHappened(judged, changedPaths);
  if (mode === CHANGE_MODES.SHAPE) stopOnAShapeWith2Kinds(judged, what.kind);

  const limitedTo = listLimits(judged);
  const change = {
    ...what,
    ...(isAPlanOfNoLines(mode, what.kind) ? {} : { kindByItsLines: judged.publicChangeKind }),
    ...(limitedTo.length ? { limitedTo } : {}),
  };
  return listIdsOfTheJudged(judged).map(abstractionId => ({ abstractionId, ...change }));
}

// What happened to each judged abstraction of a run on a change of the source or on a shape. A context abstraction has no change.
export const createChangesOfTheRun = (judgedAbstractions, run) => judgedAbstractions.flatMap(judged => createChangesOf(judged, run));
