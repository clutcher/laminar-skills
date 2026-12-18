import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { readCurrentTree } from "../migration/CurrentTree.mjs";
import { getShapeRunFolder } from "../plan/PlanFolder.mjs";
import { REVIEW_FILE } from "../round/RunFolder.mjs";
import { listKeptTestLinesOfTheLostTexts } from "../check/LostTextsOfBodies.mjs";
import { DEFECT_CODES } from "../check/DesignDefect.mjs";
import { isAText } from "../model/DesignModel.mjs";
import { ANSWER_KINDS, listAnswersOfTheDesign } from "./AnswersOfTheDesign.mjs";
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

// An answer to the lost text of a body gets the lines of the kept tests that expect that text, so an answer that the case cannot be reached is judged against them.
const addTheKeptTestsOfTheLostText = (answer, keptTestLinesOfMethodMap) => (answer.kind === ANSWER_KINDS.SCRIPT_CASE && answer.identity[0] === DEFECT_CODES.BODY_LOSES_A_TEXT
  ? { ...answer, keptTests: keptTestLinesOfMethodMap.get(answer.about) ?? [] }
  : answer);

export const readAnswerCheckItems = ({ model, resultsFolder, reviewPath, repositoryRoot, treeCommit }) => {
  const readReviewText = shapeRun => readTextIfPresent(shapeRun === undefined ? reviewPath : path.join(getShapeRunFolder(resultsFolder, shapeRun), REVIEW_FILE));
  const plannedReach = new PlannedReach(model);
  const currentTree = repositoryRoot ? readCurrentTree(path.resolve(repositoryRoot), treeCommit) : null;
  const keptTestLinesOfMethodMap = currentTree ? listKeptTestLinesOfTheLostTexts(model, currentTree) : new Map();
  const answers = listAnswersOfTheDesign(model, readReviewText).map(answer => addTheKeptTestsOfTheLostText(answer, keptTestLinesOfMethodMap)).map(createAnswerItem).map(item => writeReachHash(item, plannedReach));
  if (!currentTree) return { items: keepTheFirstOfEachId(answers), newCode: [], currentTree: null };

  const changedCode = new ChangedCode(model, currentTree, new TreeCode(currentTree));
  return { items: keepTheFirstOfEachId([...answers, ...changedCode.listBehaviors().map(createBehaviorItem).map(item => writeReachHash(item, plannedReach))]), newCode: changedCode.listNewCode(), currentTree };
};
