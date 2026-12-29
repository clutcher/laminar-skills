import { KINDS, isAText, isMarkedUnchanged, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { isATestFile } from "../model/SourceLanguages.mjs";
import { splitAtTopLevelCommas } from "../model/TypeArguments.mjs";
import { listDeclaredMethods } from "./DeclaredMethods.mjs";
import { DEFECT_CODES, createDefect } from "./DesignDefect.mjs";

const KINDS_IN_THE_CURRENT_TREE = new Set([KINDS.MODIFIED, KINDS.UNCHANGED, KINDS.MOVED]);

// A field of Java, Type name; with a value or none.
const JAVA_FIELD = /^\s*(?:(?:private|protected|public|static|final|volatile|transient)\s+)*([\w$.]+)(?:<[^;=]*>)?\s+([\w$]+)\s*[;=]/gm;

// A field or a parameter property of TypeScript, name: Type.
const SCRIPT_FIELD = /(?:private|protected|public|readonly)\s+(?:readonly\s+)?([\w$]+)\s*:\s*([\w$.]+)/g;

// A call on a field or a parameter: name.member( or this.name.member(.
const MEMBER_CALL = /(?:^|[^\w$.])(?:this\.)?([\w$]+)\s*\.\s*([\w$]+)\s*\(/g;

const readSimpleName = typeText => readHeadTypeName(typeText).split(".").pop();

const readCurrentFileOf = (model, theClass) => {
  const innerAbstraction = model.findInnerAbstractionOfTheFile(theClass.file);
  return innerAbstraction && isAText(innerAbstraction.oldPath) ? innerAbstraction.oldPath : theClass.file;
};

const readCurrentClassName = theClass => (isAText(theClass.oldName) ? theClass.oldName : theClass.name);

const readTypeOfFieldMap = (text, theClass) => {
  const typeOfFieldMap = new Map(readList(theClass.fields).filter(field => isAText(field.type)).map(field => [field.name, readSimpleName(field.type)]));
  for (const match of text.matchAll(JAVA_FIELD)) typeOfFieldMap.set(match[2], match[1].split(".").pop());
  for (const match of text.matchAll(SCRIPT_FIELD)) typeOfFieldMap.set(match[1], match[2].split(".").pop());
  return typeOfFieldMap;
};

// A parameter text of Java, Type name, or of TypeScript, name: Type.
const readParameter = parameterText => {
  const scriptParameter = /^\s*([\w$]+)\??\s*:\s*([\s\S]+)$/.exec(parameterText);
  if (scriptParameter) return [scriptParameter[1], readSimpleName(scriptParameter[2])];
  const words = parameterText.replace(/@[\w$.]+(?:\([^)]*\))?/g, " ").replace(/\bfinal\b/g, " ").trim().split(/\s+/);
  return words.length >= 2 ? [words[words.length - 1], readSimpleName(words.slice(0, -1).join(" "))] : null;
};

const readTypeOfParameterMap = (currentTree, file, methodName) => {
  const declaration = currentTree.listSignatureTextsOf(file, methodName).find(signatureText => signatureText.returnTypeText !== null) || null;
  return new Map(declaration ? splitAtTopLevelCommas(declaration.parameterText).map(readParameter).filter(Boolean) : []);
};

// The calls of a current body on a field or a parameter whose type is a class of an exit, each an I/O execution of the current path.
const countIoCalls = (body, typeOfSourceMap, exitClassNames) => [...body.matchAll(MEMBER_CALL)].filter(call => exitClassNames.has(typeOfSourceMap.get(call[1]))).length;

const isAskedByAQuestion = (model, exits) => readList(model.decisions.questions).some(question => isAText(question.fact) && exits.some(exit => question.fact.includes(exit.exit)));

// A plan from a run folder fixes findings, and a fix keeps the I/O executions of an existing path: a method of the current tree whose body runs I/O gets no more executions in decisions.exits than its current body runs, unless a question of the model names an exit of it, so the added execution and its cost are asked. A body whose I/O runs only through another method of its class counts 0, so it is not compared.
export const findAddedIoExecutionDefects = (model, currentTree, reviewText) => {
  if (!currentTree || reviewText === null) return [];

  const ioExits = readList(model.decisions.exits).filter(exit => isAText(exit.exit) && isAText(exit.from) && exit.exit !== exit.from);
  const exitClassNames = new Set(ioExits.map(exit => model.findClass(exit.exit)).filter(Boolean).map(theClass => theClass.name.split(".").pop()));
  const defects = [];
  for (const theClass of model.classes) {
    const currentFile = readCurrentFileOf(model, theClass);
    if (!KINDS_IN_THE_CURRENT_TREE.has(model.getKindOfClass(theClass)) || isATestFile(currentFile)) continue;
    const text = currentTree.readFileText(currentFile);
    const currentMethods = text === null ? null : listDeclaredMethods(text, currentFile, readCurrentClassName(theClass));
    if (!currentMethods) continue;

    const typeOfFieldMap = readTypeOfFieldMap(text, theClass);
    for (const method of readList(theClass.methods).filter(other => !isMarkedUnchanged(other))) {
      const currentName = isAText(method.oldName) ? method.oldName : method.name;
      const currentMethod = currentMethods.find(other => other.name === currentName && !other.isBodiless);
      if (!currentMethod) continue;

      const typeOfSourceMap = new Map([...typeOfFieldMap, ...readTypeOfParameterMap(currentTree, currentFile, currentName)]);
      const currentCount = countIoCalls(currentMethod.bodyText, typeOfSourceMap, exitClassNames);
      const displayName = model.getMethodDisplayName(theClass, method);
      const methodExits = ioExits.filter(exit => model.normalizeName(exit.from) === displayName);
      if (currentCount === 0 || methodExits.length <= currentCount || isAskedByAQuestion(model, methodExits)) continue;

      defects.push(createDefect(DEFECT_CODES.IO_EXECUTIONS_ADDED_BY_A_FIX, model.getMethodPath(theClass, method), `decisions.exits gives ${displayName} ${methodExits.length} I/O executions, and its current body runs ${currentCount}; a fix keeps the I/O executions of an existing path, so keep their number, or write a question that names the added exit with its cost`));
    }
  }
  return defects;
};
