import fs from "node:fs";
import path from "node:path";
import { readTheClassOrFolderOfTheItem } from "../check/ItemsThatDoNotClose.mjs";
import { DesignModel, readList } from "../model/DesignModel.mjs";
import { PREPARE_FILE, REVIEW_FILE, SARIF_FILE, SHAPE_MODEL_FILE, readJsonOrStop } from "./RunFolder.mjs";

// The keys of a code under review that name it in its own run or count its lines and bytes, which change where nothing that the judge reads changed.
const KEYS_OF_THE_RUN = new Set(["id", "abstractionId", "bytes", "line", "from", "to"]);

// A line number before a colon, at the start of a slice line or after the file of a context line, which moves where a line above it is added or removed.
const LINE_NUMBER = /(^|[^\w.])\d+(?=:)/g;

const LINE_NUMBER_MARK = "$1#";

const SPAN_KEY = "lines";

// The span of a code under review is an object of 2 line numbers, while the lines of a slice section are a list of texts.
const isASpan = (key, value) => key === SPAN_KEY && !Array.isArray(value);

// The text a judge reads of 1 code under review, with its ids, its span and the number of each line left out, so a line that a change above it moved reads the same.
const formatTheJudgedText = codeUnderReview => JSON.stringify(codeUnderReview, (key, value) => {
  if (KEYS_OF_THE_RUN.has(key) || isASpan(key, value)) return undefined;
  return typeof value === "string" ? value.replace(LINE_NUMBER, LINE_NUMBER_MARK) : value;
});

const readScale = codeUnderReview => String(codeUnderReview.scale || "").toLowerCase();

const createJudgedKey = codeUnderReview => `${codeUnderReview.displayName}\t${readScale(codeUnderReview)}\t${codeUnderReview.judgeType}`;

const createResultKey = (displayName, scale) => `${displayName}\t${scale}`;

// A shape run whose prepare command got no paths and no scales judged the whole change.
const isWhole = prepare => !readList((prepare.filter || {}).paths).length && !readList((prepare.filter || {}).scales).length;

// The keys of every result of a review.sarif, kept, to consider or set apart as decided, by its abstraction and its scale; none where the run kept nothing and wrote no review.sarif.
const readResultKeys = runFolder => {
  const sarifPath = path.join(runFolder, SARIF_FILE);
  if (!fs.existsSync(sarifPath)) return new Set();

  const results = readList(readJsonOrStop(sarifPath, "shape run").runs).flatMap(sarifRun => readList(sarifRun.results));
  return new Set(results.map(result => createResultKey(String((result.properties || {}).abstraction || ""), String((result.properties || {}).scale || "").toLowerCase())));
};

// An earlier whole shape run that the judge workflow, the merge and the render finished, with the judged texts of its code under review by key, the keys of its results and its shape model.
const readWholeShapeRun = runFolder => {
  const preparePath = path.join(runFolder, PREPARE_FILE);
  const shapeModelPath = path.join(runFolder, SHAPE_MODEL_FILE);
  if (![preparePath, shapeModelPath, path.join(runFolder, REVIEW_FILE)].every(filePath => fs.existsSync(filePath))) return null;

  const prepare = readJsonOrStop(preparePath, "shape run");
  if (!isWhole(prepare)) return null;
  const judgedTextsOfKeyMap = new Map();
  for (const codeUnderReview of readList(prepare.codeUnderReview)) {
    const key = createJudgedKey(codeUnderReview);
    if (!judgedTextsOfKeyMap.has(key)) judgedTextsOfKeyMap.set(key, new Set());
    judgedTextsOfKeyMap.get(key).add(formatTheJudgedText(codeUnderReview));
  }
  return { judgedTextsOfKeyMap, resultKeys: readResultKeys(runFolder), shapeModel: new DesignModel(readJsonOrStop(shapeModelPath, "shape model")) };
};

const readTheClassOrFolderText = (shapeModel, codeUnderReview) => {
  const classOrFolder = readTheClassOrFolderOfTheItem(shapeModel, { displayName: codeUnderReview.displayName, scale: readScale(codeUnderReview), file: codeUnderReview.path || "" });
  return classOrFolder ? classOrFolder.text : null;
};

const NAMES_SEPARATOR = ", ";

// The display names of the results that 1 code under review gives: its own, or 1 per name where it judges several named values of 1 enclosing abstraction together, such as the fields of a class.
const listResultNames = codeUnderReview => {
  const name = String(codeUnderReview.name || "");
  if (!name.includes(NAMES_SEPARATOR) || !codeUnderReview.displayName.includes(name)) return [codeUnderReview.displayName];
  return name.split(NAMES_SEPARATOR).map(oneName => codeUnderReview.displayName.replace(name, oneName));
};

// The earlier shape run kept no result on the abstraction, of any check, also of a judge of another track, so a finding that the run kept on it is never read as variance.
const keptNothingOnIt = (wholeShapeRun, codeUnderReview) => listResultNames(codeUnderReview)
  .every(displayName => !wholeShapeRun.resultKeys.has(createResultKey(displayName, readScale(codeUnderReview))));

// The earlier whole shape run read this code under review as this shape run reads it: the same judged text, the same class or folder in the shape model, which also holds the bodies of the other methods of the class, and no result on it.
const judgedItUnchanged = (wholeShapeRun, codeUnderReview, shapeModelNow) => (wholeShapeRun.judgedTextsOfKeyMap.get(createJudgedKey(codeUnderReview)) || new Set()).has(formatTheJudgedText(codeUnderReview))
  && readTheClassOrFolderText(wholeShapeRun.shapeModel, codeUnderReview) === readTheClassOrFolderText(shapeModelNow, codeUnderReview)
  && keptNothingOnIt(wholeShapeRun, codeUnderReview);

/**
 * The code under review of a shape run that an earlier whole shape run of the same results folder judged unchanged and kept nothing on: a result the judges keep on it now is judge variance, which the render moves to the items to consider.
 * @param {{ codeUnderReview: object[], shapeModel: DesignModel, run: number, readShapeRunFolder: (run: number) => string }} given
 * @returns {{ id: string, run: number }[]} each code under review by its id, with the latest such shape run
 */
export const listCodeJudgedUnchanged = ({ codeUnderReview, shapeModel, run, readShapeRunFolder }) => {
  const wholeShapeRuns = [];
  for (let earlierRun = run - 1; earlierRun >= 1; earlierRun--) {
    const wholeShapeRun = readWholeShapeRun(readShapeRunFolder(earlierRun));
    if (wholeShapeRun) wholeShapeRuns.push({ run: earlierRun, ...wholeShapeRun });
  }
  return codeUnderReview.flatMap(code => {
    const judgingRun = wholeShapeRuns.find(wholeShapeRun => judgedItUnchanged(wholeShapeRun, code, shapeModel));
    return judgingRun ? [{ id: String(code.id), run: judgingRun.run }] : [];
  });
};
