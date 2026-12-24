import { formatPlaceKey, Scale } from "../../../code/index.mjs";
import { FIELD_READING_SECTIONS, findPlaceOfSliceLine, SAME_WORD_TYPES } from "../formats/SliceFormat.mjs";
import { CALLING_METHODS_SECTION, FIELD_TYPE_HEADS, SLICE_NEEDS } from "../abstractions/slices/CodeSlice.mjs";
import { CHECKS_BY_ID_MAP, TRACKS } from "../../../checks/CheckCatalog.mjs";
import { TEST_METHOD_CHECKS } from "./TrackSelection.mjs";
import { INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP, JUDGE_TYPE_BY_SCALE_MAP, JUDGE_TYPE_BY_TRACK_MAP } from "../../../checks/JudgeType.mjs";
import { EXISTING_TYPE_HEADS, SHAPE_TYPE_HEADS } from "../abstractions/shape/TypeHeads.mjs";
import { SHAPE_CONSTANT_VALUES, SHAPE_CONSTANTS_NOT_READ, SHAPE_CONSTANTS_WITH_NO_VALUE, SHAPE_OWN_CONSTANT_VALUES } from "../abstractions/shape/ShapeConstantValues.mjs";
import { SHAPE_CALLED_BODIES } from "../abstractions/shape/ShapeCalledBodies.mjs";

const EVERY_SECTION = () => true;

const readBy = (judgeType, ...checks) => Object.freeze({ judgeType, checks: checks.map(check => check.id), readsTheSectionWhere: EVERY_SECTION });

const readOnlyWhere = (reader, readsTheSectionWhere) => Object.freeze({ ...reader, readsTheSectionWhere });

const joinsAnotherApplication = section => Boolean(section.joinsAnotherApplication);

const isReadOnAClass = (section, codeUnderReview) => codeUnderReview.scale === Scale.CLASS.name;

const CLASS_JUDGE = JUDGE_TYPE_BY_SCALE_MAP[Scale.CLASS.name];
const CLASS_INNER_ABSTRACTIONS_JUDGE = INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP[Scale.CLASS.name];
const METHOD_JUDGE = JUDGE_TYPE_BY_SCALE_MAP[Scale.METHOD.name];
const MODULE_JUDGE = JUDGE_TYPE_BY_SCALE_MAP[Scale.MODULE.name];
const MODULE_INNER_ABSTRACTIONS_JUDGE = INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP[Scale.MODULE.name];
const VARIABLE_JUDGE = JUDGE_TYPE_BY_SCALE_MAP[Scale.VARIABLE.name];
const PREVENTION_JUDGE = JUDGE_TYPE_BY_TRACK_MAP[TRACKS.PREVENTION];
const TEST_METHOD_JUDGE = JUDGE_TYPE_BY_TRACK_MAP[TRACKS.TEST_METHOD];
const DECISION_JUDGE = JUDGE_TYPE_BY_TRACK_MAP[TRACKS.DECISION];
const PERFORMANCE_JUDGE = JUDGE_TYPE_BY_TRACK_MAP[TRACKS.PERFORMANCE];

const PREVENTION_CHECKS = Object.values(CHECKS_BY_ID_MAP).filter(check => check.track === TRACKS.PREVENTION);
const PERFORMANCE_CHECKS = Object.values(CHECKS_BY_ID_MAP).filter(check => check.track === TRACKS.PERFORMANCE);
const SIMPLICITY_CHECKS = Object.values(CHECKS_BY_ID_MAP).filter(check => check.track === TRACKS.SIMPLICITY);

const CALLER_SHAPED_CHECKS = [CHECKS_BY_ID_MAP.CP4, CHECKS_BY_ID_MAP.CP7];

const CALL_SITE_READERS = [readBy(METHOD_JUDGE, CHECKS_BY_ID_MAP.S2), readBy(PREVENTION_JUDGE, ...PREVENTION_CHECKS)];

const CLASS_READERS = [readBy(CLASS_JUDGE, CHECKS_BY_ID_MAP.S2, CHECKS_BY_ID_MAP.S5), readBy(CLASS_INNER_ABSTRACTIONS_JUDGE, CHECKS_BY_ID_MAP.S5)];

