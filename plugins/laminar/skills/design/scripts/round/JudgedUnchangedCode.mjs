import fs from "node:fs";
import path from "node:path";
import { readTheClassOrFolderOfTheItem } from "../check/ItemsThatDoNotClose.mjs";
import { DesignModel, readList } from "../model/DesignModel.mjs";
import { holdsAPlan, readPlannedItems } from "../../../review/scripts/review/judges/PlannedItems.mjs";
import { readTextThatTheJudgeReads } from "./JudgedText.mjs";
import { REVIEW_FILE, SARIF_FILE, SHAPE_MODEL_FILE, readJsonOrStop } from "./RunFolder.mjs";

const createJudgedKey = item => `${item.displayName}\t${item.scale}\t${item.judgeType}`;

const createResultKey = (displayName, scale) => `${displayName}\t${scale}`;

// A shape run that was planned with no paths and no scales judged the whole change.
const isWhole = ({ paths, scales }) => !readList(paths).length && !readList(scales).length;

// The keys of every result of a review.sarif, kept, to consider or set apart as decided, by its abstraction and its scale; none where the run kept nothing and wrote no review.sarif.
const readResultKeys = runFolder => {
  const sarifPath = path.join(runFolder, SARIF_FILE);
  if (!fs.existsSync(sarifPath)) return new Set();

  const results = readList(readJsonOrStop(sarifPath, "shape run").runs).flatMap(sarifRun => readList(sarifRun.results));
  return new Set(results.map(result => createResultKey(String((result.properties || {}).abstraction || ""), String((result.properties || {}).scale || "").toLowerCase())));
};

// An earlier whole shape run that has its report, with its judged items by key, the keys of its results and its shape model.
const readWholeShapeRun = runFolder => {
  const shapeModelPath = path.join(runFolder, SHAPE_MODEL_FILE);
  if (!holdsAPlan(runFolder) || ![shapeModelPath, path.join(runFolder, REVIEW_FILE)].every(filePath => fs.existsSync(filePath))) return null;

  const { filter, items } = readPlannedItems(runFolder);
  if (!isWhole(filter)) return null;
  return { runFolder, itemsOfKeyMap: Map.groupBy(items, createJudgedKey), resultKeys: readResultKeys(runFolder), shapeModel: new DesignModel(readJsonOrStop(shapeModelPath, "shape model")) };
};

const readTheClassOrFolderText = (shapeModel, item) => {
  const classOrFolder = readTheClassOrFolderOfTheItem(shapeModel, { displayName: item.displayName, scale: item.scale, file: item.path });
  return classOrFolder ? classOrFolder.text : null;
};

const NAMES_SEPARATOR = ", ";

// The display names of the results that 1 code under review gives: its own, or 1 per name where it judges several named values of 1 enclosing abstraction together, such as the fields of a class.
const listResultNames = item => {
  const { name } = item;
  if (!name.includes(NAMES_SEPARATOR) || !item.displayName.includes(name)) return [item.displayName];
  return name.split(NAMES_SEPARATOR).map(oneName => item.displayName.replace(name, oneName));
};

// The earlier shape run kept no result on the abstraction, of any check, also of a judge of another track, so a finding that the run kept on it is never read as variance.
const keptNothingOnIt = (wholeShapeRun, item) => listResultNames(item)
  .every(displayName => !wholeShapeRun.resultKeys.has(createResultKey(displayName, item.scale)));

// The earlier whole shape run read this item as this shape run reads it: the same text in the files of the judge, the same class or folder in the shape model, which also holds the bodies of the other methods of the class, and no result on it. An item whose text cannot be read counts as changed, because a finding on it is then shown again and never hidden.
const judgedItUnchanged = (wholeShapeRun, { item, judgedText }, shapeModelNow) => judgedText !== null
  && readList(wholeShapeRun.itemsOfKeyMap.get(createJudgedKey(item))).some(earlierItem => readTextThatTheJudgeReads(wholeShapeRun.runFolder, earlierItem) === judgedText)
  && readTheClassOrFolderText(wholeShapeRun.shapeModel, item) === readTheClassOrFolderText(shapeModelNow, item)
  && keptNothingOnIt(wholeShapeRun, item);

/**
 * The judged items of a shape run that an earlier whole shape run of the same results folder judged unchanged and kept nothing on: a result the judges keep on such an item now is judge variance, which the report moves to the items to consider.
 * @param {{ runFolder: string, shapeModel: DesignModel, run: number, readShapeRunFolder: (run: number) => string }} given
 * @returns {{ id: string, run: number }[]} each item by the id of its judge call, with the latest such shape run
 */
export const listCodeJudgedUnchanged = ({ runFolder, shapeModel, run, readShapeRunFolder }) => {
  const wholeShapeRuns = [];
  for (let earlierRun = run - 1; earlierRun >= 1; earlierRun--) {
    const wholeShapeRun = readWholeShapeRun(readShapeRunFolder(earlierRun));
    if (wholeShapeRun) wholeShapeRuns.push({ run: earlierRun, ...wholeShapeRun });
  }
  return readPlannedItems(runFolder).items.flatMap(item => {
    const judged = { item, judgedText: readTextThatTheJudgeReads(runFolder, item) };
    const judgingRun = wholeShapeRuns.find(wholeShapeRun => judgedItUnchanged(wholeShapeRun, judged, shapeModel));
    return judgingRun ? [{ id: item.id, run: judgingRun.run }] : [];
  });
};
