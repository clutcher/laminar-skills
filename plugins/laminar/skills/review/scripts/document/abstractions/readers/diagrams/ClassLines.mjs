import { NotReadReason, listTheStereotypeAsUnread, readStatedText } from "./DiagramLines.mjs";
import { ArrowKind } from "./DiagramModel.mjs";

const CLASS_NAME = "(\"[^\"]+\"|`[^`]+`|[\\p{L}\\p{N}_]+(?:\\.[\\p{L}\\p{N}_]+)*)(?:~[^~]*~|<[^<>|]*>(?!>))?";

const TYPE_ARGUMENTS = "<(?!<)(?:[^<>{}]|<[^<>{}]*>)+>";

const SUPERTYPE = String.raw`[\p{L}\p{N}_.]+(?:${TYPE_ARGUMENTS})?`;

const DECLARATION_PATTERN = new RegExp(
  String.raw`^(?:abstract\s+(?=class|interface))?(class|interface|enum|abstract|annotation|struct|protocol|exception|entity)\s+${CLASS_NAME}(?:\["([^"]*)"\])?(?:\s+as\s+${CLASS_NAME})?((?:\s*<<[^>]*>>|\s*#\S+|\s*:::\w+|\s+(?:extends|implements)\s+${SUPERTYPE}(?:\s*,\s*${SUPERTYPE})*)*)\s*(\{)?\s*(\})?$`,
  "u",
);

const GROUP_PATTERN = /^(?:namespace|package)\s+("[^"]*"|[^\s{]+)(?:\s+as\s+([^\s{]+))?(?:\s*<<[^>]*>>|\s*#\S+)*\s*\{\s*(\})?$/;

const ANNOTATION_PATTERN = new RegExp(String.raw`^<<([^>]+)>>(?:\s+${CLASS_NAME})?$`, "u");

const RELATION_PATTERN = new RegExp(
  String.raw`^${CLASS_NAME}\s*(?:"[^"]*"\s*)?(<\||<|\*|\|\||\|o|\}o|\}\||o|\}|\+|#|x)?(-+|\.+)(?:\[[^\]]*\]|(?:up|down|left|right|[udlr])(?=[-.]))?[-.]*(\|\||o\||o\{|\|\{|\|>|>|\*|o(?![\p{L}\p{N}_])|\{|\+|#|x(?![\p{L}\p{N}_]))?\s*(?:"[^"]*"\s*)?${CLASS_NAME}\s*(?::(.*))?$`,
  "u",
);

const MEMBER_OF_A_NAMED_CLASS_PATTERN = new RegExp(String.raw`^${CLASS_NAME}\s*:(?!:)(.+)$`, "u");

