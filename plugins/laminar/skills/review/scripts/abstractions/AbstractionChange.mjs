import { ValueKind } from "./ValueForm.mjs";

export const ChangeKind = Object.freeze({
  CREATED: "created",
  MODIFIED: "modified",
  BOUNDARY_MODIFIED: "boundary modified",
  INTERNALS_MODIFIED: "internals modified",
  MOVED: "moved",
  RENAMED: "renamed",
  UNCHANGED: "unchanged",
  REMOVED: "removed",
});

export const CHANGE_KINDS = Object.freeze(Object.values(ChangeKind));

export const ChangeLimit = Object.freeze({
  COMMENTS: "comments",
  CREATED_SUBFOLDERS: "created subfolders",
  WHAT_THE_FOLDER_EXPOSES: "what the folder exposes",
  PLACED_TEST_FILES: "placed test files",
});

export const MARKS_OF_A_CHANGE = Object.freeze({
  isReferencedByTheChange: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
  addsAHiddenDependency: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
  addsAnInteractionAssertion: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
  isStatedOnlyInPart: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
});

export const CHANGE_KEYS = Object.freeze(["abstractionId", "kind", "kindByItsLines", "limitedTo", "statements", ...Object.keys(MARKS_OF_A_CHANGE)]);

export const isARemoval = change => change?.kind === ChangeKind.REMOVED;
