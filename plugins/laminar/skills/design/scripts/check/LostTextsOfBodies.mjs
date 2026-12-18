import path from "node:path";
import { KINDS, isATestFileOfTheModel, isAText, isAnInterface, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { LOST_KINDS, isAProductionSourceFile, listLostTextsOfTheMethod, listStatementTexts, listStatementTextsOfAThrowingBody, readMethodBodyOfNameMap } from "../written/KeptBehavior.mjs";
import { DEFECT_CODES, createDefect, createRecheckDefect } from "./DesignDefect.mjs";
import { isKeptByTheModel, listKeptTestFiles } from "./KeptTestsOfReplacedFailures.mjs";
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

const QUOTED_TEXT = /"((?:[^"\\\n]|\\.)*)"/g;

const listQuotedTexts = code => [...code.matchAll(QUOTED_TEXT)].map(match => match[1]).filter(text => /[A-Za-z]/.test(text));

const readFailureTextsOfTheStatement = (statements, statement) => {
  if (!listStatementTexts(statement).length) return [];

  const joinedStatements = [statement, ...listStatementsThatUseTheAssignedName(statements, statement)].join(";");
  const [statementText] = listStatementTextsOfAThrowingBody(joinedStatements);
  return isAFailureText(statementText) ? [{ statementText, pieces: listQuotedTexts(joinedStatements) }] : [];
};

const listFailures = body => {
  const statements = body.split(";");
  return statements.flatMap(statement => readFailureTextsOfTheStatement(statements, statement).map(({ statementText, pieces }) => ({ statementText, pieces, constants: readLabelledConstants(statement) })));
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
  const keptStatementTexts = [...modelStatementTexts, ...reachedTreeBodies.flatMap(listStatementTexts)];
  return failures.flatMap(failure => listLostTextsOfTheMethod(theClass.file, method.name, [failure.statementText], keptStatementTexts).map(lostText => ({ lostText, pieces: failure.pieces })));
};

const listCodeTextsOfTheModel = model => [
  ...model.classes.flatMap(theClass => readList(theClass.fields)).map(field => field.value),
  ...model.listMethodsWithClass().map(({ method }) => method.body),
].filter(isAText);

const isReadForTheLostTexts = (model, theClass) => isAText(theClass.file)
  && KINDS_IN_THE_CURRENT_TREE.has(model.getKindOfClass(theClass))
  && isAProductionSourceFile(theClass.file)
  && !isATestFileOfTheModel(model, theClass.file);

const COMMENT_LINE = /^\s*(?:\/\/|\*|\/\*)/;

const WORDS_OF_A_FAILURE_TEXT = 2;

const countWords = pieces => pieces.join(" ").split(/\s+/).filter(word => /[A-Za-z]/.test(word)).length;

// The name of the test that holds the line: the nearest declaration above it, as void name( in Java and Kotlin or a test( or it( call of JavaScript and TypeScript.
const TEST_DECLARATION = /\b(?:void|fun|def)\s+([A-Za-z_$][\w$]*)\s*\(|\b(?:it|test)\s*\(\s*["'`]([^"'`]+)["'`]/;

const readNameOfTheTestAt = (lines, lineAt) => {
  for (let at = lineAt; at >= 0; at -= 1) {
    const declaration = TEST_DECLARATION.exec(lines[at]);
    if (declaration) return declaration[1] ?? declaration[2];
  }
  return null;
};

const holdsEveryPiece = (line, pieces) => listQuotedTexts(line).some(quotedText => pieces.every(piece => quotedText.includes(piece)));

// The lines of the test files that the change keeps whose text holds every piece of the lost text, so a test that expects the text reaches the case the body no longer gives, whatever an answer says about the callers.
const listKeptTestLines = (model, currentTree, pieces) => {
  if (countWords(pieces) < WORDS_OF_A_FAILURE_TEXT) return [];

  return listKeptTestFiles(model, currentTree).flatMap(file => {
    const lines = (currentTree.readFileText(file) ?? "").split("\n");
    return lines.flatMap((line, lineAt) => {
      if (COMMENT_LINE.test(line) || !holdsEveryPiece(line, pieces)) return [];

      const name = readNameOfTheTestAt(lines, lineAt);
      return name === null || isKeptByTheModel(model, file, name) ? [{ file, line: lineAt + 1, name }] : [];
    });
  });
};

const describeTheTestLine = ({ file, line }) => `${path.posix.basename(file)}:${line}`;

const describeTheLoss = lostText => `${lostText.says} in the body that the model gives for it, and no other body of the model holds it, so the writer writes the method without it; keep the text in a body of the model, or answer under scriptCases with the method that now gives this failure in other words, or with why the case cannot be reached (correctness.md §10)`;

const describeTheLossOfAKeptTest = (lostText, testLines) => `${lostText.says} in the body that the model gives for it, and ${testLines.map(describeTheTestLine).join(", ")} of a test that the model keeps expects it, so that test reaches the case and no answer closes it; keep the text in a body of the model, or remove the test under tests.removed (correctness.md §10)`;

const listLossesOfBodies = (model, currentTree) => {
  const removedNames = listRemovedNames(model);
  const modelStatementTexts = listCodeTextsOfTheModel(model).flatMap(listStatementTexts);
  return model.listMethodsWithClass()
    .filter(({ theClass, method }) => isReadForTheLostTexts(model, theClass) && isAText(method.body) && !isMarkedUnchanged(method) && !isAConstructor(theClass, method))
    .flatMap(({ theClass, method }) => findLostTextsOfTheMethod(model, currentTree, theClass, method, { removedNames, modelStatementTexts })
      .map(({ lostText, pieces }) => ({ theClass, method, lostText, testLines: listKeptTestLines(model, currentTree, pieces) })));
};

export const findLostTextOfBodyDefects = (model, currentTree) => listLossesOfBodies(model, currentTree).map(({ theClass, method, lostText, testLines }) => (testLines.length
  ? createDefect(DEFECT_CODES.BODY_LOSES_A_TEXT, model.getMethodPath(theClass, method), describeTheLossOfAKeptTest(lostText, testLines))
  : createRecheckDefect(DEFECT_CODES.BODY_LOSES_A_TEXT, model.getMethodPath(theClass, method), describeTheLoss(lostText))));

// The lines of kept tests that expect the lost text of each method, by the display name of the method, for the answer check beside an answer that the case cannot be reached.
export const listKeptTestLinesOfTheLostTexts = (model, currentTree) => new Map(listLossesOfBodies(model, currentTree)
  .filter(({ testLines }) => testLines.length)
  .map(({ theClass, method, testLines }) => [model.getMethodDisplayName(theClass, method), testLines.map(describeTheTestLine)]));
