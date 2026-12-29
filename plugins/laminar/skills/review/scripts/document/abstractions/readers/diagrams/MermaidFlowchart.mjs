import { NotReadReason, readStatedText } from "./DiagramLines.mjs";

const NODE_ID_PATTERN = /\s*([\p{L}\p{N}_]+(?:[-.][\p{L}\p{N}_]+)*)/uy;

const NODE_SETTINGS_PATTERN = /@\{([^}]*)\}/y;

const NODE_CLASS_PATTERN = /:::[\w-]+/y;

const PLAIN_LINK_PATTERN = /\s*(?:[\w-]+@)?[<ox]?(?:-{2,}[>ox]|-{3,}|={2,}[>ox]|={3,}|-\.+-[>ox]?|~{3,})(?:\s*\|([^|]*)\|)?/y;

const TEXT_LINK_PATTERN = /\s*(?:[\w-]+@)?[<ox]?(?:--|==|-\.)(?![->=.])\s*(.+?)\s*(?:-{2,}[->ox]|={2,}[=>ox]|\.+-[>ox]?)/y;

const MORE_NODES_PATTERN = /\s*&/y;

const STATEMENT_END_PATTERN = /\s*;/y;

const SUBGRAPH_PATTERN = /^subgraph(?:\s+(.+?))?;?$/;

