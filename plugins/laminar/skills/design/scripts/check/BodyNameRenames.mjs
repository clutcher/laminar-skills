import { isAText, readList, readOldTypeName } from "../model/DesignModel.mjs";
import { listParameterNamesOfTheHead, readBodyStatements, readMethodBodyStatements } from "./BodyCalls.mjs";
import { listDeclaredMethods } from "./DeclaredMethods.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";

export const BODY_NAME_KINDS = Object.freeze({ LOCAL: "local", PARAMETER: "parameter" });

const ASSIGNMENT_MARK = /=(?!=)/;

const ENDS_WITH_ASSIGNMENT = /[^=!<>]=\s*$/;

// A statement split where its line ends with the = of an assignment, as a long declaration is wrapped, is joined again with the line of its value.
const joinWrappedAssignments = statements => {
  const joined = [];
  for (const statement of statements) {
    const before = joined[joined.length - 1];
    if (before && ENDS_WITH_ASSIGNMENT.test(before.text)) joined[joined.length - 1] = { ...before, text: `${before.text} ${statement.text}`, calls: [...before.calls, ...statement.calls] };
    else joined.push(statement);
  }
  return joined;
};

export const readStatementsOfTheMethod = method => joinWrappedAssignments(readMethodBodyStatements(method));

export const readAssignedText = statementText => statementText.slice(ASSIGNMENT_MARK.exec(statementText).index + 1);

export const declaresOneLocalWithAValue = statement => statement.declarations.length === 1 && ASSIGNMENT_MARK.test(statement.text);

const readCallKey = call => (call ? `${call.shape}:${call.className ?? call.memberName}` : "");

// Each local that a body declares with a value, in its order, with the expression that fills it and its outermost call.
const listLocalsOfTheStatements = statements => statements.filter(declaresOneLocalWithAValue).map((statement, at) => ({
  name: statement.declarations[0].name,
  typeText: statement.declarations[0].typeText,
  valueText: readAssignedText(statement.text).replace(/\s+/g, ""),
  callKey: readCallKey(statement.calls[0]),
  at,
}));

// The base local that a model local of another name takes the place of: the one filled by the same expression, else by the same outermost call, the one at the same place first among several; else the one at the same place where both bodies declare as many locals and the 2 have the same type.
const findBaseLocal = (modelLocal, openBaseLocals, hasAsManyLocals) => {
  const filledAlike = openBaseLocals.filter(baseLocal => baseLocal.valueText === modelLocal.valueText);
  const calledAlike = openBaseLocals.filter(baseLocal => modelLocal.callKey && baseLocal.callKey === modelLocal.callKey);
  const matchingLocals = filledAlike.length ? filledAlike : calledAlike;
  const atTheSamePlace = (matchingLocals.length ? matchingLocals : openBaseLocals).find(baseLocal => baseLocal.at === modelLocal.at);
  if (matchingLocals.length) return atTheSamePlace ?? (matchingLocals.length === 1 ? matchingLocals[0] : null);
  return hasAsManyLocals && atTheSamePlace && atTheSamePlace.typeText === modelLocal.typeText ? atTheSamePlace : null;
};

// The locals of the model body that take the place of a base local of another name; a name that both bodies declare is kept, never renamed.
const listLocalRenames = (baseStatements, modelStatements) => {
  const baseLocals = listLocalsOfTheStatements(baseStatements);
  const modelLocals = listLocalsOfTheStatements(modelStatements);
  const baseNames = new Set(baseLocals.map(local => local.name));
  const modelNames = new Set(modelLocals.map(local => local.name));
  const pairedLocals = new Set();
  const renames = [];
  for (const modelLocal of modelLocals.filter(local => !baseNames.has(local.name))) {
    const openBaseLocals = baseLocals.filter(baseLocal => !modelNames.has(baseLocal.name) && !pairedLocals.has(baseLocal));
    const baseLocal = findBaseLocal(modelLocal, openBaseLocals, baseLocals.length === modelLocals.length);
    if (!baseLocal) continue;

    pairedLocals.add(baseLocal);
    renames.push({ kind: BODY_NAME_KINDS.LOCAL, oldName: baseLocal.name, name: modelLocal.name });
  }
  return renames;
};

// The parameters of the model method whose name differs from the base parameter at the same place; a name the base gives at another place is a move, never a rename.
const listParameterRenames = (baseParameterNames, method) => {
  const parameters = readList(method.parameters);
  return parameters.flatMap((parameter, at) => (parameter.name !== baseParameterNames[at] && !baseParameterNames.includes(parameter.name)
    ? [{ kind: BODY_NAME_KINDS.PARAMETER, oldName: baseParameterNames[at], name: parameter.name, at }]
    : []));
};

const readTreeClassName = theClass => (isAText(theClass.oldName) ? readOldTypeName(theClass) : theClass.name);

// The declaration in the current tree of a method of the model: by its oldName or its name, with as many parameters, where exactly 1 such declaration has a body.
const findBaseMethod = (declaredMethods, method) => {
  const baseName = isAText(method.oldName) ? method.oldName : method.name;
  const parameterCount = readList(method.parameters).length;
  const found = declaredMethods.filter(declared => declared.name === baseName && !declared.isBodiless && listParameterNamesOfTheHead(declared.headText, declared.name)?.length === parameterCount);
  return found.length === 1 ? found[0] : null;
};

const listRenamesOfTheMethod = (method, baseMethod) => {
  const parameterRenames = listParameterRenames(listParameterNamesOfTheHead(baseMethod.headText, baseMethod.name), method);
  if (!isAText(method.body)) return parameterRenames;
  return [...parameterRenames, ...listLocalRenames(joinWrappedAssignments(readBodyStatements(baseMethod.bodyText)), readStatementsOfTheMethod(method))];
};

// The locals and the parameters that a method of the model names otherwise than its declaration in the current tree, at the old path where its file moves: a local paired by the expression that fills it or by its place, a parameter by its place. With no current tree, none.
export const listBodyNameRenames = (model, currentTree, isAClassToRead) => {
  if (!currentTree) return [];

  const renames = [];
  for (const theClass of model.classes.filter(isAClassToRead)) {
    const methods = readList(theClass.methods);
    if (!methods.length) continue;
    const file = readTreeFileOfTheClass(model, theClass);
    const text = currentTree.readFileText(file);
    const declaredMethods = isAText(text) ? listDeclaredMethods(text, file, readTreeClassName(theClass)) : null;
    if (!declaredMethods) continue;

    for (const method of methods) {
      const baseMethod = findBaseMethod(declaredMethods, method);
      if (baseMethod) renames.push(...listRenamesOfTheMethod(method, baseMethod).map(rename => ({ ...rename, theClass, method })));
    }
  }
  return renames;
};
