import { DesignModel, KINDS, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { carryTheModel } from "../plan/CarriedModel.mjs";

export const CLASS_LEFT_OUT = "class-left-out";

const KINDS_THAT_KEEP_THE_FILE = new Set([KINDS.MODIFIED, KINDS.UNCHANGED]);

const formatTheParameters = method => readList(method.parameters).map(({ name, type }) => [name ?? null, type ?? null]);

const formatTheWrittenMethod = method => JSON.stringify([method.name, method.oldName ?? null, method.visibility ?? null, method.static === true, method.returns ?? null, formatTheParameters(method), method.body ?? null]);

const formatTheField = field => JSON.stringify([field.name, field.oldName ?? null, field.type ?? null, field.value ?? null]);

const formatTheHead = theClass => JSON.stringify([theClass.oldName ?? null, theClass.kindWord ?? null, readList(theClass.extends), readList(theClass.implements)]);

const holdsATextMissingFrom = (texts, otherTexts) => texts.some(text => !otherTexts.includes(text));

const listWrittenMethodTexts = theClass => readList(theClass.methods).filter(method => !isMarkedUnchanged(method)).map(formatTheWrittenMethod);

const isAFieldToWrite = (field, file, currentTree) => isAText(field.oldName)
  || !currentTree.holdsTheWord(file, field.name)
  || (isAText(field.type) && !currentTree.holdsTheTypeBesideTheName(file, field));

const holdsAFieldToWrite = (theClass, classBefore, currentTree) => {
  const fieldsNow = readList(theClass.fields);
  const fieldsBefore = readList(classBefore.fields);
  const textsBefore = fieldsBefore.map(formatTheField);
  const namesNow = new Set(fieldsNow.flatMap(field => [field.name, field.oldName]));
  return fieldsNow.some(field => !textsBefore.includes(formatTheField(field)) && isAFieldToWrite(field, theClass.file, currentTree))
    || fieldsBefore.some(field => !namesNow.has(field.name) && currentTree.holdsTheWord(theClass.file, field.name));
};

const differsFrom = (theClass, classBefore, currentTree) => formatTheHead(theClass) !== formatTheHead(classBefore)
  || holdsAFieldToWrite(theClass, classBefore, currentTree)
  || holdsATextMissingFrom(readList(theClass.removed), readList(classBefore.removed))
  || holdsATextMissingFrom(listWrittenMethodTexts(theClass), listWrittenMethodTexts(classBefore));

const isAddedForAWriter = theClass => Number.isFinite(theClass.group) || listWrittenMethodTexts(theClass).length > 0;

const isChangedOrRemoved = (model, theClass) => isAText(theClass.file) && (model.isChangedClass(theClass) || model.isRemovedClass(theClass));

const findTheClassBefore = (modelBefore, theClass) => modelBefore.classes.find(other => other.file === theClass.file && (other.name === theClass.name || other.name === theClass.oldName)) ?? null;

const bringsAFileTheTreeLacks = (model, theClass, currentTree) => !KINDS_THAT_KEEP_THE_FILE.has(model.getKindOfClass(theClass)) && !model.isRemovedClass(theClass) && !currentTree.holdsThePath(theClass.file);

const holdsAMethodTheTreeLacks = (theClass, currentTree) => currentTree.readFileText(theClass.file) !== null
  && readList(theClass.methods).some(method => !isMarkedUnchanged(method) && isAText(method.name) && !currentTree.holdsTheWord(theClass.file, method.name));

export const listClassesToWrite = (model, modelBefore, currentTree, unfinishedGroups) => {
  if (!modelBefore || !currentTree) return [];

  const carriedBefore = new DesignModel(carryTheModel(modelBefore, currentTree, unfinishedGroups).model);
  return model.classes.filter(theClass => isChangedOrRemoved(model, theClass)).filter(theClass => {
    const classBefore = findTheClassBefore(carriedBefore, theClass);
    if (!classBefore || !isChangedOrRemoved(carriedBefore, classBefore)) return isAddedForAWriter(theClass);
    return differsFrom(theClass, classBefore, currentTree)
      || model.getKindOfClass(theClass) !== carriedBefore.getKindOfClass(classBefore)
      || bringsAFileTheTreeLacks(model, theClass, currentTree)
      || holdsAMethodTheTreeLacks(theClass, currentTree);
  });
};

export const findClassLeftOutDefects = (model, steps, classesToWrite) => {
  const filesOfTheSteps = new Set(steps.flatMap(step => step.files));
  return classesToWrite
    .filter(theClass => !filesOfTheSteps.has(theClass.file))
    .map(theClass => ({ code: CLASS_LEFT_OUT, sentence: `${model.getClassDisplayName(theClass)} of ${theClass.file} changes in this plan, and no step of the migration writes it; list its file as an inner abstraction of its folder with its kind, or take its change out of the model` }));
};
