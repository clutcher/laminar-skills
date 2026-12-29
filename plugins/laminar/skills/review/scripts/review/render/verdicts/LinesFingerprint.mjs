import crypto from "node:crypto";
import path from "node:path";
import { AbstractionsFile } from "../../../abstractions/file/AbstractionsFile.mjs";
import { readAbstractionsWithTheirEnrichments } from "../../../run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { SLICE } from "../../../enrichments/declarations/Slice.mjs";
import { readJsonFileIfPresent } from "../../../files/jsonFile.mjs";
import { readRunFactsIfPresent } from "../../../run-files/RunFactsFile.mjs";
import { isPlanned } from "../../../run-files/RunFactsForm.mjs";
import { TOP_FOLDER } from "../../abstractions/TopFolder.mjs";
import { ReportedCode } from "../../findings/JudgedCode.mjs";
import { convertToScaleOfTheGraph } from "../../findings/names/ScalesOfTheGraph.mjs";
import { FROM_THE_CHANGE_ONLY, isAStoppedLine, parseOwnLinesOfTheSlice, readListedPath, readSliceSections } from "../../prepare/formats/SliceFormat.mjs";

const PREPARE_FILE_OF_AN_EARLIER_RUN = "prepare.json";

const TREE_FILE_OF_AN_EARLIER_RUN = "review-abstractions.json";

const LINES_FINGERPRINT_LENGTH = 12;

// The own simple name stands as this mark, so a rename alone leaves the lines fingerprint as it was.
const OWN_NAME_MARK = "<own name>";

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const findTheNamePattern = name => new RegExp(`(?<![A-Za-z0-9_$])${escapeForAPattern(name)}(?![A-Za-z0-9_$])`, "g");

const maskTheName = (text, name, mark) => (name ? text.replace(findTheNamePattern(name), mark) : text);

const formatRenameMark = at => `<rename ${at + 1}>`;

const standsInTheTexts = (texts, name) => texts.some(text => findTheNamePattern(name).test(text));

// The old name and the new name of each rename the plan makes stand as 1 mark per rename, so the planned rename of a name the lines use leaves the lines fingerprint as it was, and any other change does not. Lines that hold both names of a rename keep both, because 1 mark for both would hide a swap of the 2 names.
const maskTheRenames = (texts, renameMask) => renameMask.reduce((masked, [oldName, newName], at) => {
  if (standsInTheTexts(masked, oldName) && standsInTheTexts(masked, newName)) return masked;
  return masked.map(text => maskTheName(maskTheName(text, oldName, formatRenameMark(at)), newName, formatRenameMark(at)));
}, texts);

const normalizeTheOwnLine = text => text.replace(/\s+/g, " ").trim();

// Only own lines that run from the first line of the span to its last, 1 per line, are the lines of the abstraction: reference lines, hunk lines and the lines of a field group are not.
const isWhole = (ownLines, span) => Boolean(span)
  && ownLines.length === span.to - span.from + 1
  && ownLines.every((ownLine, offset) => ownLine.line === span.from + offset);

const FOLDER_SCALES = new Set(["application", "module"]);

const OWN_LINES_SECTION = "ownLines";

// The sections of a folder's slice that list the files and folders under it, as they stood in the repository.
const INNER_ABSTRACTION_LIST_SECTIONS = new Set(["moduleTree", "fileList"]);

// A run gives the folder at the top the empty path, and a stored review can name it by a point.
const PATHS_OF_THE_TOP_FOLDER = new Set(["", TOP_FOLDER]);

const hashTheTexts = texts => crypto.createHash("sha256").update(texts.join("\n")).digest("hex").slice(0, LINES_FINGERPRINT_LENGTH);

// The first segment under the folder of a listed path, or "" where the path lies outside it.
const readInnerAbstractionName = (listedPath, folderPath) => {
  const prefix = PATHS_OF_THE_TOP_FOLDER.has(folderPath) ? "" : `${folderPath}/`;
  return listedPath.startsWith(prefix) ? listedPath.slice(prefix.length).split("/")[0] : "";
};

