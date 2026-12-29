import { DeclaredForm } from "../../reading/Reading.mjs";
import { NotReadReason, readStatedText } from "./DiagramLines.mjs";

const ENTITY = String.raw`("[^"]+"|[\p{L}\p{N}_](?:[\p{L}\p{N}_]|-(?!-))*)(?:\[([^\]]*)\])?`;

const RELATION_PATTERN = new RegExp(String.raw`^${ENTITY}\s*(?:\|o|\|\||\}o|\}\|)(?:--|\.\.)(?:o\||\|\||o\{|\|\{)\s*${ENTITY}\s*:\s*(.*)$`, "u");

const DECLARATION_PATTERN = new RegExp(String.raw`^${ENTITY}\s*(\{)?\s*(\})?$`, "u");

const FIELD_PATTERN = /^([\p{L}\p{N}_\-[\]()]+)\s+(\*?[\p{L}\p{N}_\-[\]()]+)(?:\s+((?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*))?(?:\s+"([^"]*)")?$/u;

const FIELDS_ON_THE_ENTITY_LINE_PATTERN = new RegExp(String.raw`^${ENTITY}\s*\{([^{}]+)\}$`, "u");

const FIELD_OF_A_LINE_OF_FIELDS = String.raw`[\p{L}\p{N}_\-[\]()]+\s+\*?[\p{L}\p{N}_\-[\]()]+(?:\s+(?:PK|FK|UK)(?![\p{L}\p{N}_])(?:\s*,\s*(?:PK|FK|UK))*)?(?:\s+"[^"]*")?`;

const LINE_OF_FIELDS_PATTERN = new RegExp(String.raw`^\s*(?:${FIELD_OF_A_LINE_OF_FIELDS}(?:\s+|$))+$`, "u");

const EACH_FIELD_PATTERN = new RegExp(FIELD_OF_A_LINE_OF_FIELDS, "gu");

const ENTITY_REASON = "entity of an entity diagram";

function addEntity(name, label, line, model) {
  const alias = readStatedText(name, line);
  model.addBox({ alias, label: readStatedText(label, line), declaredForm: DeclaredForm.TABLE_OF_A_DATABASE, reason: ENTITY_REASON });
  return alias;
}

function addField(owner, fieldText, line, model) {
  const field = FIELD_PATTERN.exec(fieldText);
  if (field === null) return false;
  const [, type, name, keys, comment] = field;
  model.addMember(owner, {
    name: readStatedText(name, line),
    limits: [type, keys].map(limit => readStatedText(limit, line)).filter(limit => limit !== undefined).map(limit => ({ ...limit, isTheTypeOfAField: true })),
    visiblePart: readStatedText(comment, line),
    isAFieldOfStoredData: true,
    reason: "field of an entity diagram",
  });
  return true;
}

function readFieldLine(ownerName, line, model) {
  if (line.text === "}") return model.closeBoundary();
  return addField(readStatedText(ownerName, line), line.text, line, model);
}

function readEntityWithItsFields(line, model) {
  const [, name, label, fields] = FIELDS_ON_THE_ENTITY_LINE_PATTERN.exec(line.text) ?? [];
  if (fields === undefined || !LINE_OF_FIELDS_PATTERN.test(fields)) return false;
  const alias = addEntity(name, label, line, model);
  for (const [fieldText] of fields.matchAll(EACH_FIELD_PATTERN)) addField(alias, fieldText, line, model);
  return true;
}

export function readEntityLine(line, model) {
  const owner = model.findMemberOwner();
  if (owner !== undefined) return readFieldLine(owner, line, model);
  const relation = RELATION_PATTERN.exec(line.text);
  if (relation !== null) {
    const [, leftName, leftLabel, rightName, rightLabel, words] = relation;
    const from = addEntity(leftName, leftLabel, line, model);
    const to = addEntity(rightName, rightLabel, line, model);
    model.addArrow({ from, to, words: readStatedText(words, line), line, reason: ENTITY_REASON });
    model.addUnreadLine(line.number, NotReadReason.COUNT_OF_A_RELATION);
    return true;
  }
  const declaration = DECLARATION_PATTERN.exec(line.text);
  if (declaration === null) return readEntityWithItsFields(line, model);
  const [, name, label, opening, closing] = declaration;
  const alias = addEntity(name, label, line, model);
  if (opening !== undefined && closing === undefined) model.openMemberList(alias);
  return true;
}
