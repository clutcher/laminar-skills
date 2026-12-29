import path from "node:path";
import { KINDS, isAText, isMarkedUnchanged, readHeadTypeName, readList, readTypeNames } from "../model/DesignModel.mjs";
import { readPackageFolder } from "../migration/CurrentTree.mjs";
import { TOKEN_KINDS, isTheMark, isTheName, readCodeTokens } from "./CodeText.mjs";
import { listDeclaredMethods } from "./DeclaredMethods.mjs";
import { DEFECT_CODES, createDefect } from "./DesignDefect.mjs";
import { JAVA_VISIBILITIES, MEMBER_KINDS, readJavaType } from "./JavaMembers.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";

const JAVA_EXTENSION = ".java";

const ROOT_OF_THE_PACKAGES = /^.*src\/\*\/java\//;

const ACCESS_MARKS = new Set([".", "::"]);

const INTERFACE_KIND_WORD = "interface";

const isAJavaFile = file => isAText(file) && path.posix.extname(file) === JAVA_EXTENSION;

const readPackage = file => readPackageFolder(file).replace(ROOT_OF_THE_PACKAGES, "");

const readNameOfTheFile = file => path.posix.basename(file, JAVA_EXTENSION);

const readSimpleName = theClass => theClass.name.split(".").pop();

const isAName = token => token?.kind === TOKEN_KINDS.NAME;

const listFilesOfTheTypeMap = currentTree => {
  const filesOfTypeMap = new Map();
  for (const file of currentTree.listSourceFiles().filter(isAJavaFile)) filesOfTypeMap.set(readNameOfTheFile(file), [...(filesOfTypeMap.get(readNameOfTheFile(file)) ?? []), file]);
  return filesOfTypeMap;
};

const listImportedPackages = (text, typeName) => [...text.matchAll(/^\s*import\s+(?:static\s+)?([\w.]+)\s*;/gm)]
  .map(match => match[1].split("."))
  .filter(pieces => pieces.includes(typeName))
  .map(pieces => pieces.slice(0, pieces.indexOf(typeName)).join("/"));

class TypesOfTheTree {
  constructor(model, currentTree) {
    this.model = model;
    this.currentTree = currentTree;
    this.filesOfTypeMap = listFilesOfTheTypeMap(currentTree);
    this.javaTypeOfNameMap = new Map();
    this.importedFromElsewhereOfNameMap = new Map();
  }

  findType(typeName) {
    if (!this.javaTypeOfNameMap.has(typeName)) this.javaTypeOfNameMap.set(typeName, this.readType(typeName));
    return this.javaTypeOfNameMap.get(typeName);
  }

  readType(typeName) {
    const files = this.filesOfTypeMap.get(typeName) ?? [];
    const modelClasses = this.model.classes.filter(theClass => isAText(theClass.name) && readSimpleName(theClass) === typeName);
    if (files.length !== 1 || modelClasses.length > 1 || this.isLeftByTheChange(files[0])) return null;

    const [modelClass] = modelClasses;
    if (modelClass && (modelClass.name !== typeName || readTreeFileOfTheClass(this.model, modelClass) !== files[0])) return null;
    const javaType = readJavaType(this.currentTree.readFileText(files[0]), files[0], typeName);
    return javaType ? { ...javaType, name: typeName, file: modelClass?.file ?? files[0], oldFile: files[0], isChanged: Boolean(modelClass) && this.model.isChangedClass(modelClass), modelClass: modelClass ?? null } : null;
  }

  isLeftByTheChange(file) {
    if (this.model.findInnerAbstractionOfTheFile(file)?.kind === KINDS.REMOVED || this.model.listRemovedFolderPaths().some(folderPath => file.startsWith(folderPath))) return true;
    return [...this.model.innerAbstractionOfFileMap.values()].some(innerAbstraction => innerAbstraction.oldPath === file) && !this.model.classes.some(theClass => readTreeFileOfTheClass(this.model, theClass) === file);
  }

  isImportedFromElsewhere(type) {
    if (!this.importedFromElsewhereOfNameMap.has(type.name)) this.importedFromElsewhereOfNameMap.set(type.name, this.holdsAnImportFromElsewhere(type));
    return this.importedFromElsewhereOfNameMap.get(type.name);
  }

  holdsAnImportFromElsewhere(type) {
    const ownPackage = readPackage(type.oldFile);
    return this.currentTree.listFilesThatHoldEveryWord(["import", type.name]).filter(isAJavaFile)
      .some(file => listImportedPackages(this.currentTree.readFileText(file), type.name).some(importedPackage => importedPackage !== ownPackage));
  }
}

