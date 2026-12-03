import { getFolderPath, holdsADecidedReason, isAText, readList } from "../model/DesignModel.mjs";
import { findClassOfTheFinding } from "../plan/FindingList.mjs";
import { PLACEMENT_SCALES, SHAPE_MODEL_FILE } from "../round/RunFolder.mjs";
import { DEFECT_CODES, createDefect, createQuestionDefect } from "./DesignDefect.mjs";

// The shape loop ends on an item only after this many changes of the tree aimed at it, each judged by a shape run that still kept it, because a stop after 1 change ends loops that the next change closes.
export const CHANGES_TRIED = 2;

const OUTSIDE_THE_CHANGE = "outside the change";

const ANSWER_OF_AN_ITEM_TO_CONSIDER = "give it the reason class question to the author in place of doesNotClose, so the plan passes it on as a consideration";

const holdsDoesNotClose = finding => finding.run !== undefined && isAText(finding.doesNotClose);

const describeTheItem = finding => `the item ${finding.number}${isAText(finding.check) ? ` (${finding.check})` : ""} of shape run ${finding.run}`;

const describeTheKey = key => `${key.displayName} with the check ${key.check}`;

// An item to consider asks the author a question and claims no defect, so no change of the tree has to close it, and it never ends the shape loop.
const isAFindingToClose = itemFinding => !itemFinding.toConsider;

const readFileOfTheFinding = itemFinding => (itemFinding.places.find(place => place.file) || { file: "" }).file;

const createKeyOfTheFinding = itemFinding => ({ displayName: itemFinding.displayName, check: itemFinding.check, scale: itemFinding.scale, file: readFileOfTheFinding(itemFinding) });

const listKeysOfTheFindings = itemFindings => [...new Map(itemFindings.map(itemFinding => [`${itemFinding.displayName}\t${itemFinding.check}`, createKeyOfTheFinding(itemFinding)])).values()];

const listKeysOfTheItem = item => listKeysOfTheFindings(item.findings.filter(isAFindingToClose));

const holdsTheKey = (itemFinding, key) => itemFinding.displayName === key.displayName && itemFinding.check === key.check;

// The 1 finding key of the item of the last shape run, by the check of the object where 1 item holds 2 checks; a finding to consider gives no key.
const readTheKeyOfTheItem = (item, finding) => {
  const ofTheCheck = item.findings.filter(itemFinding => !isAText(finding.check) || itemFinding.check === finding.check);
  const keys = listKeysOfTheFindings(ofTheCheck.filter(isAFindingToClose));
  if (keys.length === 1) return { key: keys[0] };
  if (!keys.length && ofTheCheck.length) return { problem: `${describeTheItem(finding)} is an item to consider, which never ends the shape loop`, isAnItemToConsider: true };
  if (!keys.length) return { problem: `${describeTheItem(finding)} holds no finding${isAText(finding.check) ? ` of the check ${finding.check}` : ""}` };
  return { problem: `${describeTheItem(finding)} holds the checks ${keys.map(key => key.check).join(", ")}, so the object names the check that does not close` };
};

const isInTheFolder = (file, folderPath) => file === folderPath || file.startsWith(`${folderPath}/`);

// The class or folder of a shape model that holds the item of the key, as text to compare: at the application and module scales its folder with every folder and class under it, else the class of the key; null where the shape model holds neither.
export const readTheClassOrFolderOfTheItem = (shapeModel, key) => {
  if (PLACEMENT_SCALES.has(key.scale)) {
    const foldersAndClasses = [...shapeModel.folders.filter(folder => isInTheFolder(getFolderPath(folder), key.displayName)), ...shapeModel.classes.filter(theClass => isInTheFolder(theClass.file || "", key.displayName))];
    return foldersAndClasses.length ? { description: `the folder ${key.displayName}`, text: JSON.stringify(foldersAndClasses) } : null;
  }
  const theClass = findClassOfTheFinding(shapeModel, key.displayName, key.scale, key.file);
  return theClass ? { description: `the class ${theClass.name}`, text: JSON.stringify(theClass) } : null;
};

const readTheTreeOfTheShapeModel = shapeModel => ({ description: "the tree", text: JSON.stringify({ folders: shapeModel.folders, classes: shapeModel.classes }) });

// The class or folder of the item where the next shape model holds it as the shape model before it does, so a change of another class or folder never counts as a change aimed at the item; the whole tree where neither shape model holds a class or folder of the item; null where it changed.
const describeTheUnchangedClassOrFolder = (shapeModel, nextShapeModel, key) => {
  const judged = readTheClassOrFolderOfTheItem(shapeModel, key);
  const nextJudged = readTheClassOrFolderOfTheItem(nextShapeModel, key);
  if (!judged && !nextJudged) {
    const tree = readTheTreeOfTheShapeModel(shapeModel);
    return tree.text === readTheTreeOfTheShapeModel(nextShapeModel).text ? tree.description : null;
  }
  return judged && nextJudged && judged.text === nextJudged.text ? judged.description : null;
};

