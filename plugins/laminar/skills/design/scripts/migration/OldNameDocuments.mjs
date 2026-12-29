import path from "node:path";
import { splitNameWords } from "../../../review/scripts/code/index.mjs";
import { standsInConfig } from "../check/ConfigApiCalls.mjs";
import { listKeyForms } from "../check/StoredNames.mjs";
import { isATestFileOfTheModel, readList, readOldTypeName } from "../model/DesignModel.mjs";
import { isADocumentFile, isAReadExtension } from "../model/SourceLanguages.mjs";
import { listRenamedKeys } from "./RenamedKeySteps.mjs";

// The formats of configuration that hold the keys and the class names of a project in the common stacks: YAML, properties, TOML, JSON and XML.
const CONFIG_EXTENSIONS = new Set([".yml", ".yaml", ".properties", ".toml", ".json", ".xml"]);

const SHORTEST_WHOLE_NAME = 4;

const WHOLE_NAME_SHAPE = /[a-z][A-Z]|[._-]/;

const KEY_MARK = /[.-]/;

const NESTED_TYPE_MARK = ".";

const isAWholeName = name => name.length >= SHORTEST_WHOLE_NAME && WHOLE_NAME_SHAPE.test(name);

const escapeTheName = name => name.replace(/[$.*+?^()[\]{}|\\-]/g, "\\$&");

const createWholeNamePattern = name => new RegExp(String.raw`(?<![\w$${KEY_MARK.test(name) ? ".-" : ""}])${escapeTheName(name)}(?![\w$${name.includes("-") ? "-" : ""}])`);

const createKeyPattern = keyForm => new RegExp(`(?<![A-Za-z0-9_-])${escapeTheName(keyForm)}(?![A-Za-z0-9_-])`);

// An environment variable puts the path of a key before its last name with an underscore, and Spring reads it with the dashes of the key left out.
const createVariablePattern = (variableForm, start) => new RegExp(`${start}${variableForm}(?![A-Za-z0-9_])`);

const listKeyPatterns = name => {
  const words = splitNameWords(name);
  if (words.length < 2) return [];

  const variableForm = words.join("_").toUpperCase();
  const keyPatterns = [name, ...listKeyForms(name)].filter(keyForm => keyForm !== variableForm).map(keyForm => ({ form: keyForm, pattern: createKeyPattern(keyForm) }));
  const joinedForm = words.join("").toUpperCase();
  return [...keyPatterns, { form: variableForm, pattern: createVariablePattern(variableForm, "(?<![A-Za-z0-9])") }, { form: joinedForm, pattern: createVariablePattern(joinedForm, "(?<=[A-Z0-9]_)") }];
};

const joinTheWords = name => splitNameWords(name).join("-");

const isAConfigClass = (model, theClass) => standsInConfig(theClass) && !isATestFileOfTheModel(model, theClass.file || "");

const readOutermostName = typeName => typeName.split(NESTED_TYPE_MARK)[0];

const listNamesOfTheClass = theClass => [...new Set([theClass.name, theClass.oldName ? readOldTypeName(theClass) : theClass.name].map(readOutermostName))];

const isARemovedClass = (model, theClass) => model.isRemovedClass(theClass)
  || readList(model.findInnerAbstractionOfTheFile(theClass.file)?.removedClasses).includes(theClass.name)
  || model.listRemovedFolderPaths().some(folderPath => String(theClass.file || "").startsWith(folderPath));

export class OldNames {
  constructor(model) {
    this.model = model;
    const keptClasses = model.classes.filter(theClass => !isARemovedClass(model, theClass));
    this.currentNames = new Set(keptClasses.flatMap(theClass => [theClass.name, ...readList(theClass.methods).map(method => method.name), ...readList(theClass.fields).map(field => field.name)]));
    this.currentKeys = new Set(model.classes.filter(theClass => isAConfigClass(model, theClass)).flatMap(theClass => readList(theClass.fields)).map(field => joinTheWords(field.name)));
    this.renamedKeys = new Set(listRenamedKeys(model).map(({ oldKey }) => joinTheWords(oldKey.split(".").pop())));
    this.oldNamesOfGroupMap = new Map();
  }