const isClosedToThePackage = (visibility, isASubclass) => visibility === JAVA_VISIBILITIES.PACKAGE_PRIVATE || (visibility === JAVA_VISIBILITIES.PROTECTED && !isASubclass);

const readVisibilitiesInTheModel = (type, kind, memberName) => {
  if (!type.isChanged) return null;
  if (readList(type.modelClass.removed).includes(memberName)) return [];
  if (kind === MEMBER_KINDS.FIELD && readList(type.modelClass.fields).some(field => field.name === memberName)) return [];

  const methods = kind === MEMBER_KINDS.METHOD || kind === MEMBER_KINDS.CONSTRUCTOR ? readList(type.modelClass.methods).filter(method => method.name === memberName) : [];
  return methods.length ? methods.map(({ visibility }) => visibility) : null;
};

const readVisibilities = (type, kind, memberName) => readVisibilitiesInTheModel(type, kind, memberName)
  ?? type.members.filter(member => member.kind === kind && member.name === memberName).map(({ visibility }) => visibility);

const findClosedVisibility = (type, kind, memberName, isASubclass) => {
  if (type.kindWord === INTERFACE_KIND_WORD) return null;
  const visibilities = readVisibilities(type, kind, memberName);
  return visibilities.length && visibilities.every(visibility => isClosedToThePackage(visibility, isASubclass)) ? visibilities[0] : null;
};

const findKindOfTheAccess = (tokens, memberAt, isAReference) => {
  if (isAReference || isTheMark(tokens[memberAt + 1], "(")) return MEMBER_KINDS.METHOD;
  return /^[A-Z][a-z]/.test(tokens[memberAt].text) ? MEMBER_KINDS.TYPE : MEMBER_KINDS.FIELD;
};

const readTypeOfTheLocal = (code, name) => {
  const declaration = new RegExp(`(?<![\\w$.])([A-Z][\\w$]*)(?:<[^;(){}=]*>)?\\s+${name.replace(/\$/g, "\\$&")}\\s*[=:;]`).exec(code);
  return declaration ? declaration[1] : null;
};

class ReaderCode {
  constructor({ theClass, code, place, displayName, parameters = [] }) {
    this.theClass = theClass;
    this.code = code;
    this.place = place;
    this.displayName = displayName;
    this.parameters = parameters;
    this.tokens = readCodeTokens(code, theClass.file).filter(token => token.kind !== TOKEN_KINDS.LINE_END);
  }

  readTypeNameOf(name) {
    if (/^[A-Z][\w$]*[a-z]/.test(name)) return name;
    const local = readTypeOfTheLocal(this.code, name);
    if (local) return local;
    const declared = this.parameters.find(parameter => parameter.name === name) ?? readList(this.theClass.fields).find(field => field.name === name);
    return declared ? readHeadTypeName(declared.type) : null;
  }

  listAccesses() {
    return this.tokens.flatMap((token, at) => {
      if (!isAName(token) || ACCESS_MARKS.has(this.tokens[at - 1]?.text)) return [];
      if (isTheName(token, "new") && isAName(this.tokens[at + 1]) && isTheMark(this.tokens[at + 2], "(")) return [{ typeName: this.tokens[at + 1].text, kind: MEMBER_KINDS.CONSTRUCTOR, memberName: this.tokens[at + 1].text }];
      if (!ACCESS_MARKS.has(this.tokens[at + 1]?.text) || !isAName(this.tokens[at + 2])) return [];

      const typeName = this.readTypeNameOf(token.text);
      if (!typeName) return [];
      return [{ typeName, kind: findKindOfTheAccess(this.tokens, at + 2, isTheMark(this.tokens[at + 1], "::")), memberName: this.tokens[at + 2].text }];
    });
  }
}

const listKeptCodes = (model, currentTree, theClass) => {
  if (model.getKindOfClass(theClass) !== KINDS.MOVED) return [];
  const treeFile = readTreeFileOfTheClass(model, theClass);
  const declaredMethods = listDeclaredMethods(currentTree.readFileText(treeFile) ?? "", treeFile, readSimpleName(theClass)) ?? [];
  return readList(theClass.methods).filter(isMarkedUnchanged).map(method => ({
    theClass,
    code: declaredMethods.filter(({ name }) => name === method.name).map(({ bodyText }) => bodyText).join("\n"),
    place: model.getMethodPath(theClass, method),
    displayName: model.getMethodDisplayName(theClass, method),
    parameters: readList(method.parameters),
  }));
};

