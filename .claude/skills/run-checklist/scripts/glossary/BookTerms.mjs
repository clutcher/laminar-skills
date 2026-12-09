import fs from "node:fs";

const NO_TERMS = Object.freeze({ families: [], compounds: [], wordSense: { words: [], scopeTargets: [] } });

export function readBookTerms(bookSettingsFile) {
  if (!bookSettingsFile || !fs.existsSync(bookSettingsFile)) {
    return NO_TERMS;
  }

  const termsLines = sectionLinesOf(fs.readFileSync(bookSettingsFile, "utf8").split("\n"), "terms");

  return {
    families: familiesOf(blockLinesOf(termsLines, "families")),
    compounds: listItemsOf(blockLinesOf(termsLines, "compounds")).map((compound) => compound.toLowerCase()),
    wordSense: wordSenseOf(blockLinesOf(termsLines, "word_sense")),
  };
}

function sectionLinesOf(lines, sectionName) {
  const start = lines.findIndex((line) => line === `${sectionName}:`);

  if (start === -1) {
    return [];
  }

  const end = lines.findIndex((line, index) => index > start && /^\S/.test(line));

  return lines.slice(start + 1, end === -1 ? lines.length : end);
}

function blockLinesOf(lines, key) {
  const start = lines.findIndex((line) => new RegExp(`^\\s*${key}:`).test(line));

  if (start === -1) {
    return [];
  }

  const indent = indentOf(lines[start]);
  const end = lines.findIndex((line, index) => index > start && line.trim() !== "" && indentOf(line) <= indent);

  return lines.slice(start, end === -1 ? lines.length : end);
}

function familiesOf(lines) {
  return lines.flatMap((line) => {
    const term = line.match(/term:\s*([^,}]+)/);
    const also = line.match(/also:\s*\[([^\]]*)\]/);

    return term ? [term[1].trim(), ...inlineListOf(also?.[1] ?? "")].map((word) => word.toLowerCase()) : [];
  });
}

function wordSenseOf(lines) {
  const targetsLine = lines.find((line) => /^\s*scope_targets:/.test(line));
  const wordsLines = blockLinesOf(lines, "words").slice(1);

  return {
    scopeTargets: targetsLine ? inlineListOf(targetsLine.replace(/^\s*scope_targets:\s*\[/, "").replace(/\]\s*$/, "")) : [],
    words: wordsLines.map((line) => line.match(/^\s*-\s*\[(.*)\]\s*$/)).filter(Boolean).map((match) => inlineListOf(match[1])),
  };
}

function listItemsOf(lines) {
  return lines.map((line) => line.match(/^\s*-\s*(.+?)\s*$/)).filter(Boolean).map((match) => withoutQuotes(match[1]));
}

function inlineListOf(text) {
  return text.split(",").map((item) => withoutQuotes(item.trim())).filter(Boolean);
}

function withoutQuotes(text) {
  return text.replace(/^(["'])(.*)\1$/, "$2");
}

function indentOf(line) {
  return line.length - line.trimStart().length;
}