const FIELD_READING_READERS = [readBy(VARIABLE_JUDGE, CHECKS_BY_ID_MAP.S2), ...CLASS_READERS];

// Every judge that a shape run allows reads its type heads, and the performance judge reads them on a class only, as it reads the field type heads of a review of code.
const SHAPE_RUN_TYPE_HEADS_READERS = [
  ...[MODULE_JUDGE, MODULE_INNER_ABSTRACTIONS_JUDGE, CLASS_JUDGE, CLASS_INNER_ABSTRACTIONS_JUDGE, METHOD_JUDGE, VARIABLE_JUDGE].map(judgeType => readBy(judgeType, ...SIMPLICITY_CHECKS)),
  readBy(DECISION_JUDGE, CHECKS_BY_ID_MAP.S1),
  readBy(PREVENTION_JUDGE, ...PREVENTION_CHECKS),
  readBy(TEST_METHOD_JUDGE, ...TEST_METHOD_CHECKS),
  readOnlyWhere(readBy(PERFORMANCE_JUDGE, ...PERFORMANCE_CHECKS), isReadOnAClass),
];

const SHAPE_RUN_NAME_READERS = [readBy(METHOD_JUDGE, CHECKS_BY_ID_MAP.S2), readBy(VARIABLE_JUDGE, CHECKS_BY_ID_MAP.S2)];

export const READERS_BY_SECTION_MAP = Object.freeze({
  openConstructs: [readBy(METHOD_JUDGE, CHECKS_BY_ID_MAP.S6)],
  callArgumentFunctions: [readBy(METHOD_JUDGE, CHECKS_BY_ID_MAP.S5)],
  callArgumentCalls: [readBy(METHOD_JUDGE, CHECKS_BY_ID_MAP.S5)],
  typeHeads: [...CLASS_READERS, readBy(VARIABLE_JUDGE, CHECKS_BY_ID_MAP.S2), readBy(PREVENTION_JUDGE, ...PREVENTION_CHECKS), readBy(TEST_METHOD_JUDGE, CHECKS_BY_ID_MAP.CD2)],
  references: [...CALL_SITE_READERS, readBy(VARIABLE_JUDGE, CHECKS_BY_ID_MAP.S2)],
  callersInFile: CALL_SITE_READERS,
  [CALLING_METHODS_SECTION]: [readOnlyWhere(readBy(DECISION_JUDGE, CHECKS_BY_ID_MAP.S1), joinsAnotherApplication), readBy(PREVENTION_JUDGE, ...CALLER_SHAPED_CHECKS)],
  hiddenDependency: [readBy(PREVENTION_JUDGE, CHECKS_BY_ID_MAP.CP5)],
  interactionAssertion: [readBy(TEST_METHOD_JUDGE, CHECKS_BY_ID_MAP.CD2)],
  calledBodies: [readBy(TEST_METHOD_JUDGE, ...TEST_METHOD_CHECKS), readBy(PREVENTION_JUDGE, CHECKS_BY_ID_MAP.CP3, ...CALLER_SHAPED_CHECKS)],
  [FIELD_TYPE_HEADS]: [...CLASS_READERS, readBy(PERFORMANCE_JUDGE, ...PERFORMANCE_CHECKS), readBy(PREVENTION_JUDGE, ...PREVENTION_CHECKS)],
  [SAME_WORD_TYPES]: CLASS_READERS,
  nestedUsedBare: [readBy(CLASS_JUDGE, CHECKS_BY_ID_MAP.S2)],
  testFriction: [readBy(CLASS_JUDGE, CHECKS_BY_ID_MAP.S5), readBy(CLASS_INNER_ABSTRACTIONS_JUDGE, CHECKS_BY_ID_MAP.S5), readBy(METHOD_JUDGE, CHECKS_BY_ID_MAP.S5)],
  createdSubfolders: [readBy(MODULE_JUDGE, CHECKS_BY_ID_MAP.S2, CHECKS_BY_ID_MAP.S5), readBy(MODULE_INNER_ABSTRACTIONS_JUDGE, CHECKS_BY_ID_MAP.S5)],
  childCount: [readBy(MODULE_JUDGE, CHECKS_BY_ID_MAP.S5), readBy(MODULE_INNER_ABSTRACTIONS_JUDGE, CHECKS_BY_ID_MAP.S5)],
  [FIELD_READING_SECTIONS.SAME_NAME]: FIELD_READING_READERS,
  [EXISTING_TYPE_HEADS]: SHAPE_RUN_TYPE_HEADS_READERS,
  [SHAPE_TYPE_HEADS]: SHAPE_RUN_TYPE_HEADS_READERS,
  [SHAPE_CONSTANT_VALUES]: [readBy(DECISION_JUDGE, CHECKS_BY_ID_MAP.S1)],
  [SHAPE_OWN_CONSTANT_VALUES]: SHAPE_RUN_NAME_READERS,
  [SHAPE_CONSTANTS_WITH_NO_VALUE]: SHAPE_RUN_NAME_READERS,
  [SHAPE_CONSTANTS_NOT_READ]: SHAPE_RUN_NAME_READERS,
  [SHAPE_CALLED_BODIES]: [readBy(DECISION_JUDGE, CHECKS_BY_ID_MAP.S1), readBy(PREVENTION_JUDGE, CHECKS_BY_ID_MAP.CP3, ...CALLER_SHAPED_CHECKS)],
});

