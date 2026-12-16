import { KINDS, isATestFileOfTheModel, isAText, isAnInterface, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { LOST_KINDS, isAProductionSourceFile, listLostTextsOfTheMethod, listStatementTexts, listStatementTextsOfAThrowingBody, readMethodBodyOfNameMap } from "../written/KeptBehavior.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { isAConstructor } from "./SimplestForm.mjs";

const KINDS_IN_THE_CURRENT_TREE = new Set([KINDS.MODIFIED, KINDS.MOVED]);

const ASSIGNED_NAME = /([A-Za-z_$][\w$]*)\s*=(?![=>])/;

// The label of a switch in Java, Kotlin, JavaScript and TypeScript, with the constants it names.
const CASE_LABEL = /\bcase\s+([\w$.,\s]+?)\s*(?:->|:)/g;

const holdsTheWord = (text, word) => new RegExp(`(?<![\\w$])${word.replace(/[$]/g, "\\$&")}(?![\\w$])`).test(text);

const listStatementsThatUseTheAssignedName = (statements, statement) => {
  const assignedName = ASSIGNED_NAME.exec(statement)?.[1];
  return assignedName ? statements.filter(other => other !== statement && holdsTheWord(other, assignedName)) : [];
};

const readLabelledConstants = statement => {
  const lastLabel = [...statement.matchAll(CASE_LABEL)].at(-1);
  return lastLabel ? lastLabel[1].split(",").map(constant => constant.trim().split(".").pop()) : [];
};

const isAFailureText = statementText => listLostTextsOfTheMethod("", "", [statementText], []).some(text => text.kind === LOST_KINDS.FAILURE_TEXT);

const readFailureTextsOfTheStatement = (statements, statement) => {
  if (!listStatementTexts(statement).length) return [];

  const [statementText] = listStatementTextsOfAThrowingBody([statement, ...listStatementsThatUseTheAssignedName(statements, statement)].join(";"));
  return isAFailureText(statementText) ? [statementText] : [];
};

const listFailures = body => {
  const statements = body.split(";");
  return statements.flatMap(statement => readFailureTextsOfTheStatement(statements, statement).map(statementText => ({ statementText, constants: readLabelledConstants(statement) })));
};

const listRemovedNames = model => new Set(model.classes.flatMap(theClass => readList(theClass.removed)));

const isOfRemovedConstantsOnly = (failure, removedNames) => failure.constants.length > 0 && failure.constants.every(constant => removedNames.has(constant));

const listBodilessMethodsReachedFrom = (model, theClass, method) => {
  const reachedInOtherClasses = readList(method.calls).filter(isAText)
    .map(called => ({ owner: model.findClass(called), reached: model.findMethod(called) }))
    .filter(({ owner, reached }) => reached && !isAnInterface(owner));
  const reachedInTheClass = readList(theClass.methods)
    .filter(other => other !== method && isAText(other.name) && holdsTheWord(method.body, other.name))
    .map(reached => ({ owner: theClass, reached }));
  return [...reachedInOtherClasses, ...reachedInTheClass].filter(({ reached }) => !isAText(reached.body));
};

const readTreeBody = (model, currentTree, theClass, method) => {
  const file = isAText(theClass.file) ? readTreeFileOfTheClass(model, theClass) : null;
  const text = isAText(file) ? currentTree.readFileText(file) : null;
  return isAText(text) ? readMethodBodyOfNameMap(text).get(isAText(method.oldName) ? method.oldName : method.name) : undefined;
};

const findLostTextsOfTheMethod = (model, currentTree, theClass, method, { removedNames, modelStatementTexts }) => {
  const treeBody = readTreeBody(model, currentTree, theClass, method);
  if (treeBody === undefined) return [];

  const failures = listFailures(treeBody).filter(failure => !isOfRemovedConstantsOnly(failure, removedNames));
  const shownFailureCount = listFailures(method.body).length;
  if (!failures.length || shownFailureCount >= failures.length) return [];

  const reachedTreeBodies = listBodilessMethodsReachedFrom(model, theClass, method).map(({ owner, reached }) => readTreeBody(model, currentTree, owner, reached));
  if (reachedTreeBodies.includes(undefined)) return [];
  return listLostTextsOfTheMethod(theClass.file, method.name, failures.map(failure => failure.statementText), [...modelStatementTexts, ...reachedTreeBodies.flatMap(listStatementTexts)]);
};

const listCodeTextsOfTheModel = model => [
  ...model.classes.flatMap(theClass => readList(theClass.fields)).map(field => field.value),
  ...model.listMethodsWithClass().map(({ method }) => method.body),
].filter(isAText);

const isReadForTheLostTexts = (model, theClass) => isAText(theClass.file)
  && KINDS_IN_THE_CURRENT_TREE.has(model.getKindOfClass(theClass))
  && isAProductionSourceFile(theClass.file)
  && !isATestFileOfTheModel(model, theClass.file);

const describeTheLoss = lostText => `${lostText.says} in the body that the model gives for it, and no other body of the model holds it, so the writer writes the method without it; keep the text in a body of the model, or answer under scriptCases with the method that now gives this failure in other words, or with why the case cannot be reached (correctness.md §10)`;

export const findLostTextOfBodyDefects = (model, currentTree) => {
  const removedNames = listRemovedNames(model);
  const modelStatementTexts = listCodeTextsOfTheModel(model).flatMap(listStatementTexts);
  return model.listMethodsWithClass()
    .filter(({ theClass, method }) => isReadForTheLostTexts(model, theClass) && isAText(method.body) && !isMarkedUnchanged(method) && !isAConstructor(theClass, method))
    .flatMap(({ theClass, method }) => findLostTextsOfTheMethod(model, currentTree, theClass, method, { removedNames, modelStatementTexts })
      .map(lostText => createRecheckDefect(DEFECT_CODES.BODY_LOSES_A_TEXT, model.getMethodPath(theClass, method), describeTheLoss(lostText))));
};
