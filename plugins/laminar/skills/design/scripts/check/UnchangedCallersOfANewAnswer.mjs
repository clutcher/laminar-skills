import { KINDS, isATestFileOfTheModel, isAText, isMarkedUnchanged, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { splitAtTopLevelCommas } from "../model/TypeArguments.mjs";
import { isAProductionSourceFile, readMethodBodyOfNameMap } from "../written/KeptBehavior.mjs";
import { readDeclaredFieldNames } from "./DeclaredFields.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { gainsTheNullableMark } from "./NullableMarks.mjs";

const KINDS_IN_THE_CURRENT_TREE = new Set([KINDS.MODIFIED, KINDS.MOVED]);

const RETURNS_NOTHING = /^(?:void|Unit|None|undefined|(?:Promise|Task|CompletableFuture)\s*<\s*(?:void|Void|undefined)\s*>)?$/;

const PRIVATE_VISIBILITY = "private";

const CLOSED_SET_KIND_WORD = "enum";

const SELF_WORDS = new Set(["this", "self", "super"]);

const escapeTheName = name => name.replace(/[$]/g, "\\$&");

const readCurrentName = member => (isAText(member.oldName) ? member.oldName : member.name);

const readSimpleName = className => className.split(".").pop();

const countParameters = parameterText => splitAtTopLevelCommas(parameterText).filter(isAText).length;

const answeredNothing = (currentTree, file, method) => {
  const parameterCount = readList(method.parameters).length;
  const returnTypes = currentTree.listSignatureTextsOf(file, readCurrentName(method))
    .filter(signature => signature.returnTypeText !== null && countParameters(signature.parameterText) === parameterCount)
    .map(signature => signature.returnTypeText.trim());
  return returnTypes.length > 0 && returnTypes.every(returnType => RETURNS_NOTHING.test(returnType));
};

const listAddedConstants = (model, currentTree, closedSet) => {
  if (!closedSet || closedSet.kindWord !== CLOSED_SET_KIND_WORD || !KINDS_IN_THE_CURRENT_TREE.has(model.getKindOfClass(closedSet))) return [];

  const file = readTreeFileOfTheClass(model, closedSet);
  const text = currentTree.readFileText(file);
  const declaredNames = isAText(text) ? readDeclaredFieldNames(text, file, closedSet.name) : null;
  return declaredNames === null ? [] : readList(closedSet.fields).filter(field => isAText(field.name) && !isAText(field.oldName) && !declaredNames.has(field.name)).map(field => field.name);
};

const describeTheNewAnswer = (model, currentTree, theClass, method) => {
  const file = readTreeFileOfTheClass(model, theClass);
  if (!RETURNS_NOTHING.test(String(method.returns || "").trim()) && answeredNothing(currentTree, file, method)) return `returns ${method.returns} and returned nothing before`;
  if (gainsTheNullableMark(model, theClass, method, currentTree)) return `returns ${method.returns} and could not return a missing value before`;

  const addedConstants = listAddedConstants(model, currentTree, model.findClassOfTheType(readHeadTypeName(method.returns), theClass));
  const answeredConstants = isAText(method.body) ? addedConstants.filter(name => method.body.includes(name)) : addedConstants;
  return answeredConstants.length ? `can return ${answeredConstants.join(" and ")}, which ${method.returns} did not hold before` : "";
};

const listReceiverNames = (text, className) => new Set([...text.matchAll(new RegExp(`(?<![\\w$])${escapeTheName(className)}(?:<[^;(){}]*?>)?\\s+([A-Za-z_$][\\w$]*)|([A-Za-z_$][\\w$]*)\\s*[?!]?\\s*:\\s*${escapeTheName(className)}(?![\\w$])`, "g"))].map(match => match[1] ?? match[2]));

const isACallOnTheClass = (receiverName, receiverNames, className) => receiverNames.has(receiverName) || receiverName === className;

const findNameOfTheMethodAt = (methodBodyOfNameMap, text, at) => {
  for (const [name, bodyText] of methodBodyOfNameMap) {
    const bodyAt = text.indexOf(bodyText);
    if (bodyAt <= at && at < bodyAt + bodyText.length) return name;
  }
  return "";
};

const listCallsInTheFile = (text, className, methodName) => {
  const receiverNames = listReceiverNames(text, className);
  const methodBodyOfNameMap = readMethodBodyOfNameMap(text);
  return [...text.matchAll(new RegExp(`(?<![\\w$])([A-Za-z_$][\\w$]*)\\s*\\??\\.\\s*${escapeTheName(methodName)}\\s*\\(`, "g"))]
    .filter(call => !SELF_WORDS.has(call[1]) && isACallOnTheClass(call[1], receiverNames, className))
    .map(call => ({ callerName: findNameOfTheMethodAt(methodBodyOfNameMap, text, call.index), lineNumber: text.slice(0, call.index).split("\n").length }));
};

const isAChangedCaller = (model, file, callerName) => model.classes
  .filter(theClass => isAText(theClass.file) && readTreeFileOfTheClass(model, theClass) === file)
  .some(theClass => model.isRemovedClass(theClass)
    || readList(theClass.removed).includes(callerName)
    || readList(theClass.methods).some(method => readCurrentName(method) === callerName && !isMarkedUnchanged(method)));

const isARemovedFile = (model, file) => model.findInnerAbstractionOfTheFile(file)?.kind === KINDS.REMOVED || model.listRemovedFolderPaths().some(folderPath => file.startsWith(folderPath));

const listUnchangedCallers = (model, currentTree, theClass, method) => {
  const className = readSimpleName(isAText(theClass.oldName) ? theClass.oldName : theClass.name);
  const methodName = readCurrentName(method);
  const classFile = readTreeFileOfTheClass(model, theClass);
  return currentTree.listFilesThatReferToTheClass([className, methodName], className, classFile)
    .filter(file => file !== classFile && isAProductionSourceFile(file) && !isARemovedFile(model, file))
    .flatMap(file => listCallsInTheFile(currentTree.readFileText(file), className, methodName).map(call => ({ ...call, file })))
    .filter(({ file, callerName }) => !isAChangedCaller(model, file, callerName));
};

const readNameOfTheFile = file => file.split("/").pop().replace(/\.[^.]*$/, "");

const describeTheCaller = ({ file, callerName, lineNumber }) => `${readNameOfTheFile(file)}${callerName ? `#${callerName}` : ""} (${file} line ${lineNumber})`;

const describeTheCase = (displayName, newAnswer, callers) => `${displayName} ${newAnswer}, and the model leaves ${callers.map(describeTheCaller).join(" and ")} as it is, so a caller goes on as if the work were done also where the new answer says that it was not; write in the model what each caller does with the new answer, or answer under scriptCases with a reason that names each caller and says why it may ignore the answer`;

const namesEveryCaller = callers => (_model, _theClass, reason) => callers.every(({ file, callerName }) => String(reason || "").includes(callerName || readNameOfTheFile(file)));

const isReadForItsAnswer = (model, theClass) => isAText(theClass.file)
  && KINDS_IN_THE_CURRENT_TREE.has(model.getKindOfClass(theClass))
  && isAProductionSourceFile(theClass.file)
  && !isATestFileOfTheModel(model, theClass.file);

export const findUnchangedCallerOfANewAnswerDefects = (model, currentTree) => model.listMethodsWithClass()
  .filter(({ theClass, method }) => isReadForItsAnswer(model, theClass) && isAText(method.name) && !isMarkedUnchanged(method) && method.visibility !== PRIVATE_VISIBILITY)
  .flatMap(({ theClass, method, displayName }) => {
    const newAnswer = describeTheNewAnswer(model, currentTree, theClass, method);
    const callers = newAnswer ? listUnchangedCallers(model, currentTree, theClass, method) : [];
    if (!callers.length) return [];
    return [{ ...createRecheckDefect(DEFECT_CODES.UNCHANGED_CALLER_OF_A_NEW_ANSWER, `${model.getMethodPath(theClass, method)}.returns`, describeTheCase(displayName, newAnswer, callers)), answerTest: namesEveryCaller(callers) }];
  });
