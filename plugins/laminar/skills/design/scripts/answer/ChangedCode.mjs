import path from "node:path";
import { isATestFile } from "../model/SourceLanguages.mjs";
import { readTreeFileOfTheClass } from "../check/LiteralTables.mjs";
import { isAConstructor } from "../check/SimplestForm.mjs";
import { isABraceLanguage } from "../check/UnchangedCopies.mjs";
import { KINDS, isATestFileOfTheModel, isAText, isAnInterface, isMarkedUnchanged, readList, readOldTypeName, readTypeNames } from "../model/DesignModel.mjs";
import { listUsedValues } from "./TreeCode.mjs";

export const BEHAVIOR_KINDS = Object.freeze({ METHOD: "changed method", VALUE: "changed value", REMOVED: "removed method", REMOVED_FILE: "removed file", CHANGED_FILE: "changed file", CALLER: "unchanged caller" });

const EXTENSIONS_OF_CODE_NOT_READ = new Set([".py", ".rb", ".go", ".php", ".swift", ".rs", ".dart", ".vue", ".svelte"]);

const METHOD_MARK = "#";

const ANNOTATION = /@[\w$.]+(?:\([^)]*\))?\s*/g;

const JOINED_TEXT = "\n\n";

const NAMES_OF_A_CONSTRUCTOR = ["constructor"];

const NEW_FILE_NOT_KNOWN = "The new code is not known: the design model marks the file as modified and gives no class of it.";

const NEW_BODY_NOT_KNOWN = "The new body is not known: the design model gives no body for this method.";

const readMethodNameOf = displayName => displayName.slice(displayName.lastIndexOf(METHOD_MARK) + 1);

const readTreeNameOfTheClass = theClass => readOldTypeName(theClass) || theClass.name;

const readTreeNameOfTheMethod = method => (isAText(method.oldName) ? method.oldName : method.name);

const writeParameters = method => readList(method.parameters).map(parameter => `${parameter.name}: ${parameter.type}`).join(", ");

export const writeSignature = method => `${[method.visibility, method.static ? "static" : "", method.name].filter(isAText).join(" ")}(${writeParameters(method)})${isAText(method.returns) ? `: ${method.returns}` : ""}`;

const writeMethod = method => `${writeSignature(method)}\n${isAText(method.body) ? method.body : NEW_BODY_NOT_KNOWN}`;

const describeTheOldCodeNotKnown = (file, name) => `The old code is not known: the script could not read ${name} in ${file}, where its name stands.`;

const writeValue = field => `${field.name} = ${field.value}`;

const readValueOfNameMap = theClass => new Map(readList(theClass.fields).filter(field => isAText(field.value)).map(field => [field.name, writeValue(field)]));

const isACodeFile = file => isABraceLanguage(file) || EXTENSIONS_OF_CODE_NOT_READ.has(path.extname(file));

export const writeNewMethod = (theClass, method) => [...listUsedValues(method.body ?? "", readValueOfNameMap(theClass)), writeMethod(method)].join(JOINED_TEXT);

const isReadAsProduction = (model, file) => isAText(file) && isACodeFile(file) && !isATestFile(file) && !isATestFileOfTheModel(model, file);

const isChangedByThePlan = method => !isMarkedUnchanged(method);

const isWrittenByThePlan = method => isAText(method.body) && !isMarkedUnchanged(method);

