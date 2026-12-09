import { ADVISORY, DEFECT } from "../report/CheckReport.mjs";
import { listSkillFolderNames, skillFilePathOf, skillTextsPatternOf } from "../files/PluginFiles.mjs";
import { readFrontmatter } from "../text/Frontmatter.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { linesOf } from "../text/MarkdownLines.mjs";
import { findPrefixedSkillNames } from "../text/SkillPrefixes.mjs";

const CODE_SPAN = /`[^`]*`/g;
const WORD = /[A-Za-z]{2,}/;

const CLASSES_BY_GROUP = {
  defect: "host-only-construct",
  advisory: "host-construct-unconfirmed",
};

const RELEASE_FORM = "the release replaces it with a path relative to the skill folder, so write that relative path";

const PREFIX_FORM = "write the bare skill name with the plugin as its holder in prose, such as: the skill `code-style` of the plugin laminar; in a command example keep the Claude Code form and add a note that GitHub Copilot CLI loads the skill by its bare name; a line passes where it, or its section from the heading before it to the next heading, names Claude Code or shows both the prefixed and the bare name; a compatibility field of the skill does not exempt the line, because the prefix is wrong under GitHub Copilot CLI even for a skill that needs Claude Code";

const PARENTHESIS_FORM = "name the action first and the construct in parentheses after it, such as: ask the user to choose (`AskUserQuestion`); a line passes where each occurrence stands inside round parentheses that close after it and that open after at least 1 word outside a code span; or give the skill a compatibility field";

export const hostConstructsCheck = {
  name: "host-constructs",
  classes: {
    "host-only-construct": DEFECT,
    "host-construct-unconfirmed": ADVISORY,
    "host-skill-prefix": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const { skillsFolder } = config.hostSpec;
    const skillTexts = files.textFilesIn([skillTextsPatternOf(skillsFolder)], config.shipped.notShipped);
    const constructGroups = constructGroupsOf(config.hostConstructs);
    const compatibilityBySkillFile = new Map();
    recorder.countFilesRead(skillTexts.length);

    for (const skillText of skillTexts) {
      const skillFilePath = skillFilePathOf(skillText.path, skillsFolder);

      if (!compatibilityBySkillFile.has(skillFilePath)) {
        compatibilityBySkillFile.set(skillFilePath, declaresCompatibility(files.textOf(skillFilePath)));
      }

      if (!compatibilityBySkillFile.get(skillFilePath)) {
        reportConstructs(skillText, constructGroups, config.hostConstructs.replacedAtRelease ?? [], recorder);
      }
    }

    reportSkillPrefixes({ config, files }, recorder);
  },
};

function constructGroupsOf(hostConstructs) {
  return Object.entries(CLASSES_BY_GROUP).map(([group, className]) => ({ className, constructs: hostConstructs[group] ?? [] }));
}

function declaresCompatibility(skillFileText) {
  return skillFileText !== null && readFrontmatter(skillFileText).fields.compatibility !== undefined;
}

function reportConstructs(skillText, constructGroups, replacedAtRelease, recorder) {
  linesOf(skillText.text).forEach((line, index) => {
    for (const { className, constructs } of constructGroups) {
      for (const construct of constructs.filter((candidate) => !standsInParenthesisForm(line, candidate))) {
        const constructName = constructNameOf(construct);
        const fixForm = replacedAtRelease.includes(constructName) ? RELEASE_FORM : PARENTHESIS_FORM;
        recorder.add(placeOf(skillText.path, index + 1), className, `the line holds ${constructName}, which a host other than Claude Code may not run; ${fixForm}`);
      }
    }
  });
}

function constructNameOf(construct) {
  return typeof construct === "string" ? construct : construct.toolName;
}

function reportSkillPrefixes({ config, files }, recorder) {
  const { skillPrefix, prefixExemptWhen } = config.hostConstructs;

  if (!skillPrefix) {
    return;
  }

  const prefixSettings = {
    skillPrefix,
    skillNames: listSkillFolderNames(config.repositoryRoot, config.hostSpec.skillsFolder),
    exemptWords: prefixExemptWhen ?? [],
  };
  const proseTexts = files.textFilesIn(config.shipped.prose, config.shipped.notShipped);
  recorder.countFilesRead(proseTexts.length);

  for (const proseText of proseTexts) {
    for (const { lineNumber, skillName } of findPrefixedSkillNames(proseText.text, prefixSettings)) {
      recorder.add(placeOf(proseText.path, lineNumber), "host-skill-prefix", `the line names the skill ${skillPrefix}${skillName}, which GitHub Copilot CLI does not load, because it loads a plugin skill by its bare name ${skillName}; ${PREFIX_FORM}`);
    }
  }
}

function standsInParenthesisForm(line, construct) {
  const constructName = constructNameOf(construct);
  const occurrenceStarts = typeof construct === "string" ? occurrenceStartsOf(line, constructName) : toolNameStartsOf(line, constructName);

  return occurrenceStarts.length === 0 || occurrenceStarts.every((start) => isEnclosedAfterAWord(line, start, start + constructName.length));
}

function occurrenceStartsOf(line, construct) {
  const starts = [];
  let start = line.indexOf(construct);

  while (start !== -1) {
    starts.push(start);
    start = line.indexOf(construct, start + construct.length);
  }

  return starts;
}

function toolNameStartsOf(line, toolName) {
  const nameBeforeToolWord = new RegExp(`\\b${toolName}\\b(?=(?:,? (?:or|and) [A-Z]\\w*|, [A-Z]\\w*)* tools?\\b)`, "g");
  const nameInBackticks = new RegExp(`(?<=\`)${toolName}(?=\`)`, "g");

  return [...line.matchAll(nameBeforeToolWord), ...line.matchAll(nameInBackticks)].map((match) => match.index);
}

function isEnclosedAfterAWord(line, occurrenceStart, occurrenceEnd) {
  const openingIndex = innermostOpeningParenthesisBefore(line, occurrenceStart);

  if (openingIndex === -1) {
    return false;
  }

  const textBeforeOpening = line.slice(0, openingIndex).replace(CODE_SPAN, "");

  return closingParenthesisOf(line, openingIndex) >= occurrenceEnd && WORD.test(textBeforeOpening);
}

function innermostOpeningParenthesisBefore(line, end) {
  const openingIndexes = [];

  for (let index = 0; index < end; index++) {
    if (line[index] === "(") {
      openingIndexes.push(index);
    } else if (line[index] === ")") {
      openingIndexes.pop();
    }
  }

  return openingIndexes.at(-1) ?? -1;
}

function closingParenthesisOf(line, openingIndex) {
  let depth = 0;

  for (let index = openingIndex; index < line.length; index++) {
    if (line[index] === "(") {
      depth++;
    } else if (line[index] === ")") {
      depth--;
    }

    if (depth === 0) {
      return index;
    }
  }

  return -1;
}
