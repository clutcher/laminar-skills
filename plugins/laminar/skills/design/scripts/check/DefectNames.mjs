import { getFileOfTheInnerAbstraction, getFolderPath, isAText, readList } from "../model/DesignModel.mjs";

const CLASS_PATH = /^classes\[(\d+)\](?:\.methods\[(\d+)\])?/;

const FOLDER_PATH = /^folders\[(\d+)\](?:\.innerAbstractions\[(\d+)\])?/;

const DECISION_PATH = /^decisions\.([\w.]+)\[(\d+)\]/;

// An item named by 2 keys, such as a removed test or an existing defect, has no name while either key is missing, so a defect on it is named by its path, as an item of another list without its name key is.
export const joinNameOfTheTwoKeys = (first, second) => (isAText(first) && isAText(second) ? `${first}#${second}` : undefined);

const describeFinding = finding => (Number.isFinite(finding.run) ? `shape run ${finding.run} item ${finding.number}` : `item ${finding.number}`);

const NAME_OF_DECISION_MAP = new Map([
  ["owners", owner => owner.owner],
  ["entries", entry => entry.entry],
  ["exits", exit => exit.exit],
  ["tests.integration", integration => integration.entry],
  ["tests.unit", unitTest => unitTest.class],
  ["tests.removed", removedTest => joinNameOfTheTwoKeys(removedTest.file, removedTest.test)],
  ["questions", question => question.id],
  ["stops", stop => stop.at],
  ["findings", describeFinding],
  ["scriptCases", scriptCase => scriptCase.name],
  ["renamedKeys", renamedKey => renamedKey.oldKey],
  ["existingDefects", existingDefect => joinNameOfTheTwoKeys(existingDefect.class, existingDefect.member)],
  ["conventions.overrides", override => override.project || override.codeStyle],
]);

const findNameOfTheClassPath = (model, match) => {
  const theClass = model.classes[Number(match[1])];
  if (!theClass) return "";
  const method = match[2] === undefined ? null : readList(theClass.methods)[Number(match[2])];
  return method ? model.getMethodDisplayName(theClass, method) : model.getClassDisplayName(theClass);
};

const findNameOfTheFolderPath = (model, match) => {
  const folder = model.folders[Number(match[1])];
  if (!folder) return "";
  const innerAbstraction = match[2] === undefined ? null : readList(folder.innerAbstractions)[Number(match[2])];
  return innerAbstraction ? getFileOfTheInnerAbstraction(folder, innerAbstraction) : getFolderPath(folder);
};

const findNameOfTheDecisionPath = (model, match) => {
  const readName = NAME_OF_DECISION_MAP.get(match[1]);
  const listKeys = match[1].split(".");
  const items = listKeys.reduce((value, key) => (value ? value[key] : undefined), model.decisions);
  const item = readList(items)[Number(match[2])];
  return readName && item ? String(readName(item) ?? "") : "";
};

// The display name a defect is about, read from the path in the model that the defect names, so a script case can match it in a later round, where the index has moved.
export const findNameOfThePath = (model, defectPath) => {
  const classMatch = CLASS_PATH.exec(defectPath);
  if (classMatch) return findNameOfTheClassPath(model, classMatch);
  const folderMatch = FOLDER_PATH.exec(defectPath);
  if (folderMatch) return findNameOfTheFolderPath(model, folderMatch);
  const decisionMatch = DECISION_PATH.exec(defectPath);
  if (decisionMatch) return findNameOfTheDecisionPath(model, decisionMatch);
  return defectPath;
};
