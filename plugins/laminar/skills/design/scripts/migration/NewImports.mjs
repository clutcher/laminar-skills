import { KINDS, isAText, isMarkedUnchanged, readHeadTypeName, readList, readOldTypeName } from "../model/DesignModel.mjs";
import { statesTheTypesOfItsFields } from "../model/SourceLanguages.mjs";

const FILE_OF_FUNCTIONS = "file";

const readLastNamePiece = typeName => typeName.split(".").pop();

export class NewImports {
  constructor(model, currentTree, readCurrentFileOf) {
    this.model = model;
    this.currentTree = currentTree;
    this.readCurrentFileOf = readCurrentFileOf;
  }

  listFilesOfANewImport(files, classes) {
    if (!this.currentTree) return [];

    const oldNames = classes.filter(theClass => isAText(theClass.oldName)).map(theClass => readLastNamePiece(readOldTypeName(theClass)));
    return [...new Set(files)].filter(file => oldNames.every(oldName => !this.currentTree.holdsTheWordOutsideImports(this.readCurrentFileOf(file), oldName)));
  }

  keepsEveryMember(file, classes) {
    if (!this.currentTree || readList(this.model.findInnerAbstractionOfTheFile(file)?.removedClasses).length || this.givesCodeToACreatedFile(file)) return false;

    return classes.every(theClass => this.keepsTheHead(theClass) && this.keepsTheFields(theClass) && readList(theClass.methods).every(isMarkedUnchanged));
  }

  givesCodeToACreatedFile(file) {
    return this.model.folders.flatMap(folder => readList(folder.innerAbstractions)).some(innerAbstraction => innerAbstraction.kind === KINDS.CREATED && innerAbstraction.oldPath === file);
  }

  keepsTheHead(theClass) {
    if (isAText(theClass.oldName) || readList(theClass.removed).length || readList(theClass.replacedBy).length || this.holdsAnExistingDefect(theClass)) return false;

    const headNames = [...readList(theClass.extends), ...readList(theClass.implements)].map(readHeadTypeName);
    const declaredNames = theClass.kindWord === FILE_OF_FUNCTIONS ? headNames : [theClass.name, ...headNames];
    return declaredNames.every(name => this.currentTree.holdsTheWord(theClass.file, readLastNamePiece(name)));
  }

  holdsAnExistingDefect(theClass) {
    return readList(this.model.decisions.existingDefects).some(existingDefect => this.model.findClass(existingDefect.class) === theClass);
  }

  keepsTheFields(theClass) {
    return readList(theClass.fields).every(field => !isAText(field.oldName) && !isAText(field.visibility) && this.keepsTheValue(theClass.file, field)
      && this.currentTree.holdsTheWord(theClass.file, field.name)
      && (!isAText(field.type) || !statesTheTypesOfItsFields(theClass.file) || this.currentTree.holdsTheTypeBesideTheName(theClass.file, field)));
  }

  keepsTheValue(file, field) {
    return !isAText(field.value) || this.currentTree.readFileText(file).includes(field.value.trim());
  }
}