// The state of a folder is the names of its inner abstractions, files and folders, so an inner abstraction added, removed or renamed reads changed since; "" where the listing does not hold every inner abstraction.
const computeInnerAbstractionNamesFingerprint = ({ path: folderPath, listedLines, listsEveryInnerAbstraction }) => {
  if (!listsEveryInnerAbstraction) return "";

  const innerAbstractionNames = new Set(listedLines.map(line => readInnerAbstractionName(readListedPath(line), folderPath)).filter(Boolean));
  return innerAbstractionNames.size ? hashTheTexts([...innerAbstractionNames].sort()) : "";
};

const isAFolder = ({ scale }) => FOLDER_SCALES.has(scale);

const isInTheSpan = (ownLine, span) => ownLine.line >= span.from && ownLine.line <= span.to;

// A blank own line before or after the span, such as the line a hunk shows above an added method, carries no code, so it is no line of the abstraction.
const listOwnLinesOfTheSpan = ({ span, ownLines }) => ownLines.filter(ownLine => !span || isInTheSpan(ownLine, span) || ownLine.text.trim());

// The own lines of an abstraction as texts, with its own simple name masked; none where its own lines are not whole.
const readOwnTexts = code => {
  const ownLines = listOwnLinesOfTheSpan(code);
  if (!ownLines.length || !isWhole(ownLines, code.span)) return [];

  return ownLines.map(ownLine => normalizeTheOwnLine(ownLine.text)).filter(Boolean).map(text => maskTheName(text, code.name, OWN_NAME_MARK));
};

// The state of 1 abstraction, as { shownName, name, scale, path, span, ownLines, listedLines, listsEveryInnerAbstraction }: of a folder the names of its inner abstractions, of any other abstraction its own lines with the renames of the rename mask masked; "" where its own lines are not whole.
export const computeLinesFingerprint = (code, renameMask = []) => {
  if (isAFolder(code)) return computeInnerAbstractionNamesFingerprint(code);

  const texts = readOwnTexts(code);
  return texts.length ? hashTheTexts(maskTheRenames(texts, renameMask)) : "";
};

// The renames, each [old name, new name], whose old name stands in the own lines of the abstraction and whose new name does not, so the mask holds only a rename the lines are still to make.
const listRenamesInTheLines = (code, renames) => {
  const texts = isAFolder(code) ? [] : readOwnTexts(code);
  return renames.filter(([oldName, newName]) => standsInTheTexts(texts, oldName) && !standsInTheTexts(texts, newName));
};

// The report of a result on the folder at the top can name its file by a point.
const isInTheFile = (code, file) => code.path === file || (PATHS_OF_THE_TOP_FOLDER.has(code.path) && PATHS_OF_THE_TOP_FOLDER.has(file));

const isTheAbstraction = (code, shownNames, scale, file) => shownNames.includes(code.shownName)
  && code.scale === scale
  && (!file || isInTheFile(code, file));

const listLinesOfTheSections = sections => sections.flatMap(({ items }) => items.listByRole("line"));

const holdsALimit = ({ items }) => items.listByRole("leftOut").length > 0;

// A list that a limit cut, or that a review of a patch read from the patch alone, does not name every inner abstraction.
const listsEveryFile = ({ items }) => items.listByRole("searchedOnlyThePatch").length === 0 && !holdsALimit({ items }) && !items.listByRole("line").some(holdsALimit);

const createCodeOfTheRun = ({ target, items }, given) => {
  const code = new ReportedCode(target.ids, given);
  const sections = items.listByRole("section");
  const sectionsOfInnerAbstractions = sections.filter(({ name }) => INNER_ABSTRACTION_LIST_SECTIONS.has(name));
  return {
    shownName: code.shownName,
    name: code.name,
    scale: convertToScaleOfTheGraph(code.scale).toLowerCase(),
    path: code.path,
    span: code.lines,
    ownLines: listLinesOfTheSections(sections.filter(({ name }) => name === OWN_LINES_SECTION)).filter(({ place }) => place?.fromLine !== undefined).map(({ place, text }) => ({ line: place.fromLine, text })),
    listedLines: listLinesOfTheSections(sectionsOfInnerAbstractions).map(({ text }) => text),
    listsEveryInnerAbstraction: sectionsOfInnerAbstractions.every(listsEveryFile),
  };
};

const isALimitOfAnEarlierRun = line => isAStoppedLine(line) || line === FROM_THE_CHANGE_ONLY;

