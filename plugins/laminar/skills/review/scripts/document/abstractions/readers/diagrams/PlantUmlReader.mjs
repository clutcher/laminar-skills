import { NotReadReason, createDiagramLines, listLinesOutsideSections, readDiagramLines } from "./DiagramLines.mjs";
import { DiagramModel } from "./DiagramModel.mjs";
import { readC4Line } from "./C4Macros.mjs";
import { readPlantUmlSequenceLine } from "./SequenceLines.mjs";
import { readStateLine } from "./StateLines.mjs";
import { readClassLine } from "./ClassLines.mjs";
import { readComponentLine } from "./PlantUmlComponents.mjs";

const SECTIONS = Object.freeze([
  { start: /^\/'(?!.*'\/)/, end: /'\/$/, standsInAMemberList: true },
  { start: /^skinparam\b.*\{$/, end: /^\}$/, nested: /\{$/ },
  { start: /^<style>$/, end: /^<\/style>$/ },
  { start: /^(?:(?:left|right|center)\s+)?legend(?:\s+(?:top|bottom|left|right|center))*$/, end: /^end\s?legend$/ },
  { start: /^title$/, end: /^end\s?title$/ },
  { start: /^(?:(?:left|right|center)\s+)?header$/, end: /^end\s?header$/ },
  { start: /^(?:(?:left|right|center)\s+)?footer$/, end: /^end\s?footer$/ },
  { start: /^!(?:unquoted\s+|final\s+)*(?:procedure|function)\b(?!.*!return)/, end: /^!end\s?(?:procedure|function)$/, reason: NotReadReason.PREPROCESSOR, standsInAMemberList: true },
  { start: /^!(?:if|ifdef|ifndef)\b/, end: /^!endif$/, reason: NotReadReason.PREPROCESSOR, standsInAMemberList: true },
  { start: /^[rh]?note\s+(?:left|right|top|bottom|over|across|as|on)\b(?![^:]*(?:::[^:]*)*:(?!:))/i, end: /^end\s?[rh]?note$/i, reason: NotReadReason.NOTE },
  { start: /^ref\s+over\b(?![^:]*:)/, end: /^end\s?ref$/, reason: NotReadReason.REFERENCE },
  { start: /^(?:component|node|database|interface|artifact|cloud|queue|rectangle|package|folder|frame|storage|card|file|agent|stack|hexagon|actor)\b.*\[$/, end: /^\]$/, reason: NotReadReason.LONG_DESCRIPTION },
]);

const COMMENT_PATTERN = /^(?:'.*|\/'.*'\/)$/;

const SKIPPED_PATTERN = /^(?:@startuml\b.*|@enduml|'.*|\/'.*'\/|==.*==|\.\.\..*|\|\|.*\|\|?|(?:(?:left|right|center)\s+)?(?:title|header|footer|caption)\s+(?![-<.\s]).*|(?:skinparam|hide|show|remove|scale|autonumber|activate|deactivate|autoactivate|newpage)(?:\s+(?![-<.\s]).*)?|left to right direction|top to bottom direction|!theme\b.*|!pragma\b.*)$/;

const C4_INCLUDE_PATTERN = /^!include(?:url|_once|_many|sub)?\s+.*(?:<C4\/|C4-PlantUML\/|(?:^|[\s/<])C4(?:_\w+)?\.puml)/i;

const INCLUDE_PATTERN = /^!(?:include|import)/;

const C4_MACRO_PATTERN = /^(?:(?:Person|System|Container|Component)(?:Db|Queue)?(?:_Ext)?|(?:Bi)?Rel(?:Index)?(?:_\w+)?|(?:(?:Enterprise|System|Container)_)?Boundary|Deployment_Node|Node(?:_[LR])?)\s*\(/;

const UNSUPPORTED_KIND_PATTERNS = Object.freeze([
  { kind: "activity", pattern: /^(?:start$|stop$|:.*;$|if\s*\(|while\s*\(|repeat$|fork$|partition\b|\|[^|]+\|$)/ },
  { kind: "use case", pattern: /^(?:usecase\b|\([^)]+\))|^(?::[^:]+:)?[^:]*(?:-|\.)>?\s*\([^)]+\)/ },
  { kind: "object", pattern: /^(?:object|map)\s/ },
  { kind: "timing", pattern: /^(?:robust|concise|clock|binary|analog)\s/ },
]);

const CLASS_WORD_PATTERN = /^(?:abstract\s+)?(?:class|enum|abstract|annotation|struct|namespace)\s+(?![-<.:])|^(?:interface|entity)\s.*\{$/;

const KINDS_FROM_THE_SUREST_SIGN = Object.freeze([
  { pattern: /^participant\s+(?![-<])/, readLine: readPlantUmlSequenceLine },
  { pattern: /^state\s+(?![-<:])|^\[\*\]|>\s*\[\*\]/, readLine: readStateLine },
  { pattern: /^(?:component|node|cloud|artifact|rectangle|folder|frame|storage|card|file|agent|stack|hexagon)\s+(?![-<.:])|^\[[^\]]+\]|^\(\)|^(?:database|queue)\s.*\{$/, readLine: readComponentLine },
  { pattern: /^[^:]*(?:<\||\|>|\*--|--\*|(?:\|\||\|o|\}o|\}\|)[-.]|[-.](?:\|\||o\||o\{|\|\{))/, readLine: readClassLine },
  { pattern: /^(?:package|together)\b.*\{$/, readLine: readComponentLine },
  { pattern: /^(?:actor|boundary|control|collections|create)\s|^(?![[(])[^:]*(?:->|<-)[^:]*:/, readLine: readPlantUmlSequenceLine },
]);

const DECLARED_ALIAS_PATTERN = /^(?::[^:]+:)?(?:"[^"]*"|[^":])*\sas\s+([\p{L}\p{N}_.]+)\s*(?:<<.*|#.*|[[{])?$/u;

function findDiagramKind(lines) {
  const texts = listLinesOutsideSections(lines, SECTIONS).map(({ text }) => text).filter(text => !SKIPPED_PATTERN.test(text) && !text.startsWith("!"));
  const holdsALineOf = pattern => texts.some(text => pattern.test(text));
  if (holdsALineOf(CLASS_WORD_PATTERN)) return { readLine: readClassLine };
  if (holdsALineOf(C4_MACRO_PATTERN)) return { readLine: readC4Line };
  const unsupportedKind = UNSUPPORTED_KIND_PATTERNS.find(({ pattern }) => holdsALineOf(pattern));
  if (unsupportedKind !== undefined) return { unsupportedName: unsupportedKind.kind };
  return KINDS_FROM_THE_SUREST_SIGN.find(({ pattern }) => holdsALineOf(pattern)) ?? { readLine: readComponentLine };
}

function findUnsupportedStartWord(lines) {
  const startWord = lines.map(({ text }) => /^@start(\w+)/.exec(text)?.[1]).find(word => word !== undefined);
  return startWord === "uml" ? undefined : startWord;
}

function readPreprocessorLine(line, model) {
  if (C4_INCLUDE_PATTERN.test(line.text)) return true;
  model.addUnreadLine(line.number, INCLUDE_PATTERN.test(line.text) ? NotReadReason.OTHER_FILE : NotReadReason.PREPROCESSOR);
  return true;
}

function readPlantUmlBlock(block) {
  const lines = createDiagramLines(block);
  const model = new DiagramModel(block, { isANameAlsoAnAlias: true });
  const unsupportedStartWord = findUnsupportedStartWord(lines);
  const kind = unsupportedStartWord === undefined ? findDiagramKind(lines) : { unsupportedName: unsupportedStartWord };
  if (kind.unsupportedName !== undefined) {
    for (const { number } of lines) model.addUnreadLine(number, `${NotReadReason.KIND_OF_PLANTUML}: ${kind.unsupportedName}`);
    return model.createReading();
  }
  readDiagramLines(lines, model, {
    sections: SECTIONS,
    readLine: line => {
      if (line.text === "" || COMMENT_PATTERN.test(line.text)) return true;
      if (model.findMemberOwner() === undefined && SKIPPED_PATTERN.test(line.text)) return true;
      if (line.text.startsWith("!")) return readPreprocessorLine(line, model);
      return kind.readLine(line, model);
    },
  });
  for (const { text } of lines) {
    const alias = DECLARED_ALIAS_PATTERN.exec(text)?.[1];
    if (alias !== undefined) model.leaveOutWhereItIsOnlyMentioned(alias);
  }
  return model.createReading();
}

export const PLANTUML_READER = Object.freeze({ formWords: Object.freeze(["plantuml", "puml"]), readBlock: readPlantUmlBlock });
