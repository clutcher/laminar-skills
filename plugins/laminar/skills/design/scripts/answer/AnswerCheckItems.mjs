import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { readCurrentTree } from "../migration/CurrentTree.mjs";
import { getShapeRunFolder } from "../plan/PlanFolder.mjs";
import { REVIEW_FILE } from "../round/RunFolder.mjs";
import { isAText } from "../model/DesignModel.mjs";
import { listAnswersOfTheDesign } from "./AnswersOfTheDesign.mjs";
import { ChangedCode } from "./ChangedCode.mjs";
import { PlannedReach } from "./PlannedReach.mjs";
import { TreeCode } from "./TreeCode.mjs";

const ID_LENGTH = 10;

const computeHash = values => createHash("sha256").update(JSON.stringify(values)).digest("hex").slice(0, ID_LENGTH);

const createAnswerItem = ({ identity, plannedCode, ...answer }) => ({ id: `answer-${computeHash([answer.kind, ...identity, answer.answer])}`, ...answer, plannedCode, plannedHashes: plannedCode.map(code => computeHash([code])) });

const createBehaviorItem = behavior => ({ id: `behavior-${computeHash([behavior.kind, behavior.about, behavior.oldText, behavior.newText])}`, ...behavior });

const writeReachHash = (item, plannedReach) => {
  const { judgedNames, ...writtenItem } = item;
  return { ...writtenItem, reachHash: computeHash(plannedReach.listCodes(judgedNames ?? [item.about].filter(isAText))) };
};

const readTextIfPresent = filePath => (filePath && fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : null);

const keepTheFirstOfEachId = items => [...new Map([...items].reverse().map(item => [item.id, item])).values()].reverse();

export const isAnAnswer = item => item.id.startsWith("answer-");

export const readAnswerCheckItems = ({ model, resultsFolder, reviewPath, repositoryRoot, treeCommit }) => {
  const readReviewText = shapeRun => readTextIfPresent(shapeRun === undefined ? reviewPath : path.join(getShapeRunFolder(resultsFolder, shapeRun), REVIEW_FILE));
  const plannedReach = new PlannedReach(model);
  const answers = listAnswersOfTheDesign(model, readReviewText).map(createAnswerItem).map(item => writeReachHash(item, plannedReach));
  if (!repositoryRoot) return { items: keepTheFirstOfEachId(answers), newCode: [], currentTree: null };

  const currentTree = readCurrentTree(path.resolve(repositoryRoot), treeCommit);
  const changedCode = new ChangedCode(model, currentTree, new TreeCode(currentTree));
  return { items: keepTheFirstOfEachId([...answers, ...changedCode.listBehaviors().map(createBehaviorItem).map(item => writeReachHash(item, plannedReach))]), newCode: changedCode.listNewCode(), currentTree };
};