const createCodeOfAnEarlierRun = abstraction => {
  const listedLines = readSliceSections(abstraction).filter(({ section }) => INNER_ABSTRACTION_LIST_SECTIONS.has(section)).flatMap(({ lines }) => lines);
  return {
    shownName: abstraction.displayName,
    name: String(abstraction.name || ""),
    scale: String(abstraction.scale || "").toLowerCase(),
    path: String(abstraction.path || ""),
    span: abstraction.lines,
    ownLines: parseOwnLinesOfTheSlice(abstraction),
    listedLines,
    listsEveryInnerAbstraction: !listedLines.some(isALimitOfAnEarlierRun),
  };
};

const listTheTreeOfAnEarlierRun = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listTheTreeOfAnEarlierRun(abstraction.innerAbstractions ?? abstraction.children ?? [])]);

// A run folder of an earlier version holds its abstractions as a tree, in 1 of 2 forms, and repeats the judged ones in prepare.json, where alone a section of a document has its lines. A decision of the user still needs the lines it was made on, so this walk is the only place that knows these forms, and a copied folder may lack 1 of the 2 files. The methods with no body of a shape run stand outside the tree.
const listCodeOfAnEarlierRun = runFolder => {
  const { codeUnderReview } = readJsonFileIfPresent(path.join(runFolder, PREPARE_FILE_OF_AN_EARLIER_RUN), {});
  const { abstractions = [], methodsWithNoBody = [] } = readJsonFileIfPresent(path.join(runFolder, TREE_FILE_OF_AN_EARLIER_RUN), {});
  return [...(codeUnderReview ?? []), ...listTheTreeOfAnEarlierRun(abstractions), ...methodsWithNoBody].map(createCodeOfAnEarlierRun);
};

const readTheFilesOfTheRun = (runFolder, runFacts) => {
  const { enrichments, ...content } = readAbstractionsWithTheirEnrichments(runFolder);
  return { abstractionsFile: new AbstractionsFile(content), enrichments, runFacts };
};

// The abstractions of 1 run that a lines fingerprint is read from: every abstraction whose lines the run showed to a judge.
export class LinesFingerprintsOfTheRun {
  constructor(shownCode) {
    this.shownCode = shownCode;
  }

  // given: { abstractionsFile, enrichments, runFacts }, the files of the run in the present form.
  static createFromTheRun(given) {
    return new LinesFingerprintsOfTheRun(given.enrichments.listEnrichments(SLICE).map(slice => createCodeOfTheRun(slice, given)));
  }

  static readFrom(runFolder) {
    const runFacts = readRunFactsIfPresent(runFolder);
    if (runFacts === undefined) return new LinesFingerprintsOfTheRun(listCodeOfAnEarlierRun(runFolder));
    if (!isPlanned(runFacts)) return new LinesFingerprintsOfTheRun([]);

    return LinesFingerprintsOfTheRun.createFromTheRun(readTheFilesOfTheRun(runFolder, runFacts));
  }

  // Whether the run holds an abstraction of 1 of the names at the scale, in the file where one is given.
  holdsTheAbstraction(shownNames, scale, file) {
    return this.shownCode.some(code => isTheAbstraction(code, shownNames, scale, file));
  }

  // The files that hold an abstraction of 1 of the names at the scale, each once, in the order of the run.
  listFilesOfTheAbstraction(shownNames, scale) {
    return [...new Set(this.shownCode.filter(code => isTheAbstraction(code, shownNames, scale, "")).map(code => code.path))];
  }

  findLinesFingerprint(shownNames, scale, file, renameMask = []) {
    for (const code of this.shownCode.filter(code => isTheAbstraction(code, shownNames, scale, file))) {
      const linesFingerprint = computeLinesFingerprint(code, renameMask);
      if (linesFingerprint) return linesFingerprint;
    }
    return "";
  }

  // The lines fingerprint of a decision and its rename mask: the renames of the plan that its own lines use.
  findLinesFingerprintWithItsRenames(shownNames, scale, file, renames) {
    for (const code of this.shownCode.filter(code => isTheAbstraction(code, shownNames, scale, file))) {
      const renameMask = listRenamesInTheLines(code, renames);
      const linesFingerprint = computeLinesFingerprint(code, renameMask);
      if (linesFingerprint) return { linesFingerprint, renameMask };
    }
    return { linesFingerprint: "", renameMask: [] };
  }
}
