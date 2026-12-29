import { NotReadReason, readStatedText } from "./DiagramLines.mjs";
import { ArrowKind } from "./DiagramModel.mjs";

const MACRO_PATTERN = /^([A-Za-z_]\w*)\s*\((.*)\)\s*(\{)?\s*(\})?$/;

const ARGUMENT_PATTERN = /\s*(?:\$(\w+)\s*=\s*)?("[^"]*"|[^,"]*?)\s*(,|$)/y;

const ELEMENT_PATTERN = /^(Person|(?:System|Container|Component)(?:Db|Queue)?)(?:_Ext)?$/;

const DATA_STORE_PATTERN = /(?:Db|Queue)(?:_Ext)?$/;

const BOUNDARY_PATTERN = /^(?:Boundary|(?:Enterprise|System|Container)_Boundary)$/;

const DEPLOYMENT_NODE_PATTERN = /^(?:Deployment_Node|Node(?:_[LR])?)$/;

const BOUNDARY_END_MACRO = "Boundary_End";

const RELATION_PATTERN = /^(Bi)?Rel(Index)?(?:_(?:U|Up|D|Down|L|Left|R|Right|Neighbor|(Back)|(Back)_Neighbor))?$/;

const LAYOUT_PATTERN = /^(?:Lay_\w+|Update\w+|Add\w+|SHOW_\w+|HIDE_\w+|LAYOUT_\w+|SET_\w+|increment|setIndex)$/;

const C4_REASON = "element of a C4 diagram";

const C4_BOUNDARY_REASON = "boundary of a C4 diagram";

function splitArguments(text) {
  const values = [];
  ARGUMENT_PATTERN.lastIndex = 0;
  let separator = ",";
  while (separator === ",") {
    const argument = ARGUMENT_PATTERN.exec(text);
    if (argument === null) return undefined;
    const [, parameter, value] = argument;
    values.push({ parameter, value });
    separator = argument[3];
  }
  return values;
}

function nameArguments(values, parameters) {
  const positionalEntries = values.filter(({ parameter }) => parameter === undefined).map(({ value }, index) => [parameters[index], value]);
  const namedEntries = values.filter(({ parameter }) => parameter !== undefined).map(({ parameter, value }) => [parameter, value]);
  return Object.fromEntries([...positionalEntries, ...namedEntries]);
}

function createBox(macro, values, parameters, line, reason) {
  const { alias, label, techn, type, descr } = nameArguments(values, parameters);
  if (readStatedText(alias, line) === undefined) return undefined;
  return {
    alias: readStatedText(alias, line),
    label: readStatedText(label, line),
    sourceWord: readStatedText(macro, line),
    visiblePart: readStatedText(descr, line),
    limits: [readStatedText(techn ?? type, line)].filter(limit => limit !== undefined),
    reason,
    isDataStore: DATA_STORE_PATTERN.test(macro),
  };
}

function addElement(macro, values, line, model) {
  const isSystemOrPerson = /^(?:Person|System)/.test(macro);
  const parameters = isSystemOrPerson ? ["alias", "label", "descr"] : ["alias", "label", "techn", "descr"];
  const box = createBox(macro, values, parameters, line, C4_REASON);
  if (box === undefined) return false;
  model.addBox(box);
  return true;
}

function addC4Boundary({ macro, values, parameters, opening, closing }, line, model) {
  const box = createBox(macro, values, parameters, line, C4_BOUNDARY_REASON);
  if (box === undefined) return false;
  const key = model.addBox(box);
  if (opening === undefined) model.awaitTheBraceOf(key);
  else if (closing === undefined) model.openBoundaryOfTheBox(key);
  return true;
}

function addRelations([, isBothWays, isIndexed, isBack, isBackNeighbor], values, line, model) {
  const parameters = ["from", "to", "label", "techn"];
  const { from, to, label, techn } = nameArguments(values, isIndexed ? ["index", ...parameters] : parameters);
  const left = readStatedText(from, line);
  const right = readStatedText(to, line);
  if (left === undefined || right === undefined) return false;
  const isDrawnBackwards = isBack !== undefined || isBackNeighbor !== undefined;
  const [start, end] = isDrawnBackwards ? [right, left] : [left, right];
  const arrow = { words: readStatedText(label, line), line, kind: ArrowKind.OPEN, reason: C4_REASON };
  model.addArrow({ ...arrow, from: start, to: end });
  if (isBothWays) model.addArrow({ ...arrow, from: end, to: start });
  if (readStatedText(techn, line) !== undefined) model.addUnreadLine(line.number, NotReadReason.TECHNOLOGY_OF_A_RELATION);
  return true;
}

export function readC4Line(line, model) {
  if (line.text === "{") return model.openTheAwaitingBoundary();
  model.awaitTheBraceOf(undefined);
  if (line.text === "}") return model.closeBoundary();
  const call = MACRO_PATTERN.exec(line.text);
  if (call === null) return false;
  const [, macro, argumentText, opening, closing] = call;
  if (macro === BOUNDARY_END_MACRO) {
    model.addUnreadLine(line.number, NotReadReason.END_WITH_NO_BRACES);
    return true;
  }
  if (LAYOUT_PATTERN.test(macro)) return true;
  const values = splitArguments(argumentText);
  if (values === undefined) return false;
  if (BOUNDARY_PATTERN.test(macro)) return addC4Boundary({ macro, values, parameters: ["alias", "label", "type"], opening, closing }, line, model);
  if (DEPLOYMENT_NODE_PATTERN.test(macro)) return addC4Boundary({ macro, values, parameters: ["alias", "label", "type", "descr"], opening, closing }, line, model);
  if (opening !== undefined && closing === undefined) return false;
  if (ELEMENT_PATTERN.test(macro)) return addElement(macro, values, line, model);
  const relation = RELATION_PATTERN.exec(macro);
  return relation !== null && addRelations(relation, values, line, model);
}
