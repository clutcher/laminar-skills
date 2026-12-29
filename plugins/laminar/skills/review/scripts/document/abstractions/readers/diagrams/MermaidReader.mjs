import { NotReadReason, createDiagramLines, readDiagramLines } from "./DiagramLines.mjs";
import { DiagramModel } from "./DiagramModel.mjs";
import { readC4Line } from "./C4Macros.mjs";
import { readMermaidSequenceLine } from "./SequenceLines.mjs";
import { splitIntoSequenceStatements } from "./SequenceStatements.mjs";
import { readStateLine } from "./StateLines.mjs";
import { CLASS_LABEL_SECTIONS, readClassLine } from "./ClassLines.mjs";
import { LABEL_SECTIONS, readFlowchartLine } from "./MermaidFlowchart.mjs";
import { readEntityLine } from "./MermaidEntities.mjs";

const FRONT_MATTER_MARK = "---";

const COMMENT_PATTERN = /^%%/;

const SKIPPED_PATTERN = /^(?:title|accTitle|accDescr|classDef|style|linkStyle|click|cssClass|direction|autonumber|activate|deactivate|links?|hide)(?!.*\{$)(?=\s+(?![-<=.&|}\s])|\s*:|$)/;

const SECTIONS = Object.freeze([
  { start: /^%%\{(?!.*\}%%)/, end: /\}%%$/, standsInAMemberList: true },
  { start: /^accDescr\s*\{(?!.*\})/, end: /\}$/ },
]);

const NOTE_SECTION = Object.freeze({ start: /^note\s+(?:left|right)\s+of\s+[^\s:]+$/i, end: /^end\s*note$/i, reason: NotReadReason.NOTE });

const BOX_WITH_AN_OPEN_LABEL_PATTERN = /^(?!%%).*?((?<=`)[^`]+|[\p{L}\p{N}_]+(?:[-.][\p{L}\p{N}_]+)*)`?(?:~[^~]*~)?(?:@?|\s+(?=\[))[[({>][[({/\\]*[^\])}"]*(?:"[^"]*)?$/u;

const DIAGRAM_KINDS = Object.freeze([
  { word: /^(?:flowchart(?:-elk)?|graph)$/, labelSections: LABEL_SECTIONS, readLine: readFlowchartLine },
  { word: /^sequenceDiagram$/, splitIntoStatements: splitIntoSequenceStatements, readLine: readMermaidSequenceLine },
  { word: /^stateDiagram(?:-v2)?$/, sections: [NOTE_SECTION], readLine: readStateLine },
  { word: /^classDiagram(?:-v2)?$/, labelSections: CLASS_LABEL_SECTIONS, readLine: readClassLine },
  { word: /^erDiagram$/, readLine: readEntityLine },
  { word: /^C4(?:Context|Container|Component|Dynamic|Deployment)$/, readLine: readC4Line },
]);

function findIndexAfterTheFrontMatter(lines) {
  const startIndex = lines.findIndex(({ text }) => text !== "");
  if (lines[startIndex]?.text !== FRONT_MATTER_MARK) return 0;
  const endIndex = lines.findIndex(({ text }, index) => index > startIndex && text === FRONT_MATTER_MARK);
  return endIndex === -1 ? 0 : endIndex + 1;
}

function findHeaderIndex(lines) {
  const firstIndex = findIndexAfterTheFrontMatter(lines);
  let isInADirective = false;
  return lines.findIndex(({ text }, index) => {
    if (index < firstIndex || text === "") return false;
    if (isInADirective || COMMENT_PATTERN.test(text)) {
      isInADirective = (isInADirective || text.startsWith("%%{")) && !text.endsWith("}%%");
      return false;
    }
    return true;
  });
}

const keepAsOneStatement = line => [line];

function readBody(lines, model, { sections = [], labelSections = [], splitIntoStatements = keepAsOneStatement, readLine: readKindLine }) {
  readDiagramLines(lines.flatMap(splitIntoStatements), model, {
    sections: [...SECTIONS, ...sections, ...labelSections],
    readLine: line => {
      if (line.text === "" || COMMENT_PATTERN.test(line.text)) return true;
      if (model.findMemberOwner() === undefined && SKIPPED_PATTERN.test(line.text)) return true;
      return readKindLine(line, model);
    },
  });
}

function leaveOutBoxesWithAnUnreadLabel(lines, model, { labelSections = [] }) {
  const linesWithAnOpenLabel = lines.filter(({ text }) => labelSections.some(({ start }) => start.test(text)));
  for (const { text } of linesWithAnOpenLabel) {
    const alias = BOX_WITH_AN_OPEN_LABEL_PATTERN.exec(text)?.[1];
    if (alias !== undefined) model.leaveOutWhereItHasNoLabel(alias);
  }
}

function readMermaidBlock(block) {
  const lines = createDiagramLines(block);
  const model = new DiagramModel(block);
  const headerIndex = findHeaderIndex(lines);
  if (headerIndex === -1) {
    for (const { number } of lines) model.addSkippedLine(number);
    return model.createReading();
  }
  for (const { number } of lines.slice(0, headerIndex)) model.addSkippedLine(number);
  const header = lines[headerIndex];
  const [word] = header.text.split(/[\s;]/, 1);
  const kind = DIAGRAM_KINDS.find(candidate => candidate.word.test(word));
  if (kind === undefined) {
    for (const { number } of lines.slice(headerIndex)) model.addUnreadLine(number, `${NotReadReason.KIND_OF_MERMAID}: ${word}`);
    return model.createReading();
  }
  const statementEnd = header.text.indexOf(";");
  const statementOfTheHeader = statementEnd === -1 ? "" : header.text.slice(statementEnd + 1).trim();
  const { splitIntoStatements = keepAsOneStatement } = kind;
  const statements = splitIntoStatements({ text: statementOfTheHeader, number: header.number }).filter(({ text }) => text !== "");
  if (statements.map(statement => kind.readLine(statement, model)).every(isRead => isRead)) model.addSkippedLine(header.number);
  readBody(lines.slice(headerIndex + 1), model, kind);
  leaveOutBoxesWithAnUnreadLabel(lines.slice(headerIndex), model, kind);
  return model.createReading();
}

export const MERMAID_READER = Object.freeze({ formWords: Object.freeze(["mermaid"]), readBlock: readMermaidBlock });