// The change tried in 1 earlier shape run: the item of that run with the same key, the closedBy of its object, and a class or folder of the item that changed in the next shape run.
const traceTheChangeTried = (model, key, shapeRunOfNumberMap, run) => {
  const shapeRun = shapeRunOfNumberMap.get(run);
  if (!shapeRun) return { problem: `shape run ${run} is not given as --shape-review` };

  const item = shapeRun.run.items.find(other => other.findings.some(itemFinding => isAFindingToClose(itemFinding) && holdsTheKey(itemFinding, key)));
  if (!item) return { problem: `shape run ${run} did not keep ${describeTheKey(key)} outside an item to consider` };
  const object = readList(model.decisions.findings).find(other => other.run === run && other.number === item.number);
  if (!object || !isAText(object.closedBy)) return { problem: `the object of the item ${item.number} of shape run ${run} holds no closedBy, so no change of the tree was aimed at it` };

  const nextShapeRun = shapeRunOfNumberMap.get(run + 1);
  if (!nextShapeRun) return { problem: `shape run ${run + 1} is not given as --shape-review` };
  if (!shapeRun.shapeModel || !nextShapeRun.shapeModel) return { problem: `shape run ${run} or ${run + 1} holds no ${SHAPE_MODEL_FILE}, so the script cannot show that the tree changed` };
  const unchanged = describeTheUnchangedClassOrFolder(shapeRun.shapeModel, nextShapeRun.shapeModel, key);
  if (unchanged) return { problem: `shape run ${run + 1} judged ${unchanged} as shape run ${run} judged it, so the change of the item ${item.number} of shape run ${run} never reached ${unchanged}` };
  return { changeTried: { run, number: item.number, change: object.closedBy } };
};

// The changes tried on 1 finding key in the CHANGES_TRIED shape runs before the given run, oldest first, or the first fact that fails.
const traceTheChangesTried = (model, key, shapeRunOfNumberMap, run) => {
  const changesTried = [];
  for (let earlierRun = run - CHANGES_TRIED; earlierRun < run; earlierRun++) {
    const traced = traceTheChangeTried(model, key, shapeRunOfNumberMap, earlierRun);
    if (traced.problem) return { problem: traced.problem };
    changesTried.push(traced.changeTried);
  }
  return { changesTried };
};

// The proof of an item that does not close, from the shape-run folders: it stands in the last shape run, and each of the CHANGES_TRIED shape runs before it kept its key after a change of the tree aimed at it.
export const traceTheItemThatDoesNotClose = (model, finding, shapeRuns) => {
  const shapeRunOfNumberMap = new Map(shapeRuns.map(shapeRun => [shapeRun.number, shapeRun]));
  const lastShapeRun = Math.max(0, ...shapeRunOfNumberMap.keys());
  if (finding.run !== lastShapeRun) return { problem: `shape run ${lastShapeRun} is the last shape run, so the shape loop went on after shape run ${finding.run}` };
  if (finding.run <= CHANGES_TRIED) return { problem: `${finding.run - 1} shape run(s) stand before shape run ${finding.run}, and the stop needs ${CHANGES_TRIED} changes tried, each judged by a later shape run` };
  const item = shapeRunOfNumberMap.get(finding.run).run.items.find(other => other.number === finding.number);
  if (!item) return { problem: `shape run ${finding.run} holds no item ${finding.number}` };

  const { key, problem, isAnItemToConsider } = readTheKeyOfTheItem(item, finding);
  if (problem) return { problem, isAnItemToConsider };
  const { changesTried, problem: changeProblem } = traceTheChangesTried(model, key, shapeRunOfNumberMap, finding.run);
  if (changeProblem) return { problem: changeProblem };
  return { proof: { run: finding.run, number: finding.number, displayName: key.displayName, check: key.check, says: finding.doesNotClose, changesTried } };
};

const listObjectsWithTheEnding = model => readList(model.decisions.findings)
  .map((finding, at) => ({ finding, path: `decisions.findings[${at}].doesNotClose` }))
  .filter(({ finding }) => holdsDoesNotClose(finding));

const describeTheChangesTried = changesTried => changesTried.map(changeTried => `shape run ${changeTried.run}, item ${changeTried.number}: ${changeTried.change}`).join("; ");

