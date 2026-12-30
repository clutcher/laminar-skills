import { NotReadReason, readStatedText } from "./DiagramLines.mjs";

const DECLARATION_PATTERN = /^state\s+(?:"([^"]*)"\s+as\s+([\p{L}\p{N}_.]+)|([\p{L}\p{N}_.]+)(?:\s+as\s+"([^"]*)")?)\s*(?:<<(\w+)>>|\[\[(\w+)\]\])?\s*(?:#\S+|:::\w+)?\s*(\{)?\s*(\})?$/u;

const STATE_END = String.raw`(\[\*\]|\[H\*?\]|[\p{L}\p{N}_.]+(?:\[H\*?\])?)(?::::\w+)?`;

const TRANSITION_PATTERN = new RegExp(String.raw`^${STATE_END}\s*(<?-+(?:\[[^\]]*\])?(?:up|down|left|right|[udlr](?=-))?-*>?)\s*${STATE_END}\s*(?::(.*))?$`, "u");

const DESCRIPTION_PATTERN = /^([\p{L}\p{N}_.]+)\s*:(?!:)(.+)$/u;

const REGION_SEPARATOR_PATTERN = /^(?:--|\|\|)$/;

const PSEUDO_STATE_WORDS = Object.freeze(["choice", "fork", "join", "start", "end"]);

export const STATE_REASON = "state of a state diagram";

const isAPseudoState = end => end.startsWith("[");

function declareState([, quotedLabel, aliasAfterLabel, alias, labelAfterAlias, stereotype, bracketWord, opening, closing], line, model) {
  const stateAlias = readStatedText(alias ?? aliasAfterLabel, line);
  if (PSEUDO_STATE_WORDS.includes(stereotype ?? bracketWord)) {
    model.addCondition(stateAlias);
    return true;
  }
  const box = { alias: stateAlias, label: readStatedText(quotedLabel ?? labelAfterAlias, line), reason: STATE_REASON };
  if (opening !== undefined && closing === undefined) model.openBoundary(box);
  else model.addBox(box);
  return true;
}

function readTransition([, left, arrow, right, words], line, model) {
  const isDrawnBackwards = arrow.startsWith("<");
  if (isDrawnBackwards === arrow.endsWith(">")) return false;
  const [source, target] = isDrawnBackwards ? [right, left] : [left, right];
  for (const end of [source, target].filter(end => !isAPseudoState(end))) model.mentionBox(readStatedText(end, line), STATE_REASON);
  const limit = readStatedText(words, line);
  if (limit === undefined) return true;
  if (isAPseudoState(source)) model.addUnreadLine(line.number, NotReadReason.WORDS_OF_NO_STATE);
  else model.addLimit(readStatedText(source, line), { ...limit, saysWhenTheStateEnds: true });
  return true;
}

export function readStateLine(line, model) {
  if (line.text === "}") return model.closeBoundary();
  if (REGION_SEPARATOR_PATTERN.test(line.text)) return true;
  if (/^[rh]?note\s+(?![-<:])/i.test(line.text)) {
    model.addUnreadLine(line.number, NotReadReason.NOTE);
    return true;
  }
  const declaration = DECLARATION_PATTERN.exec(line.text);
  if (declaration !== null) return declareState(declaration, line, model);
  const transition = TRANSITION_PATTERN.exec(line.text);
  if (transition !== null) return readTransition(transition, line, model);
  const description = DESCRIPTION_PATTERN.exec(line.text);
  if (description === null) return false;
  model.addDescription(readStatedText(description[1], line), readStatedText(description[2], line), STATE_REASON);
  return true;
}
