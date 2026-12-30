import { isAPlaceInCode } from "./SourcePlace.mjs";
import { ValueKind } from "./ValueForm.mjs";

export const Scale = Object.freeze({
  VARIABLE: "variable",
  METHOD: "method",
  CLASS: "class",
  MODULE: "module",
  SYSTEM: "system",
});

export const SCALES = Object.freeze(Object.values(Scale));

export const RelationKind = Object.freeze({
  CALLS: "calls",
  READS: "reads",
  WRITES: "writes",
  DEPENDS: "depends",
  OWNS: "owns",
  RETURNS: "returns",
});

export const RELATION_KINDS = Object.freeze(Object.values(RelationKind));

export const RELATIONS_OF_WORK = Object.freeze([RelationKind.CALLS, RelationKind.READS, RelationKind.WRITES]);

export const RELATIONS_BESIDE_SENT_ANSWERS = Object.freeze([...RELATIONS_OF_WORK, RelationKind.DEPENDS, RelationKind.OWNS]);

export const ABSTRACTIONS_FILE = "abstractions.json";

export const ABSTRACTIONS_FILE_VERSION = 5;

export const ABSTRACTIONS_FILE_KEYS = Object.freeze(["version", "sourceRoot", "sources", "abstractions", "decisions", "changes", "relations"]);

export const SOURCE_FILE_KEYS = Object.freeze(["path", "lineCount"]);

export const SOURCE_PLACE_KEYS = Object.freeze(["source", "heading", "fromLine", "toLine"]);

export const REQUIRED_SOURCE_PLACE_KEYS = Object.freeze(["source"]);

export const STATED_TEXT_KEYS = Object.freeze(["text", "place"]);

export const MARKS_OF_A_STATED_TEXT = Object.freeze(["saysNothingOfTheName", "saysWhenTheStateEnds"]);

export const OPTIONAL_STATED_TEXT_KEYS = Object.freeze(["cell", "isABodyOfCode", ...MARKS_OF_A_STATED_TEXT]);

export const CELL_KEYS = Object.freeze(["columnName", "textWithTheHeaders"]);

export const STATED_TEXT_FIELDS = Object.freeze(["sourceWord", "visiblePart", "internals"]);

export const REQUIRED_ABSTRACTION_KEYS = Object.freeze(["id", "name", "namePlace", "places"]);

export const LISTS_OF_STATED_TEXTS = Object.freeze(["furtherStatements", "declaredTypes", "limits"]);

export const Mention = Object.freeze({
  IN_PASSING: "in passing",
  NOT_AS_A_PART: "not as a part",
});

export const BodyAvailability = Object.freeze({
  MUST_BE_OPENED: "must be opened",
  NOT_GIVEN: "not given",
});

export const TestRole = Object.freeze({
  TEST: "test",
  HELPER: "helper",
  HOOK: "hook",
  OTHER_TEST_CODE: "other test code",
  NOT_KNOWN: "not known",
});

export const BoundaryRank = Object.freeze({
  SYSTEM_BOUNDARY: "system boundary",
  MODULE_BOUNDARY: "module boundary",
  DOMAIN_MODEL: "domain model",
  API_IMPLEMENTATION: "api implementation",
  IN_CODE: "in code",
  OUT_CODE: "out code",
});

export const ReviewScope = Object.freeze({
  CONTEXT_ONLY: "context only",
  WHOLE: "whole",
});

export const PARTS_OF_AN_ABSTRACTION = Object.freeze({
  naming: Object.freeze({
    namesTheSubject: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
    isGivenByAStandard: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
    leftOutOuterTypeName: { kind: ValueKind.TEXT },
  }),
  body: Object.freeze({
    availability: { listedValues: Object.values(BodyAvailability), mayBeSaidNotToHold: true },
    hasTheListOfATemplate: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
    stepCount: { kind: ValueKind.COUNT },
    phaseMarkCount: { kind: ValueKind.COUNT },
  }),
  applicationRole: Object.freeze({
    testRole: { listedValues: Object.values(TestRole) },
    boundaryRank: { listedValues: Object.values(BoundaryRank) },
  }),
});

