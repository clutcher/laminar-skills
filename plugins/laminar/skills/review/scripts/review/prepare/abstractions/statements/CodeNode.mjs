import { Scale } from "../../../../abstractions/Abstraction.mjs";

export const CodeForm = Object.freeze({
  FOLDER: "folder",
  FILE: "file",
  TYPE: "class",
  METHOD: "method",
  FIELD: "field",
  LOCAL: "local value",
  STEP: "step",
  DECIDING_LINE: "deciding line",
  CALLED_OPERATION: "called operation",
});

const SCALE_BY_FORM_MAP = Object.freeze({
  [CodeForm.FOLDER]: Scale.MODULE,
  [CodeForm.FILE]: Scale.CLASS,
  [CodeForm.TYPE]: Scale.CLASS,
  [CodeForm.METHOD]: Scale.METHOD,
  [CodeForm.FIELD]: Scale.VARIABLE,
  [CodeForm.LOCAL]: Scale.VARIABLE,
});

const FORMS_THAT_MUST_BE_OPENED = new Set([CodeForm.FOLDER, CodeForm.FILE, CodeForm.TYPE, CodeForm.METHOD]);

export const readScale = ({ form }) => SCALE_BY_FORM_MAP[form];

export const mustANodeBeOpened = ({ form }) => FORMS_THAT_MUST_BE_OPENED.has(form);

export const isAFolder = ({ form }) => form === CodeForm.FOLDER;

export const isAType = ({ form }) => form === CodeForm.TYPE;

export const isAField = ({ form }) => form === CodeForm.FIELD;

export const isAMethod = ({ form }) => form === CodeForm.METHOD;

export const isADecidingLine = ({ form }) => form === CodeForm.DECIDING_LINE;

export const isStatedByItsLines = ({ form }) => form === CodeForm.STEP || form === CodeForm.DECIDING_LINE || form === CodeForm.CALLED_OPERATION;

export const standsOnlyForARelationOrADecision = ({ form }) => form === CodeForm.DECIDING_LINE || form === CodeForm.CALLED_OPERATION;

export const holdsMembers = ({ form }) => form === CodeForm.TYPE || form === CodeForm.FILE;

export const holdsLine = ({ lines }, line) => lines !== undefined && lines.from <= line && line <= lines.to;

const countLinesAfterTheFirst = ({ lines }) => lines.to - lines.from;

export const findInnermostMethodHolding = (methods, { path, line }) =>
  methods.filter(method => method.path === path && holdsLine(method, line)).toSorted((left, right) => countLinesAfterTheFirst(left) - countLinesAfterTheFirst(right))[0];