const METHOD_NAME_PATTERN = /^[^:=(]*?([\p{L}\p{N}_$]+)\s*(?:<[^>]*>|~[^~]*~)?\s*\((?!\s*\d+\s*[,)])/u;

const TYPE_ARGUMENTS_PATTERN = new RegExp(TYPE_ARGUMENTS, "g");

const TYPE_PARAMETER_PATTERN = new RegExp(`(?<!<)${TYPE_ARGUMENTS}(?!>)|~[^~]+~`);

export const CLASS_LABEL_SECTIONS = Object.freeze([{ start: /^class\s+[^"]*\["[^"]*$/, end: /"\](?!.*\{$)|^\}$/, reason: NotReadReason.LABEL_OVER_SEVERAL_LINES }]);

const LAYOUT_GROUP_PATTERN = /^together\s*\{$/;

const SEPARATOR_PATTERN = /^(?:--|\.\.|==|__)/;

const NAME_MARKS_PATTERN = /^[`"]|[`"]$/g;

const CLASS_REASON = "class of a class diagram";

const readClassName = (name, line) => readStatedText(name?.replace(NAME_MARKS_PATTERN, ""), line);

function addMemberOfTheClass(owner, member, line, model) {
  const annotation = ANNOTATION_PATTERN.exec(member);
  if (annotation !== null) {
    model.setSourceWord(owner, readStatedText(annotation[1], line));
    return;
  }
  const method = METHOD_NAME_PATTERN.exec(member);
  const ownerAlias = readStatedText(owner, line);
  if (method === null) model.addLimit(ownerAlias, readStatedText(member, line));
  else model.addMember(ownerAlias, { name: readStatedText(method[1], line), reason: "method of a class diagram" });
}

function readLineOfTheClassBody(owner, line, model) {
  if (line.text === "}") return model.closeBoundary();
  if (!SEPARATOR_PATTERN.test(line.text)) addMemberOfTheClass(owner, line.text, line, model);
  return true;
}

function declareClass([, word, name, bracketLabel, otherName, tail, opening, closing], line, model) {
  const isLabelFirst = name.startsWith("\"") && otherName !== undefined;
  const alias = readClassName(isLabelFirst ? otherName : name, line);
  const label = readClassName(isLabelFirst ? name : (bracketLabel ?? otherName), line);
  const box = { alias, label, sourceWord: readStatedText(word, line), reason: CLASS_REASON };
  model.addBox(box);
  for (const [, supertypes] of tail.replace(TYPE_ARGUMENTS_PATTERN, "").matchAll(/(?:extends|implements)\s+([\p{L}\p{N}_.]+(?:\s*,\s*[\p{L}\p{N}_.]+)*)/gu)) {
    for (const supertype of supertypes.split(",")) {
      model.addArrow({ from: alias, to: readStatedText(supertype, line), line, kind: ArrowKind.DEPENDENCY, reason: CLASS_REASON });
    }
  }
  listTheStereotypeAsUnread(line, model);
  if (TYPE_PARAMETER_PATTERN.test(line.text)) model.addUnreadLine(line.number, NotReadReason.TYPE_PARAMETER);
  if (opening !== undefined && closing === undefined) model.openMemberList(alias);
  return true;
}

function openClassGroup([, name, alias, closing], line, model) {
  model.openBoundary({ alias: readClassName(alias ?? name, line), label: readClassName(name, line), reason: "group of a class diagram" });
  listTheStereotypeAsUnread(line, model);
  if (closing !== undefined) model.closeBoundary();
  return true;
}

const HEADS_THAT_POINT_AT_THE_TARGET = Object.freeze(["<", "<|", ">", "|>"]);

const HEAD_AT_THE_WHOLE = "o";

const COUNT_ENDS = Object.freeze(["||", "|o", "}o", "}|", "o|", "o{", "|{"]);

const COUNT_AT_AN_END_PATTERN = /"[^"]*"\s*(?:<\||<|\*|o|\}|\+|#|x)?(?:-|\.)|(?:-|\.)(?:\|>|>|\*|o|\{|\+|#|x)?\s*"[^"]*"/;

function readClassRelation([relationText, leftName, leftHead, stroke, rightHead, rightName, words], line, model) {
  const hasACountEnd = COUNT_ENDS.includes(leftHead) || COUNT_ENDS.includes(rightHead);
  if (hasACountEnd || COUNT_AT_AN_END_PATTERN.test(relationText)) model.addUnreadLine(line.number, NotReadReason.COUNT_OF_A_RELATION);
  const left = readClassName(leftName, line);
  const right = readClassName(rightName, line);
  const relationWords = readStatedText(words, line);
  if (leftHead === "*" || rightHead === "*") {
    const [whole, part] = leftHead === "*" ? [left, right] : [right, left];
    model.addWhole({ whole, part, line, reason: CLASS_REASON });
    if (relationWords !== undefined) model.addUnreadLine(line.number, NotReadReason.WORDS_OF_A_WHOLE_AND_PART);
    return true;
  }
  const isInheritance = leftHead === "<|" || rightHead === "|>";
  const isADottedArrow = stroke.startsWith(".") && (leftHead === "<" || rightHead === ">");
  const kind = isInheritance || isADottedArrow ? ArrowKind.DEPENDENCY : ArrowKind.ARROW;
  const pointsLeft = HEADS_THAT_POINT_AT_THE_TARGET.includes(leftHead) || rightHead === HEAD_AT_THE_WHOLE;
  const pointsRight = HEADS_THAT_POINT_AT_THE_TARGET.includes(rightHead) || leftHead === HEAD_AT_THE_WHOLE;
  const wordsReadFromTheLeft = hasACountEnd && relationWords !== undefined && !pointsLeft;
  model.addDrawnLine({
    left,
    right,
    pointsLeft,
    pointsRight: pointsRight || wordsReadFromTheLeft,
    words: relationWords,
    line,
    kind,
    reason: CLASS_REASON,
  });
  return true;
}

export function readClassLine(line, model) {
  const owner = model.findMemberOwner();
  if (owner !== undefined) return readLineOfTheClassBody(owner, line, model);
  if (line.text === "}") return model.closeBoundary();
  if (/^note\b/.test(line.text)) {
    model.addUnreadLine(line.number, NotReadReason.NOTE);
    return true;
  }
  if (LAYOUT_GROUP_PATTERN.test(line.text)) {
    model.openFragment();
    return true;
  }
  const declaration = DECLARATION_PATTERN.exec(line.text);
  if (declaration !== null) return declareClass(declaration, line, model);
  const group = GROUP_PATTERN.exec(line.text);
  if (group !== null) return openClassGroup(group, line, model);
  const annotation = ANNOTATION_PATTERN.exec(line.text);
  if (annotation !== null && annotation[2] !== undefined) {
    model.addBox({ alias: readClassName(annotation[2], line), sourceWord: readStatedText(annotation[1], line), reason: CLASS_REASON });
    return true;
  }
  const relation = RELATION_PATTERN.exec(line.text);
  if (relation !== null) return readClassRelation(relation, line, model);
  const member = MEMBER_OF_A_NAMED_CLASS_PATTERN.exec(line.text);
  if (member === null) return false;
  const key = model.mentionBox(readClassName(member[1], line), CLASS_REASON);
  addMemberOfTheClass(key, member[2].trim(), line, model);
  return true;
}
