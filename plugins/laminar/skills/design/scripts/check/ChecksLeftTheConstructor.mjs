import path from "node:path";
import { KINDS, isAText, isATestFileOfTheModel, readList } from "../model/DesignModel.mjs";
import { listDeclaredMethods } from "./DeclaredMethods.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { findExitChain } from "./ExitReach.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";

const SCRIPT_CONSTRUCTOR_NAME = "constructor";

const escapeTheName = name => name.replace(/[$]/g, "\\$");

const holdsACallOf = (text, name) => new RegExp(`(^|[^\\w$])${escapeTheName(name)}\\s*\\(`).test(text);

const holdsAConstructorCallOf = (text, className) => new RegExp(`(^|[^\\w$.])(?:new\\s+)?${escapeTheName(className)}\\s*\\(`).test(text);

const readSimpleClassName = theClass => String(theClass.name || "").split(".").pop();

const readMethodNameOfTheDisplayName = displayName => displayName.split("#").pop();

const readClassNameOfTheFile = file => path.posix.basename(file).replace(/\.[^.]+$/, "");

const isAConstructorOf = (method, simpleName) => method.name === simpleName || method.name === SCRIPT_CONSTRUCTOR_NAME;

const callsTheRemovedMethodInItsConstructor = (model, theClass, removedName, currentTree) => {
  const file = readTreeFileOfTheClass(model, theClass);
  const text = currentTree.readFileText(file);
  if (!isAText(text)) return false;

  const simpleName = readSimpleClassName(theClass);
  return (listDeclaredMethods(text, file, simpleName) || []).some(method => isAConstructorOf(method, simpleName) && holdsACallOf(method.bodyText, removedName));
};

const findTheOwnerEntry = (model, ownerName) => readList(model.decisions.owners).find(owner => isAText(owner.owner) && model.normalizeName(owner.owner) === ownerName) || null;

const listNamesThatReachTheOwner = (model, ownerName, ownerEntry) => {
  const reachingNames = new Set([ownerName, ...readList(ownerEntry.callers).filter(isAText).map(caller => model.normalizeName(caller))]);
  for (const { method, displayName } of model.listMethodsWithClass()) {
    if (readList(method.calls).filter(isAText).some(called => model.normalizeName(called) === ownerName)) reachingNames.add(displayName);
  }
  return reachingNames;
};

const callsANameThatReaches = (bodyText, reachingNames) => [...reachingNames].some(name => holdsACallOf(bodyText, readMethodNameOfTheDisplayName(name)));

const reachesTheOwner = (model, builder, reachingNames) => reachingNames.has(builder.displayName)
  || callsANameThatReaches(builder.bodyText, reachingNames)
  || (builder.inTheModel && findExitChain(model, builder.displayName, reachingNames) !== null);

const isGuardedByAnotherMethodOfTheClass = (builder, reachingNames) => builder.methodsOfTheClass.some(classMethod => classMethod.name !== builder.methodName
  && holdsACallOf(classMethod.bodyText, builder.methodName)
  && callsANameThatReaches(classMethod.bodyText, reachingNames));

const listModelBuilders = (model, theClass) => {
  const simpleName = readSimpleClassName(theClass);
  const constructorName = `${simpleName}#${simpleName}`;
  const builders = [];
  for (const { theClass: builderClass, method, displayName } of model.listMethodsWithClass()) {
    if (builderClass === theClass || model.isRemovedClass(builderClass) || isATestFileOfTheModel(model, builderClass.file)) continue;

    const bodyText = isAText(method.body) ? method.body : "";
    const callsTheConstructor = readList(method.calls).some(called => called === constructorName) || holdsAConstructorCallOf(bodyText, simpleName);
    if (!callsTheConstructor) continue;
    const methodsOfTheClass = readList(builderClass.methods).map(classMethod => ({ name: classMethod.name, bodyText: isAText(classMethod.body) ? classMethod.body : "" }));
    builders.push({ displayName, methodName: method.name, bodyText, methodsOfTheClass, inTheModel: true });
  }
  return builders;
};

const isWrittenByTheModel = (model, className, methodName) => {
  const modelClass = model.findClass(className);
  if (!modelClass) return false;
  if (model.isRemovedClass(modelClass) || readList(modelClass.removed).includes(methodName)) return true;
  return readList(modelClass.methods).some(method => method.name === methodName && isAText(method.body));
};

const listTreeBuilders = (model, theClass, currentTree) => {
  const simpleName = readSimpleClassName(theClass);
  const classFile = readTreeFileOfTheClass(model, theClass);
  const builders = [];
  for (const file of currentTree.listFilesThatHoldEveryWord([simpleName])) {
    if (file === classFile || isATestFileOfTheModel(model, file) || model.findInnerAbstractionOfTheFile(file)?.kind === KINDS.REMOVED) continue;

    const className = readClassNameOfTheFile(file);
    const methods = listDeclaredMethods(currentTree.readFileText(file) || "", file, className) || [];
    for (const method of methods) {
      if (!holdsAConstructorCallOf(method.bodyText, simpleName) || isWrittenByTheModel(model, className, method.name)) continue;
      builders.push({ displayName: `${className}#${method.name}`, methodName: method.name, bodyText: method.bodyText, methodsOfTheClass: methods, inTheModel: false });
    }
  }
  return builders;
};

const describeTheCheck = (className, removedName, ownerName, builderNames) => `${className} no longer calls ${removedName} in its constructor, and ${ownerName} takes that check, but these paths build a ${className} and reach no caller of ${ownerName}: ${builderNames.join(", ")}; list each such path under the callers of ${ownerName}, keep the check in the constructor, or let a declarative constraint of the storage framework hold it`;

export const findCheckLeftTheConstructorDefects = (model, currentTree) => {
  const defects = [];
  for (const theClass of model.listClassesOfModifiedFiles()) {
    for (const replacement of readList(theClass.replacedBy)) {
      if (!isAText(replacement.removed) || !isAText(replacement.by) || !callsTheRemovedMethodInItsConstructor(model, theClass, replacement.removed, currentTree)) continue;

      const ownerName = model.normalizeName(replacement.by);
      const ownerEntry = findTheOwnerEntry(model, ownerName);
      if (!ownerEntry) continue;

      const reachingNames = listNamesThatReachTheOwner(model, ownerName, ownerEntry);
      const unguardedNames = [...listModelBuilders(model, theClass), ...listTreeBuilders(model, theClass, currentTree)]
        .filter(builder => !reachesTheOwner(model, builder, reachingNames) && !isGuardedByAnotherMethodOfTheClass(builder, reachingNames))
        .map(builder => builder.displayName);
      if (unguardedNames.length) defects.push(createRecheckDefect(DEFECT_CODES.CHECK_LEFT_THE_CONSTRUCTOR, model.getClassPath(theClass), describeTheCheck(model.getClassDisplayName(theClass), replacement.removed, ownerName, [...new Set(unguardedNames)])));
    }
  }
  return defects;
};
