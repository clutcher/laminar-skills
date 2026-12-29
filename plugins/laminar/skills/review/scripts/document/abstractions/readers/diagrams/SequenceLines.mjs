import { NotReadReason, listTheStereotypeAsUnread, readStatedText } from "./DiagramLines.mjs";

const NO_ARROW_NEXT = String.raw`(?!\s*(?:<{0,2}--?[>x)\\/[]|<{1,2}-))`;

const createKeywordPattern = (words, rest = "") => new RegExp(String.raw`^(?:${words})(?=\s|$)${NO_ARROW_NEXT}${rest}`);

const PARTICIPANT_PATTERN = new RegExp(String.raw`^(?:create\s+)?(participant|actor|boundary|control|entity|database|collections|queue)${NO_ARROW_NEXT}\s+(.+)$`);

const CREATED_PATTERN = /^create\s+(\S+)$/;

const PARTICIPANT_SETTINGS_PATTERN = /@\{([^}]*)\}/;

const QUOTED_NAME_OR_LOOK_PATTERN = /"[^"]*"|\s+order\s+\d+|\s*<<[^>]*>>|\s+#\w+/g;

const ALIASED_PATTERN = /^("[^"]*"|.+?)\s+as\s+(.+)$/;

const DATA_STORE_WORDS = Object.freeze(["database", "queue"]);

const BOX_PATTERN = createKeywordPattern("box", String.raw`(?:\s+(.*))?$`);

const BOX_COLOR_PATTERN = /^(?:(?:transparent|aqua|black|blue|fuchsia|gr[ae]y|green|lime|maroon|navy|olive|orange|pink|purple|red|silver|teal|white|yellow|light(?:blue|green|gr[ae]y|yellow)|(?:rgb|hsl)a?\([^)]*\)|#\w+)(?:\s+|$))+/i;

const FRAGMENT_PATTERN = createKeywordPattern("loop|alt|opt|par|critical|break|group|else|and|option|also", "(.*)$");

const FRAGMENT_PART_PATTERN = createKeywordPattern("else|and|option|also");

const HIGHLIGHT_PATTERN = createKeywordPattern("rect");

const END_PATTERN = /^end(?:\s*(?:box|loop|alt|group|opt|par))?$/;

const LIFE_PATTERN = createKeywordPattern("destroy|activate|deactivate");

const RETURN_PATTERN = createKeywordPattern("return");

const NOTE_PATTERN = createKeywordPattern("[rh]?[Nn]ote");

const REFERENCE_PATTERN = createKeywordPattern("ref");

const ARROW_COLOR_PATTERN = /\[#[^\]]*\]/;

const ARROW_HEAD = String.raw`(?:>>o?(?=\s)|>>|>[ox](?=\s)|>|x|\)|\\\\?|\/\/?)`;

const ARROW = String.raw`((?:<<|<)--?${ARROW_HEAD}?|--?${ARROW_HEAD})`;

const MESSAGE_PATTERN = new RegExp(String.raw`^(.+?)\s*${ARROW}\s*(?:\(\)\s*)?[+-]?(.+?)(?:\s*(?:\+\+|--|\*\*|!!)(?:\s*#\w+)?)*\s*(?::(.*))?$`);

const ARROW_INSIDE_A_NAME_PATTERN = /--|->|<-|-\)|>>/;

const OUTSIDE_PATTERN = /^[\[\]?]|[\[\]?]$/;

const PARTICIPANT_REASON = "participant of a sequence diagram";

const TITLE_PATTERN = /^(?:title|accTitle|accDescr)(?=[\s:]|$)/;

const PATTERNS_OF_A_WRITTEN_TEXT = Object.freeze([TITLE_PATTERN, BOX_PATTERN, FRAGMENT_PATTERN, NOTE_PATTERN]);

const isQuoted = name => name.startsWith("\"");

const matchMessage = text => MESSAGE_PATTERN.exec(text.replace(ARROW_COLOR_PATTERN, ""));

export const isASequenceMessage = text => matchMessage(text) !== null;

export const endsAPartOfTheSequence = text => END_PATTERN.test(text);

export const holdsTextOfTheWriter = text => PATTERNS_OF_A_WRITTEN_TEXT.some(pattern => pattern.test(text)) || matchMessage(text)?.[4] !== undefined;

function readMermaidDeclaration(declaration) {
  const settings = PARTICIPANT_SETTINGS_PATTERN.exec(declaration)?.[1] ?? "";
  const type = /"type"\s*:\s*"(\w+)"/.exec(settings)?.[1];
  const settingsLabel = /"alias"\s*:\s*"([^"]*)"/.exec(settings)?.[1];
  const names = declaration.replace(PARTICIPANT_SETTINGS_PATTERN, "").trim();
  const [, first, second] = ALIASED_PATTERN.exec(names) ?? [];
  if (first === undefined) return { alias: names, label: settingsLabel, type };
  return isQuoted(first) ? { alias: second, label: first, type } : { alias: first, label: second, type };
}