const listReaderCodes = (model, currentTree, theClass) => [
  ...readList(theClass.methods).filter(method => isAText(method.body) && !isMarkedUnchanged(method)).map(method => ({
    theClass, code: method.body, place: model.getMethodPath(theClass, method), displayName: model.getMethodDisplayName(theClass, method), parameters: readList(method.parameters),
  })),
  ...readList(theClass.fields).filter(field => isAText(field.value)).map(field => ({
    theClass, code: field.value, place: `${model.getClassPath(theClass)}.fields[${theClass.fields.indexOf(field)}]`, displayName: `${model.getClassDisplayName(theClass)}#${field.name}`,
  })),
  ...listKeptCodes(model, currentTree, theClass),
].map(given => new ReaderCode(given));

const listSignatures = (model, theClass) => [
  ...readList(theClass.methods).map(method => ({
    place: model.getMethodPath(theClass, method), displayName: model.getMethodDisplayName(theClass, method),
    typeNames: [method.returns, ...readList(method.parameters).map(({ type }) => type)].flatMap(type => readTypeNames(type)),
  })),
  ...readList(theClass.fields).map((field, at) => ({ place: `${model.getClassPath(theClass)}.fields[${at}]`, displayName: `${model.getClassDisplayName(theClass)}#${field.name}`, typeNames: readTypeNames(field.type) })),
  { place: model.getClassPath(theClass), displayName: model.getClassDisplayName(theClass), typeNames: [...readList(theClass.extends), ...readList(theClass.implements)].flatMap(type => readTypeNames(type)) },
];

const describeTheRead = (model, reader, type, read) => `${reader.displayName} reads ${read.name}, which is ${read.visibility} in ${path.posix.dirname(type.file)}, and the model places ${model.getClassDisplayName(reader.theClass)} in ${path.posix.dirname(reader.theClass.file)}, another package, so the code cannot compile; place the 2 classes in 1 package, or give ${type.name} as a class of a modified file with a \`visibility\` that its reader can use`;

const isAReadClass = (model, theClass) => isAText(theClass.name) && isAJavaFile(theClass.file) && model.isChangedClass(theClass);

const isNestedHere = (model, theClass, typeName) => model.classes.some(other => other.file === theClass.file && isAText(other.name) && other.name.split(".").includes(typeName));

export const findMemberOutOfReachDefects = (model, currentTree) => {
  const types = new TypesOfTheTree(model, currentTree);
  const findTypeOfAnotherPackage = (theClass, typeName) => {
    if (isNestedHere(model, theClass, typeName)) return null;
    const type = types.findType(typeName);
    return type && readPackage(type.file) !== readPackage(theClass.file) ? type : null;
  };
  const canBeASubclass = theClass => {
    if (readList(theClass.extends).length) return true;
    const treeFile = readTreeFileOfTheClass(model, theClass);
    const text = currentTree.holdsTheFile(treeFile) ? currentTree.readFileText(treeFile) : null;
    return isAText(text) && Boolean(readJavaType(text, treeFile, readSimpleName(theClass))?.extendsAType);
  };

  return model.classes.filter(theClass => isAReadClass(model, theClass)).flatMap(theClass => {
    const defectOfReadMap = new Map();
    const report = (reader, type, read) => {
      if (types.isImportedFromElsewhere(type)) return;
      const key = `${reader.displayName} ${read.name}`;
      if (!defectOfReadMap.has(key)) defectOfReadMap.set(key, createDefect(DEFECT_CODES.MEMBER_OUT_OF_REACH, reader.place, describeTheRead(model, { ...reader, theClass }, type, read)));
    };
    const readerCodes = listReaderCodes(model, currentTree, theClass);
    for (const reader of readerCodes) {
      for (const { typeName, kind, memberName } of reader.listAccesses()) {
        const type = findTypeOfAnotherPackage(theClass, typeName);
        const visibility = type ? findClosedVisibility(type, kind, memberName, canBeASubclass(theClass)) : null;
        if (visibility) report(reader, type, { name: kind === MEMBER_KINDS.CONSTRUCTOR ? `the constructor of ${typeName}` : `${typeName}.${memberName}`, visibility });
      }
    }
    const typeReaders = [...listSignatures(model, theClass), ...readerCodes.map(reader => ({ place: reader.place, displayName: reader.displayName, typeNames: reader.tokens.filter((token, at) => isAName(token) && !ACCESS_MARKS.has(reader.tokens[at - 1]?.text)).map(({ text }) => text) }))];
    for (const reader of typeReaders) {
      for (const typeName of new Set(reader.typeNames.filter(name => /^[A-Z]/.test(name)))) {
        const type = findTypeOfAnotherPackage(theClass, typeName);
        if (type?.visibility === JAVA_VISIBILITIES.PACKAGE_PRIVATE && !type.isChanged) report(reader, type, { name: `the type ${typeName}`, visibility: type.visibility });
      }
    }
    return [...defectOfReadMap.values()];
  });
};
