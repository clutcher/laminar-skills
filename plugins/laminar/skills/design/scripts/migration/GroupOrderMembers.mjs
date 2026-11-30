import { isAText, isAnInterface, isATestFileOfTheModel, isMarkedUnchanged, KINDS, readHeadTypeName, readList, readTypeNames } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createDefect } from "../check/DesignDefect.mjs";
import { MIGRATION_STAGES } from "./MigrationSteps.mjs";

// The stages whose step writes the classes of its first file, so the step needs every class those classes name.
export const STAGES_THAT_WRITE_A_CLASS = new Set([MIGRATION_STAGES.CREATED_CLASSES, MIGRATION_STAGES.CHANGED_MEMBERS, MIGRATION_STAGES.BODIES]);

const FIRST_GROUP = 1;

const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__"]);

const MEMBER_MARK = "#";

const readGroup = theClass => (Number.isFinite(theClass.group) ? theClass.group : FIRST_GROUP);

const isWrittenInAGroup = (model, theClass) => model.isChangedClass(theClass) && !model.isRemovedClass(theClass);

const findWritingStep = (steps, theClass, group) => steps.find(step => STAGES_THAT_WRITE_A_CLASS.has(step.stage) && step.group === group && step.files[0] === theClass.file);

const readCurrentFile = (model, theClass) => {
  const child = model.findChildOfTheFile(theClass.file);
  return child && isAText(child.oldPath) ? child.oldPath : theClass.file;
};

// Whether the later group writes the member in a form the tree does not hold yet: a renamed method, a file the tree lacks, a signature or a word the tree lacks.
const isWrittenNewInTheTree = (model, currentTree, calleeClass, memberName) => {
  const method = readList(calleeClass.methods).find(listed => listed.name === memberName);
  const field = readList(calleeClass.fields).find(listed => listed.name === memberName);
  if (!method && !field) return false;
  if (method && isMarkedUnchanged(method)) return false;
  if (method && isAText(method.oldName)) return true;

  const currentFile = readCurrentFile(model, calleeClass);
  if (currentTree.readFileText(currentFile) === null) return true;
  return method ? !currentTree.holdsTheSignature(currentFile, method) : !currentTree.holdsTheWord(currentFile, field.name);
};

const listCalledMembers = (model, method) => readList(method.calls)
  .filter(call => isAText(call) && call.includes(MEMBER_MARK))
  .map(call => ({ calleeClass: model.findClass(call.slice(0, call.lastIndexOf(MEMBER_MARK))), memberName: call.slice(call.lastIndexOf(MEMBER_MARK) + 1) }))
  .filter(({ calleeClass }) => calleeClass);

const createLaterMemberDefect = (model, steps, { theClass, method, calleeClass, memberName }) => {
  const writingStep = findWritingStep(steps, theClass, readGroup(theClass));
  const laterStep = findWritingStep(steps, calleeClass, readGroup(calleeClass));
  if (!writingStep || !laterStep) return null;

  const callee = `${model.getClassDisplayName(calleeClass)}${MEMBER_MARK}${memberName}`;
  const sentence = `step ${writingStep.number} of migration group ${writingStep.group} writes ${model.getMethodDisplayName(theClass, method)}, which calls ${callee}, and step ${laterStep.number} writes ${callee} in the later group ${laterStep.group}; move ${model.getClassDisplayName(theClass)} into group ${laterStep.group} or later, or move ${model.getClassDisplayName(calleeClass)} into group ${writingStep.group} or earlier`;
  return createDefect(DEFECT_CODES.GROUP_ORDER_BROKEN, model.getClassPath(theClass), sentence);
};

// A changed method of a class in group n that calls a member which a later group writes new, in a class that exists in the tree: the member is not there when group n builds.
// A class the later group creates is reported by the check of the named classes, and without a tree no member is known to be new.
export const findLaterMemberDefects = (model, steps, currentTree) => {
  if (!currentTree) return [];

  const defects = [];
  for (const theClass of model.classes.filter(other => isWrittenInAGroup(model, other))) {
    const reportedCallees = new Set();
    for (const method of readList(theClass.methods).filter(listed => !isMarkedUnchanged(listed))) {
      for (const { calleeClass, memberName } of listCalledMembers(model, method)) {
        const callee = `${model.getClassPath(calleeClass)}${MEMBER_MARK}${memberName}`;
        const isInTheLaterGroup = calleeClass !== theClass && isWrittenInAGroup(model, calleeClass) && readGroup(calleeClass) > readGroup(theClass);
        if (!isInTheLaterGroup || model.getKindOfClass(calleeClass) === KINDS.CREATED || reportedCallees.has(callee)) continue;
        if (!isWrittenNewInTheTree(model, currentTree, calleeClass, memberName)) continue;
        reportedCallees.add(callee);
        const defect = createLaterMemberDefect(model, steps, { theClass, method, calleeClass, memberName });
        if (defect) defects.push(defect);
      }
    }
  }
  return defects;
};