  add(group, oldName) {
    this.oldNamesOfGroupMap.set(group, [...(this.oldNamesOfGroupMap.get(group) || []), oldName]);
  }

  addClass(group, name, classFile) {
    if (!this.currentNames.has(name) && isAWholeName(name)) this.add(group, { classFile, patterns: [{ form: name, pattern: createWholeNamePattern(name) }], classPatterns: [] });
  }

  addFile(group, oldFile, newFile) {
    this.add(group, { classFile: newFile, patterns: [{ form: oldFile, pattern: createWholeNamePattern(oldFile) }], classPatterns: [] });
  }

  addMember(group, theClass, name) {
    if (isAConfigClass(this.model, theClass) && !this.currentKeys.has(joinTheWords(name)) && !this.renamedKeys.has(joinTheWords(name))) this.add(group, { classFile: theClass.file, patterns: listKeyPatterns(name), classPatterns: [] });
    if (this.currentNames.has(name) || !isAWholeName(name)) return;

    const classPatterns = KEY_MARK.test(name) ? [] : listNamesOfTheClass(theClass).map(createWholeNamePattern);
    this.add(group, { classFile: theClass.file, patterns: [{ form: name, pattern: createWholeNamePattern(name) }], classPatterns });
  }

  listGroups() {
    return [...this.oldNamesOfGroupMap];
  }
}

const isADocumentOfTheTree = file => isADocumentFile(file) || (CONFIG_EXTENSIONS.has(path.extname(file).toLowerCase()) && !isAReadExtension(file));

const readDocument = (file, text, oldNames) => {
  const namesOfTheText = oldNames.filter(({ classPatterns }) => !classPatterns.length || classPatterns.some(pattern => pattern.test(text)));
  const lineNumbers = [];
  const foundForms = new Set();
  const classFiles = new Set();
  text.split("\n").forEach((line, at) => {
    const namesOfTheLine = namesOfTheText.flatMap(({ classFile, patterns }) => patterns.filter(({ pattern }) => pattern.test(line)).map(({ form }) => ({ form, classFile })));
    if (!namesOfTheLine.length) return;

    lineNumbers.push(at + 1);
    namesOfTheLine.forEach(({ form, classFile }) => {
      foundForms.add(form);
      classFiles.add(classFile);
    });
  });
  return { file, lineNumbers, names: [...foundForms], classFiles: [...classFiles] };
};

const listDocuments = (currentTree, oldNames, coveredFiles) => {
  const files = currentTree.listSourceFiles().filter(file => isADocumentOfTheTree(file) && !coveredFiles.has(file));
  return [...currentTree.readFileTexts(files)]
    .filter(([, text]) => text !== null)
    .map(([file, text]) => readDocument(file, text, oldNames))
    .filter(document => document.lineNumbers.length);
};

const describeTheDocument = ({ file, lineNumbers, names }) => `${file} line${lineNumbers.length > 1 ? "s" : ""} ${lineNumbers.join(", ")} (${names.join(", ")})`;

export const listOldNameDocumentSteps = (currentTree, oldNames, coveredFiles, createStep) => oldNames.listGroups().flatMap(([group, oldNamesOfTheGroup]) => {
  const documents = listDocuments(currentTree, oldNamesOfTheGroup, coveredFiles);
  if (!documents.length) return [];

  const step = createStep(group, `updates the documents that still hold a name this group renames or removes: ${documents.map(describeTheDocument).join("; ")}`, documents.map(document => document.file));
  return [{ ...step, oldNameSourceFiles: [...new Set(documents.flatMap(document => document.classFiles))] }];
});

export const isAnOldNameDocumentStep = step => Array.isArray(step.oldNameSourceFiles);