const readCodeOnly = code => code.replace(/["'\s+;]/g, "");

const readComparedTypes = typeText => readTypeNames(typeText.replace(ANNOTATION, "")).map(typeName => typeName.split(".").pop()).join(" ");

export class ChangedCode {
  constructor(model, currentTree, treeCode) {
    this.model = model;
    this.currentTree = currentTree;
    this.treeCode = treeCode;
    this.productionClasses = model.classes.filter(theClass => isReadAsProduction(model, theClass.file));
  }

  listBehaviors() {
    return [
      ...this.productionClasses.flatMap(theClass => this.listChangedMethods(theClass)),
      ...this.productionClasses.flatMap(theClass => this.listChangedValues(theClass)),
      ...this.productionClasses.flatMap(theClass => this.listRemovedMethods(theClass)),
      ...this.listFilesWithNoClass(),
      ...this.listUnchangedCallers(),
    ];
  }

  listNewCode() {
    return this.listWrittenMethods()
      .filter(({ theClass, method }) => !this.readOldCode(theClass, method).texts.length)
      .map(({ theClass, method }) => ({ about: this.model.getMethodDisplayName(theClass, method), newText: writeNewMethod(theClass, method) }));
  }

  listWrittenMethods() {
    return this.productionClasses.flatMap(theClass => readList(theClass.methods)
      .filter(method => isWrittenByThePlan(method) || (isChangedByThePlan(method) && !isAnInterface(theClass)))
      .map(method => ({ theClass, method })));
  }

  listReplacements() {
    return this.model.classes.flatMap(theClass => readList(theClass.replacedBy).filter(({ removed }) => isAText(removed)).map(({ removed, by }) => ({
      theClass: (removed.includes(METHOD_MARK) && this.model.findClass(removed)) || theClass,
      methodName: readMethodNameOf(removed),
      oldClassName: removed.includes(METHOD_MARK) ? removed.slice(0, removed.lastIndexOf(METHOD_MARK)) : theClass.name,
      by,
    })));
  }

  listReplacedMethods(displayName) {
    return this.listReplacements().filter(({ by }) => isAText(by) && this.model.normalizeName(by) === displayName);
  }

  listTakenMethods(method) {
    return readList(method.takesCodeFrom).filter(taken => isAText(taken.displayName) && this.model.findClass(taken.displayName))
      .map(taken => ({ theClass: this.model.findClass(taken.displayName), methodName: readMethodNameOf(taken.displayName) }));
  }

  listNamesInTheTree(theClass, method) {
    if (!isAConstructor(theClass, method)) return [readTreeNameOfTheMethod(method)];
    return [...new Set([readTreeNameOfTheClass(theClass).split(".").pop(), method.name, ...NAMES_OF_A_CONSTRUCTOR])];
  }

  readOldCode(theClass, method) {
    const ownMethods = this.listNamesInTheTree(theClass, method).map(methodName => ({ theClass, methodName }));
    const sources = [...ownMethods, ...this.listReplacedMethods(this.model.getMethodDisplayName(theClass, method)), ...this.listTakenMethods(method)];
    const foundSources = sources.map(source => this.readSource(source)).filter(Boolean);
    const readSources = foundSources.length ? foundSources : this.listSourcesNotRead(sources);
    return {
      files: [...new Set(readSources.map(source => source.file))],
      classNames: [...new Set([theClass.name, ...readSources.map(source => source.className)])],
      texts: [...new Set(readSources.flatMap(source => source.texts))],
      hasBody: readSources.some(source => source.hasBody),
    };
  }

  readSource({ theClass, methodName }) {
    const file = readTreeFileOfTheClass(this.model, theClass);
    const className = readTreeNameOfTheClass(theClass);
    const oldMethod = this.treeCode.readOldMethod(file, className, methodName);
    return oldMethod ? { file, className, ...oldMethod } : null;
  }

  listSourcesNotRead(sources) {
    return sources.map(({ theClass, methodName }) => ({ theClass, methodName, file: readTreeFileOfTheClass(this.model, theClass) }))
      .filter(({ theClass, methodName, file }) => this.isNotReadInTheTree(theClass, file, methodName))
      .map(({ theClass, methodName, file }) => ({ file, className: readTreeNameOfTheClass(theClass), texts: [describeTheOldCodeNotKnown(file, methodName)], hasBody: true }));
  }

  isNotReadInTheTree(theClass, file, methodName) {
    const isAConstructorName = methodName === readTreeNameOfTheClass(theClass).split(".").pop();
    return !(isAConstructorName && isABraceLanguage(file)) && this.treeCode.holdsTheName(file, methodName);
  }

  listChangedMethods(theClass) {
    return readList(theClass.methods).filter(isChangedByThePlan).flatMap(method => {
      const oldCode = this.readOldCode(theClass, method);
      if (!oldCode.texts.length || (!oldCode.hasBody && !isAText(method.body))) return [];
      return [{ kind: BEHAVIOR_KINDS.METHOD, about: this.model.getMethodDisplayName(theClass, method), files: oldCode.files, classNames: oldCode.classNames, oldText: oldCode.texts.join(JOINED_TEXT), newText: writeNewMethod(theClass, method), judgedNames: [this.model.getMethodDisplayName(theClass, method)] }];
    });
  }

  listChangedValues(theClass) {
    const valueOfNameMap = readValueOfNameMap(theClass);
    const writtenCode = readList(theClass.methods).filter(isWrittenByThePlan).map(method => method.body).join("\n");
    const shownValues = new Set(listUsedValues(writtenCode, valueOfNameMap));
    const file = readTreeFileOfTheClass(this.model, theClass);
    return readList(theClass.fields).filter(field => isAText(field.value) && !shownValues.has(writeValue(field))).flatMap(field => {
      const oldName = isAText(field.oldName) ? field.oldName : field.name;
      const oldText = this.treeCode.readValueText(file, readTreeNameOfTheClass(theClass), oldName) ?? (this.treeCode.holdsTheName(file, oldName) ? describeTheOldCodeNotKnown(file, oldName) : null);
      if (oldText === null || readCodeOnly(oldText).includes(readCodeOnly(field.value))) return [];
      return [{ kind: BEHAVIOR_KINDS.VALUE, about: `${this.model.getClassDisplayName(theClass)}${METHOD_MARK}${field.name}`, files: [file], classNames: [theClass.name], oldText, newText: writeValue(field), judgedNames: [] }];
    });
  }

  isComparedByItsReplacement({ by }) {
    const theClass = isAText(by) ? this.model.findClass(by) : null;
    const method = isAText(by) ? this.model.findMethod(by) : null;
    return Boolean(theClass && method) && this.productionClasses.includes(theClass) && isChangedByThePlan(method);
  }

  listRemovedCode(theClass, file, className) {
    const treeCode = [...this.treeCode.listMethods(file, className).filter(method => method.name !== className.split(".").pop()), ...this.treeCode.listValues(file, className)];
    if (this.model.isRemovedClass(theClass) && treeCode.length) return treeCode;
    if (this.model.isRemovedClass(theClass)) return [{ name: className, text: this.currentTree.holdsTheFile(file) ? this.currentTree.readFileText(file) : "" }].filter(({ text }) => isAText(text));

    const removedNames = readList(theClass.removed).map(readMethodNameOf);
    const notReadNames = removedNames.filter(name => !treeCode.some(code => code.name === name) && this.treeCode.holdsTheName(file, name));
    return [...treeCode.filter(code => removedNames.includes(code.name)), ...notReadNames.map(name => ({ name, text: describeTheOldCodeNotKnown(file, name) }))];
  }

  listRemovedMethods(theClass) {
    const file = readTreeFileOfTheClass(this.model, theClass);
    const className = readTreeNameOfTheClass(theClass);
    const replacements = this.listReplacements().filter(replacement => replacement.theClass === theClass);
    const comparedNames = new Set(replacements.filter(replacement => this.isComparedByItsReplacement(replacement)).map(({ methodName }) => methodName));
    const replacementOfNameMap = new Map(replacements.filter(({ by }) => isAText(by)).map(({ methodName, by }) => [methodName, by]));
    return this.listRemovedCode(theClass, file, className).filter(({ name }) => !comparedNames.has(name)).map(({ name, text }) => {
      const by = replacementOfNameMap.get(name);
      return { kind: BEHAVIOR_KINDS.REMOVED, about: `${className}${METHOD_MARK}${name}`, files: [file], classNames: [theClass.name], oldText: text, newText: by ? `The design model names ${by} in its place.` : "", judgedNames: by ? [by] : [] };
    });
  }

  listFilesWithNoClass() {
    return [...this.model.innerAbstractionOfFileMap].filter(([file, innerAbstraction]) => [KINDS.REMOVED, KINDS.MODIFIED].includes(innerAbstraction.kind) && isReadAsProduction(this.model, file) && this.currentTree.holdsTheFile(file) && !this.model.classes.some(theClass => theClass.file === file))
      .filter(([file]) => !this.isTheOldPathOfAnInnerAbstraction(file))
      .map(([file, innerAbstraction]) => ({ file, isRemoved: innerAbstraction.kind === KINDS.REMOVED }))
      .map(({ file, isRemoved }) => ({
        kind: isRemoved ? BEHAVIOR_KINDS.REMOVED_FILE : BEHAVIOR_KINDS.CHANGED_FILE,
        about: file,
        files: [file],
        classNames: [],
        oldText: this.currentTree.readFileText(file) ?? "",
        newText: isRemoved ? "" : NEW_FILE_NOT_KNOWN,
        judgedNames: this.listReplacements().filter(({ oldClassName, by }) => isAText(by) && oldClassName === path.basename(file, path.extname(file))).map(({ by }) => by),
      }));
  }

  isTheOldPathOfAnInnerAbstraction(file) {
    return [...this.model.innerAbstractionOfFileMap.values()].some(innerAbstraction => innerAbstraction.oldPath === file);
  }

  listUnchangedCallers() {
    return this.productionClasses.flatMap(theClass => readList(theClass.methods)
      .filter(method => !isMarkedUnchanged(method) && isAText(method.returns))
      .flatMap(method => this.listUnchangedCallersOf(theClass, method)));
  }

  readReturnTypeBefore(theClass, method) {
    const treeMethod = { ...method, name: readTreeNameOfTheMethod(method) };
    const file = readTreeFileOfTheClass(this.model, theClass);
    if (!this.currentTree.holdsTheFile(file)) return null;

    const returnTypes = this.currentTree.listSignatureTextsOf(file, treeMethod.name).map(signature => signature.returnTypeText).filter(isAText);
    if (!returnTypes.length || returnTypes.some(returnType => readComparedTypes(returnType) === readComparedTypes(method.returns))) return null;
    return returnTypes[0];
  }

  listUnchangedCallersOf(theClass, method) {
    const returnTypeBefore = this.readReturnTypeBefore(theClass, method);
    if (returnTypeBefore === null) return [];

    const className = readTreeNameOfTheClass(theClass);
    const methodName = readTreeNameOfTheMethod(method);
    const callingFiles = this.currentTree.listFilesThatReferToTheClass([methodName, className.split(".").pop()], className, readTreeFileOfTheClass(this.model, theClass)).filter(file => isReadAsProduction(this.model, file));
    const about = this.model.getMethodDisplayName(theClass, method);
    const calledCode = this.listCodeBehind(theClass, method);
    return this.treeCode.listCallersOf(callingFiles, className.split(".").pop(), methodName)
      .filter(caller => !this.isWrittenAnew(caller))
      .map(caller => ({
        kind: BEHAVIOR_KINDS.CALLER,
        about: `${caller.className}${METHOD_MARK}${caller.methodName}`,
        files: [caller.file],
        classNames: [caller.className, theClass.name],
        oldText: [caller.text, `${about} returned ${returnTypeBefore}`, ...calledCode.oldTexts].join(JOINED_TEXT),
        newText: [caller.text, `${about} returns ${method.returns}`, ...calledCode.newTexts].join(JOINED_TEXT),
        judgedNames: [about],
      }));
  }

  listCodeBehind(theClass, method) {
    const calledNames = [this.model.getMethodDisplayName(theClass, method), ...this.model.listImplementationNames(theClass, method)];
    const calledMethods = calledNames.map(displayName => ({ calledClass: this.model.findClass(displayName), calledMethod: this.model.findMethod(displayName) })).filter(({ calledMethod }) => calledMethod && isAText(calledMethod.body));
    return {
      oldTexts: calledMethods.flatMap(({ calledClass, calledMethod }) => this.readOldCode(calledClass, calledMethod).texts),
      newTexts: calledMethods.map(({ calledClass, calledMethod }) => writeNewMethod(calledClass, calledMethod)),
    };
  }

  isWrittenAnew(caller) {
    return this.productionClasses.some(theClass => readTreeFileOfTheClass(this.model, theClass) === caller.file
      && (this.model.isRemovedClass(theClass) || readList(theClass.removed).includes(caller.methodName)
        || readList(theClass.methods).some(method => readTreeNameOfTheMethod(method) === caller.methodName && isWrittenByThePlan(method))));
  }
}
