import { NotReadReason, listTheStereotypeAsUnread, readStatedText } from "./DiagramLines.mjs";

const DECLARED_NAME = String.raw`("[^"]*"|\[[^\]]*\]|[^\s{"[]+)`;

const LOOK = String.raw`(?:\s*<<[^>]*>>|\s*#\S+)*`;

const DECLARATION_PATTERN = new RegExp(String.raw`^(component|interface|artifact|node|cloud|database|queue|package|rectangle|folder|frame|storage|card|file|agent|stack|hexagon|actor|person|boundary|control|entity|collections)\s+${DECLARED_NAME}${LOOK}(?:\s+as\s+${DECLARED_NAME})?${LOOK}\s*(\{)?\s*(\})?$`);

const BRACKETED_PATTERN = new RegExp(String.raw`^(\[[^\]]+\])${LOOK}(?:\s+as\s+([^\s{]+))?${LOOK}$`);

const SHORT_INTERFACE_PATTERN = new RegExp(String.raw`^\(\)\s+("[^"]*"|[^\s"]+)${LOOK}(?:\s+as\s+([^\s{]+))?${LOOK}$`);

const ARROW_END = String.raw`(\[[^\]]+\]|(?:\(\)\s*)?"[^"]+"|(?:\(\)\s*)?[\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)*)`;

const ARROW = String.raw`((?:<\|?|[o*#+^}](?=[-.]))?[-.]+(?:\[[^\]]*\])?(?:(?:up|down|left|right|le|ri|do|[udlr])(?=[-.]))?[-.]*(?:\|?>|[*#+^{]|o(?![\p{L}\p{N}_]))?)`;

const ARROW_PATTERN = new RegExp(String.raw`^${ARROW_END}\s*(?:"[^"]*"\s*)?${ARROW}\s*(?:"[^"]*"\s*)?${ARROW_END}\s*(?::(.*))?$`, "u");

const LAYOUT_GROUP_PATTERN = /^together\s*\{$/;

const DATA_STORE_WORDS = Object.freeze(["database", "queue"]);

const COMPONENT_REASON = "component of a component diagram";

const NAME_MARKS_PATTERN = /^(?:\(\)\s*)?[["]?|[\]"]$/g;

const readName = (name, line) => readStatedText(name?.replace(NAME_MARKS_PATTERN, ""), line);

const isMarkedName = name => name.startsWith("\"") || name.startsWith("[");

function declareComponent([, word, firstName, secondName, opening, closing], line, model) {
  const isLabelSecond = secondName !== undefined && isMarkedName(secondName);
  const [aliasName, labelName] = secondName === undefined || isLabelSecond ? [firstName, secondName ?? firstName] : [secondName, firstName];
  const isAGroup = opening !== undefined && closing === undefined;
  const box = {
    alias: readName(aliasName, line),
    label: labelName === aliasName ? undefined : readName(labelName, line),
    sourceWord: word === "component" ? undefined : readStatedText(word, line),
    reason: isAGroup ? "group of a component diagram" : COMPONENT_REASON,
    isDataStore: DATA_STORE_WORDS.includes(word),
  };
  if (!isAGroup) model.addBox(box);
  else model.openBoundary(box);
  listTheStereotypeAsUnread(line, model);
  return true;
}

function addShortFormBox(name, alias, line, model) {
  model.addBox({ alias: readName(alias ?? name, line), label: readName(name, line), reason: COMPONENT_REASON });
  listTheStereotypeAsUnread(line, model);
  return true;
}

function readComponentArrow([, leftName, arrow, rightName, words], line, model) {
  model.addDrawnLine({
    left: readName(leftName, line),
    right: readName(rightName, line),
    pointsLeft: arrow.startsWith("<"),
    pointsRight: arrow.endsWith(">"),
    words: readStatedText(words, line),
    line,
    reason: COMPONENT_REASON,
  });
  return true;
}

export function readComponentLine(line, model) {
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
  if (declaration !== null) return declareComponent(declaration, line, model);
  const shortForm = BRACKETED_PATTERN.exec(line.text) ?? SHORT_INTERFACE_PATTERN.exec(line.text);
  if (shortForm !== null) return addShortFormBox(shortForm[1], shortForm[2], line, model);
  const arrow = ARROW_PATTERN.exec(line.text);
  return arrow !== null && readComponentArrow(arrow, line, model);
}