const listTakenTypes = theClass => [
  ...readList(theClass.fields).filter(field => !field.static).map(field => field.type),
  ...readList(theClass.methods).filter(method => method.name === theClass.name || CONSTRUCTOR_NAMES.has(method.name)).flatMap(method => readList(method.parameters).map(parameter => parameter.type)),
];

const isNamedIn = (model, typeText, referringClass, interfaceClass) => readTypeNames(typeText).some(typeName => model.findClassOfTheType(typeName, referringClass) === interfaceClass);

// The classes that give the interface an implementation or a method that returns it, with the group each one is written in; a class the change leaves alone stands in group 0.
const listProviders = (model, interfaceClass) => {
  const providers = [];
  for (const provider of model.classes.filter(other => other !== interfaceClass && !model.isRemovedClass(other) && !isATestFileOfTheModel(model, other.file || ""))) {
    const group = model.isChangedClass(provider) ? readGroup(provider) : 0;
    if ([...readList(provider.implements), ...readList(provider.extends)].some(typeText => isNamedIn(model, typeText, provider, interfaceClass))) providers.push({ provider, group });
    if (isAnInterface(provider)) continue;
    const isAFactory = readList(provider.methods).some(method => method.name !== provider.name && model.findClassOfTheType(readHeadTypeName(method.returns || ""), provider) === interfaceClass);
    if (isAFactory) providers.push({ provider, group });
  }
  return providers;
};

const callsTheConstructorOf = (theClass, method) => readList(method.calls).some(call => call === theClass.name
  || call.startsWith(`${theClass.name}${MEMBER_MARK}`) && (call.endsWith(`${MEMBER_MARK}${theClass.name}`) || CONSTRUCTOR_NAMES.has(call.slice(call.lastIndexOf(MEMBER_MARK) + 1))));

// What builds the class by the end of its group: the callers in the tree of a modified class, whose changed constructor the step of the group updates, or a method of a class in that group or an earlier one that calls the constructor.
const isBuiltByTheGroup = (model, theClass) => {
  if (model.getKindOfClass(theClass) === KINDS.MODIFIED) return true;

  return model.classes.some(caller => caller !== theClass && isWrittenInAGroup(model, caller) && readGroup(caller) <= readGroup(theClass)
    && readList(caller.methods).some(method => callsTheConstructorOf(theClass, method)));
};

const createLaterImplementationDefect = (model, steps, { theClass, interfaceClass, later }) => {
  const writingStep = findWritingStep(steps, theClass, readGroup(theClass));
  const laterStep = findWritingStep(steps, later.provider, later.group);
  if (!writingStep || !laterStep) return null;

  const sentence = `step ${writingStep.number} of migration group ${writingStep.group} gives ${model.getClassDisplayName(theClass)} a ${model.getClassDisplayName(interfaceClass)}, and its only implementation ${model.getClassDisplayName(later.provider)} comes in the later group ${later.group} (step ${laterStep.number}); move ${model.getClassDisplayName(theClass)} into group ${later.group} or later, or move ${model.getClassDisplayName(later.provider)} into group ${writingStep.group} or earlier`;
  return createDefect(DEFECT_CODES.GROUP_ORDER_IMPLEMENTATION_LATER, model.getClassPath(theClass), sentence);
};

// A class of group n that takes a created interface whose implementations all come in a later group cannot be built, wired or started by the end of group n, where something builds the class by then.
export const findLaterImplementationDefects = (model, steps) => {
  const defects = [];
  for (const theClass of model.classes.filter(other => isWrittenInAGroup(model, other) && !isATestFileOfTheModel(model, other.file || ""))) {
    const interfaceClasses = new Set(listTakenTypes(theClass).flatMap(readTypeNames).map(typeName => model.findClassOfTheType(typeName, theClass))
      .filter(typeClass => typeClass && isAnInterface(typeClass) && model.getKindOfClass(typeClass) === KINDS.CREATED));
    for (const interfaceClass of interfaceClasses) {
      const providers = listProviders(model, interfaceClass);
      if (!providers.length || providers.some(({ group }) => group <= readGroup(theClass)) || !isBuiltByTheGroup(model, theClass)) continue;
      const later = providers.reduce((earliest, provider) => (provider.group < earliest.group ? provider : earliest));
      const defect = createLaterImplementationDefect(model, steps, { theClass, interfaceClass, later });
      if (defect) defects.push(defect);
    }
  }
  return defects;
};