// A stop without its proof is refused, because the shape loop has no ceiling of its own; a proven stop with no decided reason is a question for the user, and in autonomous mode the plan ends with the outcome stop.
export const findItemsThatDoNotCloseDefects = (model, shapeRuns) => listObjectsWithTheEnding(model).flatMap(({ finding, path: findingPath }) => {
  const { proof, problem, isAnItemToConsider } = traceTheItemThatDoesNotClose(model, finding, shapeRuns);
  if (problem) return [createDefect(DEFECT_CODES.DOES_NOT_CLOSE_WITHOUT_PROOF, findingPath, `${describeTheItem(finding)} holds doesNotClose, and ${problem}; ${isAnItemToConsider ? ANSWER_OF_AN_ITEM_TO_CONSIDER : "change the tree for the item and run the next shape run"}`)];
  if (holdsADecidedReason(finding)) return [];
  return [createQuestionDefect(DEFECT_CODES.ITEM_DOES_NOT_CLOSE, findingPath, `${describeTheItem(finding)} keeps ${describeTheKey(proof)} after ${CHANGES_TRIED} changes of the tree, ${describeTheChangesTried(proof.changesTried)}, so the shape loop ends on it; ask the user with the changes tried, or where no user can answer, the plan ends with the outcome stop`)];
});

// The proven items that do not close and hold no decided reason, each with its finding key and the changes tried, as outcome.json lists them.
export const listItemsThatDoNotClose = (model, shapeRuns) => listObjectsWithTheEnding(model)
  .filter(({ finding }) => !holdsADecidedReason(finding))
  .map(({ finding }) => traceTheItemThatDoesNotClose(model, finding, shapeRuns).proof)
  .filter(Boolean);

// An object answers a proven item where it holds a decided reason, where it leaves the item outside the change, which the findings check verifies against the current tree, or where it ends the loop with doesNotClose in the last shape run; a cause the change did not add is no item the change can close.
const isAnsweredOnTheObject = (model, run, number, key, lastShapeRun) => readList(model.decisions.findings)
  .filter(object => object.run === run && object.number === number && (object.check === undefined || object.check === key.check))
  .some(object => holdsADecidedReason(object) || object.reason === OUTSIDE_THE_CHANGE || (run === lastShapeRun && holdsDoesNotClose(object)));

// Every item of a shape run whose proof is complete, so the designer never judges convergence itself: the plan ends on it with item-does-not-close, and a plan ready or a later shape run over it, unanswered, is a defect.
export const findProvenItemDefects = (model, shapeRuns) => {
  const shapeRunOfNumberMap = new Map(shapeRuns.map(shapeRun => [shapeRun.number, shapeRun]));
  const lastShapeRun = Math.max(0, ...shapeRunOfNumberMap.keys());
  const defects = [];
  for (const shapeRun of shapeRuns.filter(other => other.number > CHANGES_TRIED)) {
    for (const item of shapeRun.run.items) {
      for (const key of listKeysOfTheItem(item)) {
        const { changesTried } = traceTheChangesTried(model, key, shapeRunOfNumberMap, shapeRun.number);
        if (!changesTried || isAnsweredOnTheObject(model, shapeRun.number, item.number, key, lastShapeRun)) continue;
        const later = shapeRun.number < lastShapeRun ? `, and shape run ${lastShapeRun} judged a later tree over it` : "";
        defects.push(createDefect(DEFECT_CODES.PROVEN_ITEM_NOT_STOPPED, `shape run ${shapeRun.number} item ${item.number}`, `the item ${item.number} of shape run ${shapeRun.number} keeps ${describeTheKey(key)} after ${CHANGES_TRIED} changes of the tree, ${describeTheChangesTried(changesTried)}${later}, so the plan ends with item-does-not-close: write doesNotClose on its object and run no further shape run on it, or ${OUTSIDE_THE_CHANGE} where the cause of its claim stands in the base commit, or in the mode with a user ask the user with the changes tried`));
      }
    }
  }
  return defects;
};

export const holdsAnItemThatDoesNotClose = model => listObjectsWithTheEnding(model).length > 0;

// A closedBy names a change that a shape run judged, and the stop leaves no shape run after the last one, so in autonomous mode a proven item that does not close makes every closedBy of the last shape run a change that no shape run judged.
export const findUnjudgedChangeDefects = (model, shapeRuns, isAutonomous) => {
  if (!isAutonomous || !listItemsThatDoNotClose(model, shapeRuns).length) return [];

  const lastShapeRun = Math.max(0, ...shapeRuns.map(shapeRun => shapeRun.number));
  return readList(model.decisions.findings)
    .map((finding, at) => ({ finding, path: `decisions.findings[${at}].closedBy` }))
    .filter(({ finding }) => finding.run === lastShapeRun && isAText(finding.closedBy) && !holdsDoesNotClose(finding))
    .map(({ finding, path: findingPath }) => createDefect(DEFECT_CODES.STOP_WITH_UNJUDGED_CHANGE, findingPath, `${describeTheItem(finding)} holds closedBy, and the plan ends with the outcome stop, so no shape run judges that change; leave the change out of the model and keep the tree as shape run ${lastShapeRun} judged it, or give the item a reason class with says`));
};
