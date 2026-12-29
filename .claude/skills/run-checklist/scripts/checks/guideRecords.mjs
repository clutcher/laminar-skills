import fs from "node:fs";
import path from "node:path";
import { DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { readCheckDeclarationsOfTheFolder } from "../records/CheckDeclarationsOfTheFolder.mjs";
import { FAILURE_BY_MARKER_MAP } from "../../../../../plugins/laminar/skills/review/scripts/checks/FailureMarkers.mjs";

const NO_LABEL = "no label";
const LABEL_AFTER_THE_SENTENCE = /^ \(([^)]*)\)/;
const HEADING_LINE = /^#{1,6} /;
const GUIDE_POINTER = /`([\w./-]+\.md)`/g;
const SECTION_POINTER = /\b[Ss]ections? (\d+\b(?!\.\d)(?:(?:, | and | or | to )\d+\b(?!\.\d))*)( of\b(?: `([\w./-]+\.md)`)?)?/g;
const CHECK_ID_IN_TEXT = new RegExp(`\\b(?:${Object.keys(FAILURE_BY_MARKER_MAP).join("|")})(?:[1-9][0-9]*\\b|/[a-z][A-Za-z0-9]*)`, "g");

export const guideRecordsCheck = {
  name: "guide-records",
  classes: {
    "guide-check-section-missing": DEFECT,
    "guide-check-section-repeated": DEFECT,
    "guide-question-missing": DEFECT,
    "guide-sentence-missing": DEFECT,
    "guide-check-id-unknown": DEFECT,
    "guide-source-label-wrong": DEFECT,
    "guide-pointer-dead": DEFECT,
    "guide-section-dead": DEFECT,
    "guide-file-unlisted": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const { guideFile } = config.bodyForm;
    const guideFolder = path.posix.dirname(guideFile);

    if (files.mode !== "all" && !changesAFileOfTheCheck(files, guideFolder, config.bodyForm)) {
      return;
    }

    if (files.textOf(guideFile) === null) {
      recorder.skip(`no guide skill at ${guideFile}`);
      return;
    }

    const checksFolder = path.join(config.repositoryRoot, config.bodyForm.checksFolder);

    if (!fs.existsSync(checksFolder)) {
      recorder.skip(`no checks folder at ${config.bodyForm.checksFolder}`);
      return;
    }

    const { declarations, stopReason } = readCheckDeclarationsOfTheFolder(checksFolder);

    if (stopReason !== undefined) {
      recorder.skip(`the check declarations do not read: ${stopReason}`);
      return;
    }

    const guideFiles = listMarkdownFilesOfTheGuide(files, guideFolder);
    recorder.countFilesRead(declarations.length + guideFiles.length);

    for (const declaration of declarations) {
      reportTheSectionsOfTheDeclaration(declaration, guideFile, guideFiles, config.repositoryRoot, recorder);
    }

    const declaredCheckIds = new Set(declarations.map((declaration) => declaration.checkId));
    const pathsNamedBySkillFile = new Set();

    for (const markdownFile of guideFiles) {
      reportUnknownCheckIds(declaredCheckIds, markdownFile, recorder);

      for (const pointer of listPointers(files, guideFolder, markdownFile)) {
        if (pointer.targetPath === undefined) {
          recorder.add(placeOf(markdownFile.path, pointer.lineIndex + 1), "guide-pointer-dead", `names \`${pointer.writtenPath}\`, and no such file stands beside this file or under ${guideFolder}`);
        } else if (markdownFile.path === guideFile) {
          pathsNamedBySkillFile.add(pointer.targetPath);
        }
      }

      reportDeadSections(files, guideFolder, guideFiles, markdownFile, recorder);
    }

    reportUnlistedFiles(guideFile, guideFiles, pathsNamedBySkillFile, recorder);
  },
};

function changesAFileOfTheCheck(files, guideFolder, { checksFolder }) {
  const changedPaths = [...files.candidatePaths, ...files.stagedChanges.map((change) => change.path)];

  return changedPaths.some((changedPath) => isInScope(changedPath, [`${guideFolder}/**/*.md`, `${checksFolder}/**/*.mjs`]));
}

function listMarkdownFilesOfTheGuide(files, guideFolder) {
  return files.textFilesInTheFolder(guideFolder)
    .filter((file) => file.path.endsWith(".md"))
    .map((file) => ({ path: file.path, lines: file.text.split("\n") }));
}

function reportTheSectionsOfTheDeclaration(declaration, guideFile, guideFiles, repositoryRoot, recorder) {
  const checkPath = path.relative(repositoryRoot, declaration.checkFile).split(path.sep).join("/");
  const heading = `### ${declaration.failure} (${declaration.checkId})`;
  const sections = listSectionsUnderTheHeading(guideFiles, heading);

  if (sections.length === 0) {
    recorder.add(placeOf(guideFile, 1), "guide-check-section-missing", `no Markdown file of ${path.posix.dirname(guideFile)} holds the heading "${heading}" for the check that ${checkPath} declares`);
    return;
  }

  if (sections.length > 1) {
    const places = sections.map((section) => placeOf(section.path, section.headingIndex + 1));
    recorder.add(places[1], "guide-check-section-repeated", `the heading "${heading}" stands ${sections.length} times, at ${places.join(" and ")}, and the check that ${checkPath} declares has 1 section`);
  }

  for (const section of sections) {
    reportTheTextsOfTheSection(declaration, checkPath, section, recorder);
  }
}

function listSectionsUnderTheHeading(guideFiles, heading) {
  return guideFiles.flatMap(({ path: filePath, lines }) =>
    lines.flatMap((line, headingIndex) => (line === heading ? [{ path: filePath, lines, headingIndex }] : [])));
}