const TITLED_SUBGRAPH_PATTERN = /^([^\s[]+)\s*\[(.*)\]$/;

const GROUP_END_PATTERN = /^end;?$/;

const STYLE_CLASS_PATTERN = /^class\s+\w[\w-]*(?:\s*,\s*\w[\w-]*)*\s+\w[\w-]*\s*;?$/;

export const LABEL_SECTIONS = Object.freeze([
  { start: /^(?!%%)[^"]*(?:"[^"]*"[^"]*)*"[^"]*$/, end: /"/, reason: NotReadReason.LABEL_OVER_SEVERAL_LINES, groupStart: SUBGRAPH_PATTERN },
  { start: /^(?!%%)[^"]*(?:"[^"]*"[^"]*)*(?:\[[^\]"]*|\([^)"]*|\{[^}"]*)$/, end: /[\])}]/, reason: NotReadReason.LABEL_OVER_SEVERAL_LINES, groupStart: SUBGRAPH_PATTERN },
]);

const LINK_WORDS_AT_THE_END_PATTERN = /\|[^|]*\|$/;

const LINK_START_WITH_A_HEAD_PATTERN = /^\s*(?:[\w-]+@)?</;

const NodeForm = Object.freeze({
  THING: "thing",
  DATA_STORE: "data store",
  CONDITION: "condition",
});

const SHAPES = Object.freeze([
  { opening: "(((", closings: [")))"] },
  { opening: "([", closings: ["])"] },
  { opening: "[[", closings: ["]]"] },
  { opening: "[(", closings: [")]"], form: NodeForm.DATA_STORE },
  { opening: "((", closings: ["))"] },
  { opening: "{{", closings: ["}}"] },
  { opening: "[/", closings: ["/]", "\\]"] },
  { opening: "[\\", closings: ["\\]", "/]"] },
  { opening: "[", closings: ["]"] },
  { opening: "(", closings: [")"] },
  { opening: "{", closings: ["}"], form: NodeForm.CONDITION },
  { opening: ">", closings: ["]"] },
]);

const DATA_STORE_SHAPE_NAMES = /^(?:cyl|cylinder|db|database|das|h-cyl|horizontal-cylinder|lin-cyl|disk)$/;

const CONDITION_SHAPE_NAMES = /^(?:diam|diamond|decision|question)$/;

const FLOWCHART_REASON = "box of a flowchart";

const removeLabelMarks = label => label.trim().replace(/^"(.*)"$/, "$1").replace(/^`(.*)`$/, "$1");

function findNodeFormOfTheShapeName(shapeName) {
  if (DATA_STORE_SHAPE_NAMES.test(shapeName)) return NodeForm.DATA_STORE;
  return CONDITION_SHAPE_NAMES.test(shapeName) ? NodeForm.CONDITION : NodeForm.THING;
}

class FlowchartScanner {
  constructor(text) {
    this.text = text;
    this.position = 0;
  }

  takeMatch(pattern) {
    pattern.lastIndex = this.position;
    const match = pattern.exec(this.text);
    if (match !== null) this.position = pattern.lastIndex;
    return match;
  }

  isAtTheEnd() {
    return this.text.slice(this.position).trim() === "";
  }

  takeStatements() {
    const statements = [];
    do {
      const statement = this.takeStatement();
      if (statement === undefined) return undefined;
      statements.push(statement);
      if (this.takeMatch(STATEMENT_END_PATTERN) === null && !this.isAtTheEnd()) return undefined;
    } while (!this.isAtTheEnd());
    return statements;
  }

  takeStatement() {
    const firstGroup = this.takeGroup();
    if (firstGroup === undefined) return undefined;
    const statement = { groups: [firstGroup], links: [] };
    for (let link = this.takeLink(); link !== undefined; link = this.takeLink()) {
      const group = this.takeGroup();
      if (group === undefined) return undefined;
      statement.links.push(link);
      statement.groups.push(group);
    }
    return statement;
  }

  takeLink() {
    const link = this.takeMatch(PLAIN_LINK_PATTERN) ?? this.takeMatch(TEXT_LINK_PATTERN);
    if (link === null) return undefined;
    const drawing = link[0].replace(LINK_WORDS_AT_THE_END_PATTERN, "").trimEnd();
    return {
      words: removeLabelMarks(link[1] ?? ""),
      isInvisible: drawing.includes("~~~"),
      pointsLeft: LINK_START_WITH_A_HEAD_PATTERN.test(drawing),
      pointsRight: drawing.endsWith(">"),
    };
  }

  takeGroup() {
    const nodes = [];
    do {
      const node = this.takeNode();
      if (node === undefined) return undefined;
      nodes.push(node);
    } while (this.takeMatch(MORE_NODES_PATTERN) !== null);
    return nodes;
  }

  takeNode() {
    const id = this.takeMatch(NODE_ID_PATTERN);
    if (id === null) return undefined;
    const shape = this.takeShape();
    if (shape === undefined) return undefined;
    this.takeMatch(NODE_CLASS_PATTERN);
    return { alias: id[1], ...shape };
  }

  takeShape() {
    const settings = this.takeMatch(NODE_SETTINGS_PATTERN);
    if (settings !== null) {
      const shapeName = /shape\s*:\s*"?([\w-]+)/.exec(settings[1])?.[1] ?? "";
      return { label: /label\s*:\s*"([^"]*)"/.exec(settings[1])?.[1], form: findNodeFormOfTheShapeName(shapeName) };
    }
    const shape = SHAPES.find(({ opening }) => this.text.startsWith(opening, this.position));
    if (shape === undefined) return { form: NodeForm.THING };
    return this.takeLabelOfTheShape(shape);
  }

  takeLabelOfTheShape({ opening, closings, form = NodeForm.THING }) {
    const labelStart = this.position + opening.length;
    const closingQuote = this.text[labelStart] === "\"" ? this.text.indexOf("\"", labelStart + 1) : -1;
    const searchStart = closingQuote === -1 ? labelStart : closingQuote + 1;
    const ends = closings
      .map(closing => ({ at: this.text.indexOf(closing, searchStart), length: closing.length }))
      .filter(({ at }) => at !== -1)
      .sort((left, right) => left.at - right.at);
    if (ends.length === 0) return undefined;
    const [{ at, length }] = ends;
    this.position = at + length;
    return { label: removeLabelMarks(this.text.slice(labelStart, at)), form };
  }
}

function addNode({ alias, label, form }, line, model) {
  const nodeAlias = readStatedText(alias, line);
  if (form === NodeForm.CONDITION) {
    model.addCondition(nodeAlias);
    model.addUnreadLine(line.number, NotReadReason.CONDITION_BOX);
    return;
  }
  model.addBox({ alias: nodeAlias, label: readStatedText(label, line), reason: FLOWCHART_REASON, isDataStore: form === NodeForm.DATA_STORE });
}

function addStatement({ groups, links }, line, model) {
  for (const node of groups.flat()) addNode(node, line, model);
  for (const [index, { words, isInvisible, ...directions }] of links.entries()) {
    if (isInvisible) continue;
    for (const source of groups[index]) {
      for (const target of groups[index + 1]) {
        model.addDrawnLine({
          left: readStatedText(source.alias, line),
          right: readStatedText(target.alias, line),
          ...directions,
          words: readStatedText(words, line),
          line,
          reason: FLOWCHART_REASON,
        });
      }
    }
  }
}

function openSubgraph(title, line, model) {
  if (title === undefined) {
    model.openFragment();
    return true;
  }
  const titled = TITLED_SUBGRAPH_PATTERN.exec(title);
  const [alias, label] = titled === null ? [title, title] : [titled[1], titled[2]];
  model.openBoundary({
    alias: readStatedText(removeLabelMarks(alias), line),
    label: readStatedText(removeLabelMarks(label), line),
    reason: "group of a flowchart",
  });
  return true;
}

export function readFlowchartLine(line, model) {
  if (GROUP_END_PATTERN.test(line.text)) return model.closeBoundary();
  if (STYLE_CLASS_PATTERN.test(line.text)) return true;
  const subgraph = SUBGRAPH_PATTERN.exec(line.text);
  if (subgraph !== null) return openSubgraph(subgraph[1], line, model);
  const statements = new FlowchartScanner(line.text).takeStatements();
  if (statements === undefined) return false;
  for (const statement of statements) addStatement(statement, line, model);
  return true;
}
