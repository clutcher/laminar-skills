import { Scale, TestRole } from "../../../abstractions/Abstraction.mjs";
import { findClosingParenthesis, ONLY_PARENTHESES, splitAtTopLevelCommas, splitNameWords } from "../../../code/index.mjs";
import { COMMENTS_WITH_THE_CODE_BELOW } from "../../../enrichments/declarations/CommentsWithTheCodeBelow.mjs";
import { ChangeWord } from "../JudgedAbstraction.mjs";
import { holdsTheRole } from "../messages/ShownLines.mjs";

const ONE_WORD_NAME_PATTERN = /^[A-Za-z_$][\w$]*$/;

const THE_WORD_SHOULD_PATTERN = /should/i;

const ANNOTATION_LINE_PATTERN = /^\s*(@|\[)/;

const A_STRING_QUOTE_PATTERN = /["'`]/;

const SINGLE_LETTER_PATTERN = /^[a-z]$/;

const LETTERS_OF_A_LOOP_INDEX = new Set(["i", "j"]);

const NOTE_OF_WORK_LEFT_UNDONE_PATTERN = /^(TODO|FIXME)\b/;

const A_TICKET_REFERENCE_PATTERN = /\d|:\/\//;

const ANNOTATION_LINES_LOOKED_AT = 4;

const isAWholeTestMethod = judged => judged.isTest
  && judged.scale === Scale.METHOD
  && judged.isChangedInItsCode
  && judged.testRole !== TestRole.HELPER
  && judged.testRole !== TestRole.HOOK;

const escapeTheName = name => name.replace(/[$]/g, "\\$");

const findTheHeadLine = judged => {
  const namedWithItsParenthesis = new RegExp(`(?<![\\w$])${escapeTheName(judged.name)}\\s*\\(`);
  return judged.listOwnLines().find(ownLine => ownLine.line >= (judged.place.fromLine ?? 0) && namedWithItsParenthesis.test(ownLine.text)) || null;
};

const listAnnotationLinesAbove = (judged, head) => {
  const linesAbove = judged.listOwnLines().filter(ownLine => ownLine.line < head.line && ownLine.line >= head.line - ANNOTATION_LINES_LOOKED_AT).reverse();
  const annotations = [];
  for (const lineAbove of linesAbove) {
    if (!ANNOTATION_LINE_PATTERN.test(lineAbove.text)) break;
    annotations.push(lineAbove);
  }
  return annotations;
};

const isNamedByAnAnnotation = (judged, head) => listAnnotationLinesAbove(judged, head).some(annotationLine => A_STRING_QUOTE_PATTERN.test(annotationLine.text));

export function findTheTestNameWithNoShould(judged) {
  if (!isAWholeTestMethod(judged) || !ONE_WORD_NAME_PATTERN.test(judged.name) || THE_WORD_SHOULD_PATTERN.test(judged.name)) return null;
  const head = findTheHeadLine(judged);
  if (!head || isNamedByAnAnnotation(judged, head)) return null;
  return { path: judged.path, line: head.line, text: head.text.trim() };
}

const isAChangedProductionValue = judged => !judged.isTest
  && judged.scale === Scale.VARIABLE
  && judged.changeWord !== ChangeWord.REFERENCE
  && !judged.isAGroupOfFields;

const isWithinTheSpan = ({ place: { fromLine, toLine = fromLine } }, ownLine) => fromLine === undefined || (ownLine.line >= fromLine && ownLine.line <= toLine);

const findTheDeclarationLine = judged => {
  const declared = new RegExp(`(?<![\\w$.])${escapeTheName(judged.name)}\\s*(?:(?::=|=)(?!=)|;|,|\\)|:(?!:))`);
  return judged.listOwnLines().find(ownLine => isWithinTheSpan(judged, ownLine) && declared.test(ownLine.text)) || null;
};

export function findTheSingleLetterName(judged) {
  if (!isAChangedProductionValue(judged) || !SINGLE_LETTER_PATTERN.test(judged.name) || LETTERS_OF_A_LOOP_INDEX.has(judged.name)) return null;
  const declaration = findTheDeclarationLine(judged);
  return declaration ? { path: judged.path, line: declaration.line, text: declaration.text.trim() } : null;
}

export const isAnUntrackedNoteOfWork = text => NOTE_OF_WORK_LEFT_UNDONE_PATTERN.test(String(text).trim()) && !A_TICKET_REFERENCE_PATTERN.test(String(text));

const isAPhaseCommentInProductionCode = (judged, comment) => !judged.isTest && holdsTheRole(comment, "namesOnlyAPhase");

const isANoteOfWorkInProductionCode = (judged, comment) => !judged.isTest && isAnUntrackedNoteOfWork(comment.text);

const isACommentTheScriptSettles = (judged, comment) => isAPhaseCommentInProductionCode(judged, comment) || isANoteOfWorkInProductionCode(judged, comment);

export const listCommentsTheJudgeReads = judged => judged.listItems(COMMENTS_WITH_THE_CODE_BELOW, "comment").filter(comment => !isACommentTheScriptSettles(judged, comment));

const placeTheComment = (judged, comment) => {
  const shown = judged.listOwnLines().find(ownLine => ownLine.line === comment.place.fromLine);
  return { path: judged.path, line: comment.place.fromLine, text: shown ? shown.text.trim() : comment.text, comment: comment.text };
};

export const listPhaseCommentsInProductionCode = judged => judged.listItems(COMMENTS_WITH_THE_CODE_BELOW, "comment")
  .filter(comment => isAPhaseCommentInProductionCode(judged, comment))
  .map(comment => placeTheComment(judged, comment));

export const listNotesOfWorkWithNoTicket = judged => judged.listItems(COMMENTS_WITH_THE_CODE_BELOW, "comment")
  .filter(comment => isANoteOfWorkInProductionCode(judged, comment))
  .map(comment => placeTheComment(judged, comment));

const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__", "init"]);

const MOST_PARAMETERS_STORED = 3;

const RECEIVER_PARAMETERS = new Set(["self"]);

const NOTHING_BETWEEN_THE_HEAD_AND_THE_BRACE_PATTERN = /^\s*(?:throws\s+[\w$.,\s]+)?$/;

const NOTHING_BETWEEN_THE_HEAD_AND_THE_COLON_PATTERN = /^\s*(?:->\s*None\s*)?$/;

const STORED_PARAMETER_PATTERN = /^(?:this\.|self\.)?_?([\w$]+)\s*=\s*([\w$]+)\s*;?$/;

const isNamedAsAConstructor = judged => judged.scale === Scale.METHOD && (CONSTRUCTOR_NAMES.has(judged.name) || (Boolean(judged.enclosingName) && judged.name === judged.enclosingName));

const isAConstructor = judged => !judged.isTest && isNamedAsAConstructor(judged);

const readTheParameterName = parameterText => {
  const withoutDefault = parameterText.split("=")[0];
  const beforeItsType = withoutDefault.includes(":") ? withoutDefault.split(":")[0] : withoutDefault;
  return (beforeItsType.trim().match(/([A-Za-z_$][\w$]*)$/) || [])[1] || "";
};

const readTheBodyOfBraces = after => {
  const opened = after.indexOf("{");
  const closed = after.lastIndexOf("}");
  if (opened < 0 || closed < opened || !NOTHING_BETWEEN_THE_HEAD_AND_THE_BRACE_PATTERN.test(after.slice(0, opened))) return null;
  return after.slice(opened + 1, closed);
};

const readTheIndentedBody = after => {
  const colon = after.indexOf(":");
  if (colon < 0 || !NOTHING_BETWEEN_THE_HEAD_AND_THE_COLON_PATTERN.test(after.slice(0, colon))) return null;
  return after.slice(colon + 1);
};

const readTheParametersAndStatements = (judged, head) => {
  const text = judged.listOwnLines().filter(ownLine => ownLine.line >= head.line && isWithinTheSpan(judged, ownLine)).map(ownLine => ownLine.text).join("\n");
  const opened = text.indexOf("(");
  const closed = opened < 0 ? -1 : findClosingParenthesis(text, opened, ONLY_PARENTHESES);
  if (closed < 0) return null;
  const inside = text.slice(opened + 1, closed).trim();
  const parameters = (inside ? splitAtTopLevelCommas(inside) : []).map(readTheParameterName).filter(name => !RECEIVER_PARAMETERS.has(name));
  const after = text.slice(closed + 1);
  const body = readTheBodyOfBraces(after) ?? readTheIndentedBody(after);
  return body === null ? null : { parameters, statements: body.split(/[\n;]/).map(statement => statement.trim()).filter(Boolean) };
};

const storesAParameter = parameters => statement => {
  const stored = STORED_PARAMETER_PATTERN.exec(statement);
  return Boolean(stored) && parameters.includes(stored[2]);
};

const readTheMethod = judged => {
  const head = findTheHeadLine(judged);
  return head ? readTheParametersAndStatements(judged, head) : null;
};

export function onlyStoresItsParameters(judged) {
  if (!isAConstructor(judged)) return false;
  const constructor = readTheMethod(judged);
  return Boolean(constructor)
    && constructor.parameters.length <= MOST_PARAMETERS_STORED
    && constructor.statements.every(storesAParameter(constructor.parameters));
}

export const RELATING_WORD_POSITIONS = Object.freeze({ FIRST: "first", LAST: "last" });

const RELATING_WORDS_THAT_LEAD = new Set(["to", "from", "of", "as", "into", "for", "by", "on", "in", "at"]);

const RELATING_WORDS_THAT_END = new Set([
  "to", "from", "of", "as", "into", "for", "by", "with", "on", "in", "at",
  "about", "above", "across", "after", "against", "before", "below", "between", "during", "over", "since", "through", "under", "until", "within", "without",
  "up", "out", "off", "down", "back",
]);

export const NAMES_A_LANGUAGE_FIXES = new Set([
  "toString", "ToString", "toLocaleString", "toJSON", "valueOf", "compareTo", "CompareTo",
  "to_s", "to_str", "to_a", "to_ary", "to_h", "to_hash", "to_i", "to_int", "to_f", "to_sym", "to_proc",
  "to_string", "to_owned", "as_ref", "as_mut", "from_str", "from_iter", "try_from", "try_into",
]);

const OVERRIDE_ANNOTATION_PATTERN = /@override\b/i;

const OVERRIDE_KEYWORD_PATTERN = /(?<![\w$.])override\b/;

const TRAIT_IMPLEMENTATION_HEAD_PATTERN = /^\s*(?:unsafe\s+)?impl\b[^{]*\sfor\s/;

const BUILDER_TYPE_NAME_PATTERN = /Builder$/;

const THE_WORD_BUILDER = "builder";

const RETURNED_FIELD_PATTERN = /^return\s+(?:(?:this|self)\.|@)?_?([\w$]+)$/;

const TYPE_HEADS_SECTION = "typeHeads";

const isAMethodTheMethodJudgeNames = judged => judged.scale === Scale.METHOD
  && judged.changeWord !== ChangeWord.REFERENCE
  && judged.changeWord !== ChangeWord.REMOVED
  && (!judged.isTest || judged.testRole === TestRole.HELPER);

export const findTheRelatingWord = words => {
  if (RELATING_WORDS_THAT_LEAD.has(words[0])) return { word: words[0], position: RELATING_WORD_POSITIONS.FIRST };
  const last = words[words.length - 1];
  if (words.length > 1 && RELATING_WORDS_THAT_END.has(last)) return { word: last, position: RELATING_WORD_POSITIONS.LAST };
  return null;
};

const isMarkedAsAnOverride = (judged, head) => OVERRIDE_KEYWORD_PATTERN.test(head.text)
  || listAnnotationLinesAbove(judged, head).some(annotationLine => OVERRIDE_ANNOTATION_PATTERN.test(annotationLine.text));

const findTheTypeHeadAbove = (judged, head) => judged.listLinesOfTheSection(TYPE_HEADS_SECTION)
  .filter(({ line }) => line < head.line)
  .map(({ text }) => text)
  .pop() || "";

const isDeclaredInATraitImplementation = (judged, head) => TRAIT_IMPLEMENTATION_HEAD_PATTERN.test(findTheTypeHeadAbove(judged, head));

const isABuilderStepOrStart = (judged, words) => BUILDER_TYPE_NAME_PATTERN.test(judged.enclosingName || "") || words[words.length - 1] === THE_WORD_BUILDER;

const ACCESSOR_PREFIXES = ["get", "is"];

const capitalizeTheFirstLetter = name => name.charAt(0).toUpperCase() + name.slice(1);

const listTheNamesOfAReadOf = fieldName => [fieldName, ...ACCESSOR_PREFIXES.map(prefix => `${prefix}${capitalizeTheFirstLetter(fieldName)}`)];

const isAReadOfItsOwnField = judged => {
  const method = readTheMethod(judged);
  if (!method || method.parameters.length || method.statements.length !== 1) return false;
  const returned = RETURNED_FIELD_PATTERN.exec(method.statements[0]);
  return Boolean(returned) && listTheNamesOfAReadOf(returned[1]).includes(judged.name);
};

const isNamedByTheLanguageOrAFramework = (judged, head) => NAMES_A_LANGUAGE_FIXES.has(judged.name)
  || isNamedAsAConstructor(judged)
  || isMarkedAsAnOverride(judged, head)
  || isDeclaredInATraitImplementation(judged, head);

// The form settles less than the rules entry on method names of the method judge, in 2 accepted ways, each of which leaves the name to that judge: it skips every override, also one of a project's own type; and it skips every method whose body is only the return of 1 of its fields and whose name is exactly that field's name, or get or is and that name, also where the type does more than carry data; a getter that computes, or whose name differs from its field, is still raised. A name that starts with with also stays with that judge, because only the body shows a copy with 1 field changed.
export function findTheMethodNameWithARelatingWord(judged) {
  if (!isAMethodTheMethodJudgeNames(judged)) return null;
  const words = splitNameWords(judged.name);
  const relating = findTheRelatingWord(words);
  if (!relating || isABuilderStepOrStart(judged, words)) return null;
  const head = findTheHeadLine(judged);
  if (!head || isNamedByTheLanguageOrAFramework(judged, head) || isAReadOfItsOwnField(judged)) return null;
  return { path: judged.path, line: head.line, text: head.text.trim(), ...relating };
}