const THE_CODE_OF_A_GONE_ABSTRACTION = SLICE_NEEDS.THE_REFERENCES_AND_TYPE_HEADS;

const readsTheSection = (codeUnderReview, sectionName, section = {}) => {
  const readers = READERS_BY_SECTION_MAP[sectionName];
  if (!readers) return true;
  const selected = (codeUnderReview.checks || []).map(check => check.id);
  return readers.some(reader => reader.judgeType === codeUnderReview.judgeType
    && reader.checks.some(check => selected.includes(check))
    && reader.readsTheSectionWhere(section, codeUnderReview));
};

const isTheCodeOfAGoneAbstraction = slice => Boolean(slice) && slice.need === THE_CODE_OF_A_GONE_ABSTRACTION;

const REPEATING_SECTION = "references";

const readPlaceKeyOfSliceLine = (abstractionPath, line) => {
  const place = findPlaceOfSliceLine(abstractionPath, line);
  return place ? formatPlaceKey({ path: place.file, line: place.line }) : line;
};

const removeRepeatedReferences = (abstractionPath, sections) => {
  const shownBefore = new Set();
  return sections.map(section => {
    const lines = section.section === REPEATING_SECTION ? section.lines.filter(line => !shownBefore.has(readPlaceKeyOfSliceLine(abstractionPath, line))) : section.lines;
    section.lines.forEach(line => shownBefore.add(readPlaceKeyOfSliceLine(abstractionPath, line)));
    return lines === section.lines ? section : { ...section, lines };
  }).filter(section => section.lines.length);
};

const filterReadSlice = (codeUnderReview, slice) => isTheCodeOfAGoneAbstraction(slice)
  ? slice
  : { ...slice, sections: removeRepeatedReferences(codeUnderReview.path, (slice.sections || []).filter(section => readsTheSection(codeUnderReview, section.section, section))) };

const filterReadFacts = (codeUnderReview, facts) => Object.fromEntries(Object.entries(facts)
  .filter(([name]) => readsTheSection(codeUnderReview, name)));

export const selectSectionsReadByTheChecks = codeUnderReview => ({
  ...codeUnderReview,
  openConstructs: readsTheSection(codeUnderReview, "openConstructs") ? codeUnderReview.openConstructs : null,
  callArgumentFunctions: readsTheSection(codeUnderReview, "callArgumentFunctions") ? codeUnderReview.callArgumentFunctions || [] : [],
  callArgumentCalls: readsTheSection(codeUnderReview, "callArgumentCalls") ? codeUnderReview.callArgumentCalls || [] : [],
  testFriction: readsTheSection(codeUnderReview, "testFriction") ? codeUnderReview.testFriction || [] : [],
  facts: filterReadFacts(codeUnderReview, codeUnderReview.facts || {}),
  slice: codeUnderReview.slice ? filterReadSlice(codeUnderReview, codeUnderReview.slice) : codeUnderReview.slice,
});
