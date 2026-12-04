import { holdsCodeAt } from "../source/drivers/LanguageRegistry.mjs";

// A receiver-only line is an added line that equals a removed line of its run of removed and added lines once the receiver
// and the qualifier of each call are taken out of both, such as a call site that a class split points at the new class:
// same call names in the same order, same arguments and same rest of the line. Text in quotes is compared as it stands.

const LONGEST_COMPARED_LINE = 1000;

const QUOTES = "\"'`";

const MULTILINE_TEXT_DELIMITER_PATTERN = /"""|'''|`/g;

const IDENTIFIER = "[@$#]{0,2}[A-Za-z_$][\\w$]*";

const MEMBER_OPERATOR = "(?:\\?\\.|!!\\.|!\\.|&\\.|\\.|::)";

const TYPE_ARGUMENTS = "(?:<[\\w\\s,.?\\[\\]]*>)?";

// A chain never starts inside another chain, after new, which names a class to create, or at super, which names no other object.
const QUALIFIED_CALL_PATTERN = new RegExp(`(?<![\\w$@#.])(?<!::)(?<!\\bnew\\s+)(?!super\\b)(?:${IDENTIFIER}${MEMBER_OPERATOR})+(?=[A-Za-z_$][\\w$]*\\s*${TYPE_ARGUMENTS}\\s*\\()`, "g");

const ROOT_PATTERN = new RegExp(`^${IDENTIFIER}`);

const RECEIVERS_OF_THE_OBJECT_ITSELF = new Set(["this.", "self."]);

const TAKEN_OUT = "•";

const NO_FORM = null;

const findTheQuoteEnd = (line, opening) => {
  for (let index = opening + 1; index < line.length; index++) {
    if (line[index] === "\\") index++;
    else if (line[index] === line[opening]) return index + 1;
  }
  return line.length;
};

const splitIntoCodeAndQuotedText = line => {
  const pieces = [];
  let start = 0;
  for (let index = 0; index < line.length; index++) {
    if (!QUOTES.includes(line[index])) continue;
    const end = findTheQuoteEnd(line, index);
    pieces.push({ text: line.slice(start, index), quoted: false }, { text: line.slice(index, end), quoted: true });
    start = end;
    index = end - 1;
  }
  pieces.push({ text: line.slice(start), quoted: false });
  return pieces;
};

const collapseSpace = text => text.replace(/\s+/g, " ").trim();

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const standsBareIn = (code, root) => new RegExp(`(?<![\\w$@#])${escapeForAPattern(root)}(?![\\w$])`).test(code);

// A chain whose first name also stands outside every chain of the line, such as the parameter of a lambda, names a value
// of the line itself and stays in the form.
const readTheCallForm = line => {
  const pieces = splitIntoCodeAndQuotedText(line);
  const codeWithoutChains = pieces.filter(piece => !piece.quoted).map(piece => piece.text.replace(QUALIFIED_CALL_PATTERN, TAKEN_OUT)).join(" ");
  const receivers = [];
  const takeOutTheChain = chain => {
    if (standsBareIn(codeWithoutChains, ROOT_PATTERN.exec(chain)[0])) return chain;
    receivers.push(chain);
    return TAKEN_OUT;
  };
  const form = collapseSpace(pieces.map(piece => (piece.quoted ? piece.text : piece.text.replace(QUALIFIED_CALL_PATTERN, takeOutTheChain))).join(""));
  return { text: collapseSpace(line), form, receivers };
};

// A line over the length limit is never compared, so it stays changed and a long line costs no pattern search.
const readTheComparedLine = (text, isText) => (isText || text.length > LONGEST_COMPARED_LINE ? NO_FORM : readTheCallForm(text));

export const readTheFormWithoutReceivers = line => (readTheComparedLine(line, false) || { form: NO_FORM }).form;

// A line that opens, closes or stands inside text over several lines, such as a text block, is text and gets no form.
const listTheIndexesInsideMultilineText = texts => {
  const inside = new Set();
  let open = false;
  texts.forEach((text, index) => {
    const delimiterCount = (String(text).match(MULTILINE_TEXT_DELIMITER_PATTERN) || []).length;
    if (open || delimiterCount % 2 === 1) inside.add(index);
    if (delimiterCount % 2 === 1) open = !open;
  });
  return inside;
};

const sharesAReceiver = (added, removed) => added.receivers.some(receiver => !RECEIVERS_OF_THE_OBJECT_ITSELF.has(receiver) && removed.receivers.includes(receiver));

const isReceiverOnly = (added, removed) => added.text !== removed.text && !sharesAReceiver(added, removed);

// A run is the added lines with no unchanged line between them, with the removed lines that stand among or right next to them.
const listTheRuns = hunk => {
  const runs = [];
  let current = null;
  for (const newLine of hunk.newLines) {
    if (!newLine.added) {
      current = null;
      continue;
    }
    if (!current) {
      current = { from: newLine.line, to: newLine.line, added: [] };
      runs.push(current);
    }
    current.to = newLine.line;
    current.added.push(newLine);
  }
  return runs;
};

const listTheRemovedLinesOf = (run, removedLines) => removedLines.filter(removed => removed.beforeNewLine >= run.from && removed.beforeNewLine <= run.to + 1);

const groupTheIndexesByForm = removedLines => {
  const indexesByFormMap = new Map();
  removedLines.forEach((removed, index) => {
    if (!removed.compared) return;
    if (!indexesByFormMap.has(removed.compared.form)) indexesByFormMap.set(removed.compared.form, []);
    indexesByFormMap.get(removed.compared.form).push(index);
  });
  return indexesByFormMap;
};

const takeTheNextIndexFrom = (indexes, nextRemoved) => {
  if (!indexes) return -1;
  while (indexes.length && indexes[0] < nextRemoved) indexes.shift();
  return indexes.length ? indexes.shift() : -1;
};

// Pairs each added line with the next removed line of the same form, in order, so a reordered line stays changed.
const listTheReceiverOnlyLinesOfTheRun = (run, removedLines, isTextAt) => {
  const indexesByFormMap = groupTheIndexesByForm(removedLines);
  const receiverOnly = [];
  let nextRemoved = 0;
  for (const { line, text } of run.added) {
    const added = readTheComparedLine(text, isTextAt(line));
    if (!added) continue;

    const paired = takeTheNextIndexFrom(indexesByFormMap.get(added.form), nextRemoved);
    if (paired < 0) continue;

    if (isReceiverOnly(added, removedLines[paired].compared)) receiverOnly.push(line);
    nextRemoved = paired + 1;
  }
  return receiverOnly;
};

const readTheRemovedLines = hunk => {
  const insideOld = listTheIndexesInsideMultilineText(hunk.oldLines.map(oldLine => oldLine.text));
  return hunk.oldLines
    .map((oldLine, index) => ({ ...oldLine, compared: oldLine.removed ? readTheComparedLine(oldLine.text, insideOld.has(index)) : NO_FORM }))
    .filter(oldLine => oldLine.removed);
};

const listTheTextLinesOfTheHunk = hunk => {
  const inside = listTheIndexesInsideMultilineText(hunk.newLines.map(newLine => newLine.text));
  return new Set(hunk.newLines.filter((_, index) => inside.has(index)).map(newLine => newLine.line));
};

const listTheReceiverOnlyLinesOfTheHunk = (hunk, textLinesOfTheFile) => {
  const removedLines = readTheRemovedLines(hunk);
  if (!removedLines.length) return [];

  const textLines = textLinesOfTheFile || listTheTextLinesOfTheHunk(hunk);
  return listTheRuns(hunk).flatMap(run => listTheReceiverOnlyLinesOfTheRun(run, listTheRemovedLinesOf(run, removedLines), line => textLines.has(line)));
};

// The lines of the file after the change, where the tree holds them, show a text block that opens above a hunk.
const listTheTextLinesOfTheFile = fileLines => (fileLines ? new Set([...listTheIndexesInsideMultilineText(fileLines)].map(index => index + 1)) : null);

export const listReceiverOnlyLines = file => {
  if (!holdsCodeAt(file.path)) return [];

  const textLinesOfTheFile = listTheTextLinesOfTheFile(file.lines);
  return file.hunks.flatMap(hunk => listTheReceiverOnlyLinesOfTheHunk(hunk, textLinesOfTheFile));
};
