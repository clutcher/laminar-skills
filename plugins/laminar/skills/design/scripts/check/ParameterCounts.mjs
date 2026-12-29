import { isATestFileOfTheModel, isAText, isAnInterface, isMarkedUnchanged, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { readBodyStatements, readMethodBodyStatements } from "./BodyCalls.mjs";
import { listOverriddenRuleIds } from "./CodeStyleNames.mjs";
import { standsInConfig } from "./ConfigApiCalls.mjs";
import { DEFECT_CODES, createDefect, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { isAConstructor, isALanguageCollection } from "./SimplestForm.mjs";
import { MEMBER_WRITES, findTheMemberWrite } from "./WrittenMembers.mjs";

const RULE_ID = "methods.md §12";

const PARAMETER_LIMIT = 4;

const STORED_VALUE = /^(?:(?:this|self)\.[\w$]+|(?:[\w$][\w$<>,.?[\]\s]*\s)?[\w$]+)\s*=(?!=)\s*(.+)$/s;

const CALL_OF_ANOTHER_CONSTRUCTOR = /^(?:super|this)(?:\.__init__)?\s*\(/;

const HEAD_OF_A_CHECK = /^(?:else\s+)?(?:if|elif|for|while)\b\s*/;

const CHECK_OF_A_VALUE = /^(?:else\b\s*:?\s*$|throw\b|raise\b|(?:[\w$]+\.)*(?:require|check|assert|validate)\w*\s*\(|(?:[\w$]+\.)+forEach\s*\(\s*(?:[\w$]+::)?(?:require|check|assert|validate)\w*\s*\))/;

const CREATED_OR_CALLED = /\bnew\s+([\w$.]+)|([\w$]+)\s*\(/g;

const COPY_OR_CHECK_NAME = /^(?:require|check|copy|clone|slice|toList|unmodifiable|freeze|list|tuple|dict|set|frozenset)/;

// The mutable date of Java and JavaScript, which a constructor copies as it copies a collection.
const COPIED_DATE = "Date";

const READ_OF_A_COPIED_DATE = "getTime";

const VALUE_READ_FROM_AN_OBJECT = /^([A-Za-z_$][\w$]*)\s*\.\s*(?![A-Z][A-Z0-9_]*$)[\w$]+\s*(?:\(\s*\))?$/;

const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;

const RECORD_KIND_WORD = "record";

const createsACopy = typeName => isALanguageCollection(typeName) || typeName === COPIED_DATE;

const storesOnlyAValue = valueText => {
  const matches = [...valueText.matchAll(CREATED_OR_CALLED)];
  const createdNames = matches.filter(match => match[1] !== undefined).map(match => match[1]);
  const calledNames = matches.filter(match => match[2] !== undefined && !createdNames.includes(match[2])).map(match => match[2]);
  return createdNames.every(createsACopy) && calledNames.every(name => COPY_OR_CHECK_NAME.test(name) || (name === READ_OF_A_COPIED_DATE && createdNames.includes(COPIED_DATE)));
};

const findEndOfTheHead = (text, startAt) => {
  if (text[startAt] !== "(") return text.indexOf(":", startAt) < 0 ? text.length : text.indexOf(":", startAt) + 1;

  let depth = 0;
  for (let at = startAt; at < text.length; at += 1) {
    if (text[at] === "(") depth += 1;
    if (text[at] === ")") depth -= 1;
    if (depth === 0) return at + 1;
  }
  return text.length;
};

const dropTheBraces = text => text.replace(/^[{}\s]+|[{}\s]+$/g, "");

const dropTheHeadsOfTheChecks = statementText => {
  let text = dropTheBraces(statementText);
  for (let head = HEAD_OF_A_CHECK.exec(text); head; head = HEAD_OF_A_CHECK.exec(text)) text = dropTheBraces(text.slice(findEndOfTheHead(text, head[0].length)));
  return text;
};

const storesOrChecksAValue = statementText => {
  const text = dropTheHeadsOfTheChecks(statementText);
  const storedValue = STORED_VALUE.exec(text);
  if (storedValue) return storesOnlyAValue(storedValue[1]);
  return text === "" || CALL_OF_ANOTHER_CONSTRUCTOR.test(text) || CHECK_OF_A_VALUE.test(text);
};

const dropTheHead = (bodyText, methodName) => bodyText.trim().replace(new RegExp(`^(?:(?:public|protected|private)\\s+)?${methodName.replace(/[$]/g, "\\$&")}\\s*(?:\\([^{]*\\)\\s*)?\\{`), "");

const storesItsValues = method => readBodyStatements(dropTheHead(String(method.body || "").replace(COMMENTS, ""), method.name)).every(statement => storesOrChecksAValue(statement.text));

const isAConstructorThatStores = (theClass, method) => isAConstructor(theClass, method) && (theClass.kindWord === RECORD_KIND_WORD || storesItsValues(method));

const isOnlyARename = (model, currentTree, theClass, method) => isAText(method.oldName)
  && currentTree !== null
  && currentTree.holdsTheTypesOfTheSignature(readTreeFileOfTheClass(model, theClass), { ...method, name: method.oldName });

const listSupertypes = (model, theClass) => [...readList(theClass.implements), ...readList(theClass.extends)]
  .map(readHeadTypeName)
  .filter(isAText)
  .map(typeName => ({ typeName, supertypeClass: model.findClassOfTheType(typeName, theClass) }));

const isReadOnASupertypeOfTheModel = (supertypes, method) => supertypes.some(({ supertypeClass }) => readList(supertypeClass?.methods)
  .some(declared => declared.name === method.name && readList(declared.parameters).length === readList(method.parameters).length));

const listLibrarySupertypeNames = supertypes => supertypes.filter(({ supertypeClass }) => supertypeClass === null).map(({ typeName }) => typeName);

const isWrittenByAFramework = (model, theClass, method) => isAnInterface(theClass)
  && method.static !== true
  && model.getExitNames().has(model.getMethodDisplayName(theClass, method))
  && !model.listImplementationNames(theClass, method).length;

const takesTheArguments = (method, name, argumentCount) => method.name === name && readList(method.parameters).length === argumentCount;

const readNamedTypesOfTheBody = (caller, statements) => [
  ...readList(caller.parameters).map(parameter => ({ name: parameter.name, typeText: parameter.type || "" })),
  ...statements.flatMap(statement => [...statement.declarations, ...statement.loopVariables, ...statement.patternVariables, ...statement.lambdaParameters]),
];

const isAnObjectOfTheClass = (model, callerClass, theClass, namedTypes, name) => {
  const namedInTheBody = namedTypes.filter(named => named.name === name);
  const named = namedInTheBody.length ? namedInTheBody : readList(callerClass.fields).filter(field => field.name === name).map(field => ({ name, typeText: field.type || "" }));
  return named.length > 0 && named.every(({ typeText }) => typeText !== "" && model.findClassOfTheType(readHeadTypeName(typeText), callerClass) === theClass);
};

const reachesTheMethod = (model, theClass, method, { callerClass, namedTypes, call }) => {
  const argumentCount = call.argumentTexts.length;
  if (readList(theClass.methods).filter(other => takesTheArguments(other, method.name, argumentCount)).length !== 1 || readList(method.parameters).length !== argumentCount) return false;
  if (call.shape === "constructor") return isAConstructor(theClass, method) && model.findClassOfTheType(call.className, callerClass) === theClass;
  if (call.memberName !== method.name) return false;
  if (call.shape === "own") return callerClass === theClass;
  if (call.chainLength !== 2) return false;
  if (isAnObjectOfTheClass(model, callerClass, theClass, namedTypes, call.receiver)) return true;
  const isANameOfAValue = namedTypes.some(named => named.name === call.receiver) || readList(callerClass.fields).some(field => field.name === call.receiver);
  return !isANameOfAValue && model.findClassOfTheType(call.receiver, callerClass) === theClass;
};

const groupParametersByFillingObject = (parameters, argumentTexts, objectNames) => {
  const namesByObjectMap = new Map();
  argumentTexts.forEach((argumentText, at) => {
    const objectName = VALUE_READ_FROM_AN_OBJECT.exec(argumentText)?.[1];
    if (objectNames.has(objectName)) namesByObjectMap.set(objectName, [...(namesByObjectMap.get(objectName) || []), parameters[at].name]);
  });
  return [...namesByObjectMap].filter(([, names]) => names.length > 1);
};

const findInputsOfOneObject = (model, theClass, method) => {
  for (const { theClass: callerClass, method: caller, displayName: callerName } of model.listMethodsWithClass()) {
    if (caller === method || !isAText(caller.body) || !caller.body.includes(method.name)) continue;

    const statements = readMethodBodyStatements({ ...caller, body: caller.body.replace(COMMENTS, "") });
    const namedTypes = readNamedTypesOfTheBody(caller, statements);
    const objectNames = new Set(namedTypes.map(({ name }) => name));
    for (const call of statements.flatMap(statement => statement.calls).filter(call => reachesTheMethod(model, theClass, method, { callerClass, namedTypes, call }))) {
      const [inputs] = groupParametersByFillingObject(readList(method.parameters), call.argumentTexts, objectNames);
      if (inputs) return { callerName, objectName: inputs[0], names: inputs[1] };
    }
  }
  return null;
};

const readComparedText = text => String(text).trim().replace(/\s+/g, " ").toLowerCase();

const namesAnotherThingPerParameter = (method, scriptCase) => {
  const unrelatedInputs = readList(scriptCase.unrelatedInputs);
  const things = new Set(unrelatedInputs.filter(input => isAText(input.belongsTo)).map(input => readComparedText(input.belongsTo)));
  const parameterNames = readList(method.parameters).map(parameter => parameter.name);
  return unrelatedInputs.length === parameterNames.length
    && things.size === parameterNames.length
    && parameterNames.every(name => unrelatedInputs.some(input => input.parameter === name));
};

const describeTheLimit = (displayName, method) => `${displayName} takes ${readList(method.parameters).length} parameters, and the limit is ${PARAMETER_LIMIT} or fewer, by code-style ${RULE_ID}`;

const WAYS_OUT = "group the values that travel together into 1 type with a name and pass that type, or move the method into the type that holds most of its values";

const describeTheUnrelatedInputs = inputsOfOneObject => (inputsOfOneObject
  ? `; ${inputsOfOneObject.callerName} reads ${inputsOfOneObject.names.join(" and ")} from ${inputsOfOneObject.objectName}, so the inputs are related and no answer clears this line`
  : "; no reason alone clears this line: where the inputs are unrelated and no grouping can name them, the object under scriptCases holds unrelatedInputs, which names for each parameter another thing of the business it belongs to");

const createTheCaseOfALibrary = (code, path, lead, librarySupertypeNames) => ({
  ...createRecheckDefect(code, path, `${lead}; or answer under scriptCases with the type of the library that dictates this signature, 1 of ${librarySupertypeNames.join(", ")}`),
  answerTest: (_model, _theClass, reason) => librarySupertypeNames.some(typeName => String(reason || "").includes(typeName)),
});

const createTheDefect = (model, theClass, method, { write, librarySupertypeNames }) => {
  const displayName = model.getMethodDisplayName(theClass, method);
  const path = `${model.getMethodPath(theClass, method)}.parameters`;
  const code = DEFECT_CODES.METHOD_TAKES_MORE_THAN_4_PARAMETERS;
  const lead = `${describeTheLimit(displayName, method)}; ${WAYS_OUT}`;
  if (write === MEMBER_WRITES.UNKNOWN) return createRecheckDefect(code, path, `${lead}; the signature may stand in the current code, which the check did not read`);
  if (librarySupertypeNames.length) return createTheCaseOfALibrary(code, path, lead, librarySupertypeNames);
  if (isWrittenByAFramework(model, theClass, method)) return createRecheckDefect(code, path, `${lead}; or answer under scriptCases with the framework that writes this method from its signature and needs each parameter apart`);

  const inputsOfOneObject = findInputsOfOneObject(model, theClass, method);
  const sentence = `${lead}${describeTheUnrelatedInputs(inputsOfOneObject)}`;
  if (inputsOfOneObject) return createDefect(code, path, sentence);
  return { ...createRecheckDefect(code, path, sentence), answerTest: (_model, _theClass, _reason, scriptCase) => namesAnotherThingPerParameter(method, scriptCase) };
};

export const findParameterCountDefects = (model, currentTree) => {
  if (listOverriddenRuleIds(model).has(RULE_ID)) return [];

  const defects = [];
  for (const theClass of model.classes) {
    if (!model.isChangedClass(theClass) || !isAText(theClass.file) || isATestFileOfTheModel(model, theClass.file) || standsInConfig(theClass)) continue;

    const supertypes = listSupertypes(model, theClass);
    for (const method of readList(theClass.methods)) {
      if (readList(method.parameters).length <= PARAMETER_LIMIT || isMarkedUnchanged(method) || !isAText(method.name) || isAConstructorThatStores(theClass, method)) continue;
      if (isOnlyARename(model, currentTree, theClass, method) || isReadOnASupertypeOfTheModel(supertypes, method)) continue;

      const write = findTheMemberWrite(model, currentTree, theClass, method.name);
      if (write !== MEMBER_WRITES.KEPT) defects.push(createTheDefect(model, theClass, method, { write, librarySupertypeNames: listLibrarySupertypeNames(supertypes) }));
    }
  }
  return defects;
};
