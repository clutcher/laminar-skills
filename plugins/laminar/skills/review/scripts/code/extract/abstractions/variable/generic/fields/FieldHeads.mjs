import { countBraces, readCodeOfLine, measureHeadIndent } from "../../../../../inputs/source/SourceText.mjs";
import { findHeadsEnclosedBy, readEnclosingHeadOrder } from "../../../../finders/AbstractionFinder.mjs";
import { Scale } from "../../../../../graph/abstractions/Scale.mjs";
import { listDeclarationHeads } from "../../../../../inputs/source/declarations/SourceHeads.mjs";
import { ASSIGNING_EQUALS_SIGN_PATTERN_SOURCE } from "../../../../../inputs/source/text/PatternText.mjs";

const MEMBER_DEPTH_OF_A_TYPE = 1;

const FILE_DEPTH = 0;

const ASSIGNED_VALUE_PATTERN = new RegExp(`[^=!<>]${ASSIGNING_EQUALS_SIGN_PATTERN_SOURCE}`);

const fieldsBySourceMap = new WeakMap();

const findEndsOfTheBlocksHoldingMembersOfTheEnclosingType = source => new Set(listDeclarationHeads(source)
  .filter(head => head.holdsMembersOfTheEnclosingType)
  .map(head => source.blockEndAt(head.line))
  .filter(Boolean));

const findLinesOpeningABlockOfMembersOfTheEnclosingType = source => new Set(listDeclarationHeads(source)
  .filter(head => head.holdsMembersOfTheEnclosingType && source.blockEndAt(head.line))
  .map(head => head.line));

function findLinesAtDepth(source, from, to, depth) {
  const found = [];
  const openingLines = findLinesOpeningABlockOfMembersOfTheEnclosingType(source);
  const endLines = findEndsOfTheBlocksHoldingMembersOfTheEnclosingType(source);
  let at = FILE_DEPTH;
  for (let line = from; line <= to; line++) {
    const text = String(source.lines[line - 1] ?? "");
    if (at === depth && !(depth > FILE_DEPTH && line === from)) found.push({ line, text });
    const braces = countBraces(text);
    at += braces.opened - braces.closed;
    if (openingLines.has(line) && line !== from) at--;
    if (endLines.has(line) && line !== to) at++;
  }
  return found;
}

const readSpanOfTheEnclosingHead = (enclosingAbstraction, source) => (enclosingAbstraction
  ? { from: enclosingAbstraction.line, to: source.blockEndAt(enclosingAbstraction.line) || source.lastLine, depth: MEMBER_DEPTH_OF_A_TYPE }
  : { from: 1, to: source.lastLine, depth: FILE_DEPTH });

function getOrAddFieldsOfTheSource(source) {
  if (!fieldsBySourceMap.has(source)) fieldsBySourceMap.set(source, { fieldsByEnclosingHeadMap: new Map(), nextOrder: listDeclarationHeads(source).length });
  return fieldsBySourceMap.get(source);
}

function findLinesAtTheEnclosingDepthHoldingNoHead(enclosingAbstraction, source) {
  const span = readSpanOfTheEnclosingHead(enclosingAbstraction, source);
  const headLines = new Set(listDeclarationHeads(source).map(head => head.line));
  return findLinesAtDepth(source, span.from, span.to, span.depth).filter(({ line }) => !headLines.has(line));
}

function readFieldsIn(enclosingAbstraction, source, fieldNameOf) {
  return findLinesAtTheEnclosingDepthHoldingNoHead(enclosingAbstraction, source)
    .map(({ line, text }) => ({ line, text, name: fieldNameOf(text) }))
    .filter(field => field.name)
    .map(field => ({
      line: field.line,
      scale: Scale.VARIABLE.name,
      name: field.name,
      scope: enclosingAbstraction ? enclosingAbstraction.name : null,
      declaredScope: null,
      indent: measureHeadIndent(field.text),
      text: field.text,
      holdsTextValue: false,
      readAsAField: true,
      holdsAValue: ASSIGNED_VALUE_PATTERN.test(readCodeOfLine(field.text)),
      enclosingHeadOrder: readEnclosingHeadOrder(enclosingAbstraction),
    }));
}

const takeNextOrdersFor = (fields, fieldsOfTheSource) => fields.map(field => ({ ...field, order: fieldsOfTheSource.nextOrder++ }));

function getOrReadTheFieldsOfTheEnclosingHead(enclosingAbstraction, source, readFields) {
  const fieldsOfTheSource = getOrAddFieldsOfTheSource(source);
  const enclosingHeadOrder = readEnclosingHeadOrder(enclosingAbstraction);
  if (!fieldsOfTheSource.fieldsByEnclosingHeadMap.has(enclosingHeadOrder)) fieldsOfTheSource.fieldsByEnclosingHeadMap.set(enclosingHeadOrder, takeNextOrdersFor(readFields(), fieldsOfTheSource));
  return fieldsOfTheSource.fieldsByEnclosingHeadMap.get(enclosingHeadOrder);
}

function findFieldsIn(enclosingAbstraction, source, fieldNameOf) {
  if (!source.lines || (enclosingAbstraction && (enclosingAbstraction.scale !== Scale.CLASS.name || enclosingAbstraction.holdsMembersOfTheEnclosingType))) return [];
  return getOrReadTheFieldsOfTheEnclosingHead(enclosingAbstraction, source, () => readFieldsIn(enclosingAbstraction, source, fieldNameOf));
}

export const readFieldHeadsIn = (enclosingAbstraction, source, fieldNameOf) => [...findHeadsEnclosedBy(enclosingAbstraction, source, Scale.VARIABLE.name), ...findFieldsIn(enclosingAbstraction, source, fieldNameOf)];