function reportTheTextsOfTheSection(declaration, checkPath, { path: sectionPath, lines, headingIndex }, recorder) {
  const sectionLineIndexes = listLineIndexesOfTheSection(lines, headingIndex);
  const quotedQuestion = `"${declaration.question}"`;
  const quotedGuide = `"${declaration.guide}"`;

  if (listLineIndexesHolding(lines, sectionLineIndexes, quotedQuestion).length === 0) {
    recorder.add(placeOf(sectionPath, headingIndex + 1), "guide-question-missing", `the section of ${declaration.checkId} does not hold its question byte for byte in double quotes, as ${checkPath} gives it: ${quotedQuestion}`);
  }

  const guideLineIndexes = listLineIndexesHolding(lines, sectionLineIndexes, quotedGuide);

  if (guideLineIndexes.length === 0) {
    recorder.add(placeOf(sectionPath, headingIndex + 1), "guide-sentence-missing", `the section of ${declaration.checkId} does not hold its Guide sentence byte for byte in double quotes, as ${checkPath} gives it: ${quotedGuide}`);
    return;
  }

  for (const lineIndex of guideLineIndexes) {
    reportALabelThatDiffers(declaration, checkPath, sectionPath, lines[lineIndex], lineIndex, quotedGuide, recorder);
  }
}

function reportALabelThatDiffers(declaration, checkPath, sectionPath, line, lineIndex, quotedGuide, recorder) {
  const label = readLabelAfterTheSentence(line, quotedGuide);

  if (label === declaration.guideSource) {
    return;
  }

  const shownLabel = label === NO_LABEL ? NO_LABEL : `"(${label})"`;
  recorder.add(placeOf(sectionPath, lineIndex + 1), "guide-source-label-wrong", `the Guide sentence of ${declaration.checkId} stands with ${shownLabel}, and ${checkPath} labels it "(${declaration.guideSource})"`);
}

function reportUnknownCheckIds(declaredCheckIds, { path: filePath, lines }, recorder) {
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const namedCheckIds = new Set([...lines[lineIndex].matchAll(CHECK_ID_IN_TEXT)].map((match) => match[0]));

    for (const checkId of namedCheckIds) {
      if (!declaredCheckIds.has(checkId)) {
        recorder.add(placeOf(filePath, lineIndex + 1), "guide-check-id-unknown", `the guide names the check id ${checkId}, and no script of a failure declares it`);
      }
    }
  }
}

function listPointers(files, guideFolder, { path: filePath, lines }) {
  return lines.flatMap((line, lineIndex) =>
    [...line.matchAll(GUIDE_POINTER)].map(([, writtenPath]) => {
      const targetPath = findTheTargetPath(files, guideFolder, filePath, writtenPath);

      return { writtenPath, targetPath, lineIndex };
    }));
}

function findTheTargetPath(files, guideFolder, pointingPath, writtenPath) {
  const possiblePaths = [guideFolder, path.posix.dirname(pointingPath)].map((folder) => path.posix.join(folder, writtenPath));

  return possiblePaths.find((possiblePath) => files.textOf(possiblePath) !== null);
}

function reportDeadSections(files, guideFolder, guideFiles, { path: filePath, lines }, recorder) {
  lines.forEach((line, lineIndex) => {
    for (const [, numberList, ofPart, writtenPath] of line.matchAll(SECTION_POINTER)) {
      const namesSomethingElse = ofPart !== undefined && writtenPath === undefined;

      if (namesSomethingElse) {
        continue;
      }

      const targetPath = writtenPath === undefined ? filePath : findTheTargetPath(files, guideFolder, filePath, writtenPath);
      const targetFile = guideFiles.find((guideFile) => guideFile.path === targetPath);

      if (targetFile === undefined) {
        continue;
      }

      for (const sectionNumber of listSectionNumbers(numberList)) {
        if (!targetFile.lines.some((targetLine) => targetLine.startsWith(`## ${sectionNumber}. `))) {
          recorder.add(placeOf(filePath, lineIndex + 1), "guide-section-dead", `names section ${sectionNumber}, and ${targetPath} holds no heading "## ${sectionNumber}. "`);
        }
      }
    }
  });
}

function listSectionNumbers(numberList) {
  return numberList.split(/, | and | or /).flatMap((range) => {
    const [first, last = first] = range.split(" to ").map(Number);

    return Array.from({ length: last - first + 1 }, (_, offset) => first + offset);
  });
}

function reportUnlistedFiles(guideFile, guideFiles, pathsNamedBySkillFile, recorder) {
  for (const { path: filePath } of guideFiles) {
    if (filePath !== guideFile && !pathsNamedBySkillFile.has(filePath)) {
      recorder.add(placeOf(filePath, 1), "guide-file-unlisted", `${guideFile} does not name this file by its path from the folder of the guide`);
    }
  }
}

function listLineIndexesOfTheSection(lines, headingIndex) {
  const sectionLineIndexes = [];

  for (let lineIndex = headingIndex + 1; lineIndex < lines.length && !HEADING_LINE.test(lines[lineIndex]); lineIndex++) {
    sectionLineIndexes.push(lineIndex);
  }

  return sectionLineIndexes;
}

function listLineIndexesHolding(lines, lineIndexes, searchedText) {
  return lineIndexes.filter((lineIndex) => lines[lineIndex].includes(searchedText));
}

function readLabelAfterTheSentence(line, quotedGuide) {
  const textAfterTheSentence = line.slice(line.indexOf(quotedGuide) + quotedGuide.length);
  const match = textAfterTheSentence.match(LABEL_AFTER_THE_SENTENCE);

  return match === null ? NO_LABEL : match[1];
}