function readPlantUmlDeclaration(declaration) {
  const names = declaration.replace(QUOTED_NAME_OR_LOOK_PATTERN, match => (isQuoted(match) ? match : "")).trim();
  const [, first, second] = ALIASED_PATTERN.exec(names) ?? [];
  if (first === undefined) return { alias: names };
  return isQuoted(second) ? { alias: first, label: second } : { alias: second, label: first };
}

function addParticipant(word, { alias, label, type }, line, model) {
  const kindWord = type ?? (word === "participant" ? undefined : word);
  model.addBox({
    alias: readStatedText(alias, line),
    label: readStatedText(label, line),
    sourceWord: readStatedText(kindWord, line),
    reason: PARTICIPANT_REASON,
    isDataStore: DATA_STORE_WORDS.includes(kindWord),
  });
  return true;
}

function openParticipantBox(title, line, model) {
  const quotedTitle = /^"([^"]*)"/.exec(title)?.[1];
  const label = readStatedText(quotedTitle ?? title.replace(BOX_COLOR_PATTERN, ""), line);
  if (label === undefined) model.openFragment();
  else model.openBoundary({ alias: label, reason: "group of a sequence diagram" });
  return true;
}

function readFragment(line, condition, model) {
  const [word] = line.text.split(/\s/, 1);
  const branch = { word, text: condition.trim() || undefined, line: line.number };
  if (FRAGMENT_PART_PATTERN.test(line.text)) return model.replaceBranch(branch);
  model.openFragment(branch);
  return true;
}

function readMessage(line, model) {
  const messageMatch = matchMessage(line.text);
  if (messageMatch === null) return false;
  const [, left, arrow, right, words] = messageMatch;
  if ([left, right].some(name => ARROW_INSIDE_A_NAME_PATTERN.test(name))) return false;
  if (OUTSIDE_PATTERN.test(left) || OUTSIDE_PATTERN.test(right)) {
    model.addUnreadLine(line.number, NotReadReason.OUTSIDE_THE_DIAGRAM);
    return true;
  }
  const leftEnd = readStatedText(left, line);
  const rightEnd = readStatedText(right, line);
  const message = { words: readStatedText(words, line), line, reason: PARTICIPANT_REASON };
  const addMessageOfTheArrow = ends => (arrow.includes("--") ? model.addDashedMessage({ ...message, ...ends }) : model.addMessage({ ...message, ...ends }));
  if (!arrow.endsWith("-")) addMessageOfTheArrow({ from: leftEnd, to: rightEnd });
  if (arrow.startsWith("<")) addMessageOfTheArrow({ from: rightEnd, to: leftEnd });
  return true;
}

function readSequenceLine(line, model, readDeclaration) {
  const participant = PARTICIPANT_PATTERN.exec(line.text);
  if (participant !== null) return addParticipant(participant[1], readDeclaration(participant[2]), line, model);
  const created = CREATED_PATTERN.exec(line.text);
  if (created !== null) return addParticipant("participant", { alias: created[1] }, line, model);
  const box = BOX_PATTERN.exec(line.text);
  if (box !== null) return openParticipantBox(box[1] ?? "", line, model);
  if (END_PATTERN.test(line.text)) return model.closeBoundary();
  if (LIFE_PATTERN.test(line.text)) return true;
  if (RETURN_PATTERN.test(line.text)) {
    model.addReturnOfTheLatestCall(line);
    return true;
  }
  if (HIGHLIGHT_PATTERN.test(line.text)) {
    model.openFragment();
    return true;
  }
  if (NOTE_PATTERN.test(line.text)) {
    model.addUnreadLine(line.number, NotReadReason.NOTE);
    return true;
  }
  if (REFERENCE_PATTERN.test(line.text)) {
    model.addUnreadLine(line.number, NotReadReason.REFERENCE);
    return true;
  }
  const fragment = FRAGMENT_PATTERN.exec(line.text);
  if (fragment !== null) return readFragment(line, fragment[1], model);
  return readMessage(line, model);
}

export const readMermaidSequenceLine = (line, model) => readSequenceLine(line, model, readMermaidDeclaration);

export function readPlantUmlSequenceLine(line, model) {
  if (PARTICIPANT_PATTERN.test(line.text)) listTheStereotypeAsUnread(line, model);
  return readSequenceLine(line, model, readPlantUmlDeclaration);
}
