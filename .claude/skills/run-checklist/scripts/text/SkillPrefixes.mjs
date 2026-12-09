import { LineKind, lineKindsOf, linesOf } from "./MarkdownLines.mjs";

const NAME_CHARACTER = "[A-Za-z0-9_-]";

export function findPrefixedSkillNames(text, { skillPrefix, skillNames, exemptWords }) {
  const lines = linesOf(text);
  const sectionTexts = sectionTextsByLineOf(lines);
  const prefixedNames = [];

  lines.forEach((line, index) => {
    const exemptionTexts = [line, sectionTexts[index]];

    for (const skillName of prefixedNamesOf(line, skillPrefix, skillNames)) {
      if (!exemptionTexts.some((exemptionText) => isExempt(exemptionText, skillPrefix, skillName, exemptWords))) {
        prefixedNames.push({ lineNumber: index + 1, skillName });
      }
    }
  });

  return prefixedNames;
}

function sectionTextsByLineOf(lines) {
  const sectionNumbers = sectionNumbersOf(lines);
  const sectionLinesBySectionNumberMap = new Map();

  lines.forEach((line, index) => {
    const sectionLines = sectionLinesBySectionNumberMap.get(sectionNumbers[index]) ?? [];
    sectionLines.push(line);
    sectionLinesBySectionNumberMap.set(sectionNumbers[index], sectionLines);
  });

  return sectionNumbers.map((sectionNumber) => sectionLinesBySectionNumberMap.get(sectionNumber).join("\n"));
}

function sectionNumbersOf(lines) {
  let sectionNumber = 0;

  return lineKindsOf(lines).map((kind) => {
    if (kind === LineKind.HEADING) {
      sectionNumber++;
    }

    return sectionNumber;
  });
}

function prefixedNamesOf(line, skillPrefix, skillNames) {
  return skillNames.filter((skillName) => prefixedNameExpression(skillPrefix, skillName).test(line));
}

function isExempt(text, skillPrefix, skillName, exemptWords) {
  const namesAnExemptWord = exemptWords.some((exemptWord) => text.includes(exemptWord));
  const showsBothForms = prefixedNameExpression(skillPrefix, skillName).test(text) && bareNameExpression(skillName).test(text);

  return namesAnExemptWord || showsBothForms;
}

function prefixedNameExpression(skillPrefix, skillName) {
  return new RegExp(`${escapeForExpression(skillPrefix)}${escapeForExpression(skillName)}(?!${NAME_CHARACTER})`);
}

function bareNameExpression(skillName) {
  return new RegExp(`\`${escapeForExpression(skillName)}\``);
}

function escapeForExpression(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