export const FIELDS_OF_A_MARK = Object.freeze({
  mention: { listedValues: Object.values(Mention), mayBeSaidNotToHold: true },
  isAFileOfFunctions: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
  lacksATestRunner: { kind: ValueKind.FLAG, mayBeSaidNotToHold: true },
  reviewScope: { listedValues: Object.values(ReviewScope), mayBeSaidNotToHold: true },
});

export const OPTIONAL_ABSTRACTION_KEYS = Object.freeze([
  "scale",
  "shownName",
  "enclosingAbstractionId",
  ...STATED_TEXT_FIELDS,
  ...LISTS_OF_STATED_TEXTS,
  ...Object.keys(PARTS_OF_AN_ABSTRACTION),
  ...Object.keys(FIELDS_OF_A_MARK),
]);

export const ABSTRACTION_KEYS = Object.freeze([...REQUIRED_ABSTRACTION_KEYS, ...OPTIONAL_ABSTRACTION_KEYS]);

export const LISTS_THAT_ARE_LEFT_OUT_WHEN_EMPTY = Object.freeze(["declaredTypes", "limits"]);

export const RELATION_KEYS = Object.freeze(["kind", "fromId", "toId", "statement"]);

export const OPTIONAL_RELATION_KEYS = Object.freeze(["surroundingBlocks"]);

export const DECISION_KEYS = Object.freeze(["id", "titleAbstractionId", "label", "reviewScope", "enclosingAbstractionId", "statements"]);

export const readIdOfTheDecision = ({ id, titleAbstractionId }) => id ?? titleAbstractionId;

export const KEYS_ONLY_OF_A_DECISION_WITH_AN_ID = Object.freeze(["reviewScope", "enclosingAbstractionId"]);

export const REQUIRED_AROUND_KEYS = Object.freeze(["word"]);

export const OPTIONAL_AROUND_KEYS = Object.freeze(["text"]);

export const isNamedInCode = ({ namePlace }) => namePlace !== undefined && isAPlaceInCode(namePlace);

export const mustBeOpened = abstraction => abstraction.body?.availability === BodyAvailability.MUST_BE_OPENED;

export const isAMethodWithNoBody = abstraction => abstraction.scale === Scale.METHOD && abstraction.body?.availability === BodyAvailability.NOT_GIVEN;

export const namesTheSubject = abstraction => abstraction.naming?.namesTheSubject === true;

export const isMentionedInPassing = abstraction => abstraction.mention === Mention.IN_PASSING;

export const isNotListedAsAPart = abstraction => abstraction.mention === Mention.NOT_AS_A_PART;

export const isListedByATemplate = abstraction => abstraction.body?.hasTheListOfATemplate === true;

export const isNamedByAStandard = abstraction => abstraction.naming?.isGivenByAStandard === true;

const NAME_OF_AN_ID = /^\p{Lu}{1,4}[-_ ]?\d+$/u;

export const isNamedByAnId = ({ name }) => name !== undefined && NAME_OF_AN_ID.test(name);

export const isGivenAsContext = abstraction => abstraction.reviewScope === ReviewScope.CONTEXT_ONLY;

export const isAStatementAboutTheName = statedText => !MARKS_OF_A_STATED_TEXT.some(mark => statedText[mark] === true);

function countTheTypesUpToTheLimit(declaredTypes, limit) {
  const indexOfTheFirstLaterType = declaredTypes.findIndex(declaredType => declaredType.place.fromLine > limit.place.fromLine);
  return indexOfTheFirstLaterType === -1 ? declaredTypes.length : indexOfTheFirstLaterType;
}

export function listDeclaredTypesAndLimits({ declaredTypes = [], limits = [] }) {
  const typesToPlace = [...declaredTypes];
  const limitsWithTheTypesBefore = limits.flatMap(limit => [...typesToPlace.splice(0, countTheTypesUpToTheLimit(typesToPlace, limit)), limit]);
  return [...limitsWithTheTypesBefore, ...typesToPlace];
}
