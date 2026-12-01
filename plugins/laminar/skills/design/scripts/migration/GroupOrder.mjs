import { readList, readTypeNames } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createDefect } from "../check/DesignDefect.mjs";
import { findLaterImplementationDefects, findLaterMemberDefects, STAGES_THAT_WRITE_A_CLASS } from "./GroupOrderMembers.mjs";
import { MIGRATION_STAGES } from "./MigrationSteps.mjs";
import { listReplacements } from "./Replacements.mjs";
import { findTestMethodIn2GroupsDefects } from "./TestMethodGroups.mjs";

const MIGRATION_PATH = "migration";

const listNamedTypeTexts = theClass => [
  ...readList(theClass.extends),
  ...readList(theClass.implements),
  ...readList(theClass.fields).map(field => field.type),
  ...readList(theClass.methods).flatMap(method => [method.returns, ...readList(method.parameters).map(parameter => parameter.type)]),
];

export const listNamedClasses = (model, theClass) => {
  const typeClasses = listNamedTypeTexts(theClass).flatMap(readTypeNames).map(typeName => model.findClassOfTheType(typeName, theClass));
  const calledClasses = readList(theClass.methods).flatMap(method => readList(method.calls)).map(called => model.findClass(called));
  return [...new Set([...typeClasses, ...calledClasses])].filter(namedClass => namedClass && namedClass !== theClass);
};

const buildCreateStepOfFileMap = steps => new Map(steps
  .filter(step => step.stage === MIGRATION_STAGES.CREATED_CLASSES)
  .map(step => [step.files[0], step]));

const findLaterFileDefects = (step, createStepOfFileMap) => step.files
  .map(file => ({ file, createStep: createStepOfFileMap.get(file) }))
  .filter(({ createStep }) => createStep && createStep.group > step.group)
  .map(({ file, createStep }) => createDefect(DEFECT_CODES.GROUP_ORDER_BROKEN, MIGRATION_PATH, `step ${step.number} of migration group ${step.group} lists ${file}, and step ${createStep.number} creates that file in the later group ${createStep.group}`));

// A class written in 2 steps of 1 group, its members and then its bodies, is reported once for each class it names.
const findLaterClassDefects = (model, step, createStepOfFileMap, reportedPairs) => {
  if (!STAGES_THAT_WRITE_A_CLASS.has(step.stage)) return [];

  const defects = [];
  for (const writtenClass of model.classes.filter(theClass => theClass.file === step.files[0])) {
    for (const namedClass of listNamedClasses(model, writtenClass)) {
      const createStep = createStepOfFileMap.get(namedClass.file);
      const pairKey = `${model.getClassPath(writtenClass)} ${model.getClassPath(namedClass)}`;
      if (!createStep || createStep.group <= step.group || reportedPairs.has(pairKey)) continue;
      reportedPairs.add(pairKey);
      defects.push(createDefect(DEFECT_CODES.GROUP_ORDER_BROKEN, model.getClassPath(writtenClass), `step ${step.number} of migration group ${step.group} writes ${model.getClassDisplayName(writtenClass)}, which names ${model.getClassDisplayName(namedClass)}, and step ${createStep.number} creates ${model.getClassDisplayName(namedClass)} in the later group ${createStep.group}`));
    }
  }
  return defects;
};

const REMOVED_NAMES = /^removes (.+?) from \S+, once no caller uses them/;

const isTheFileRemoval = (step, removedFile) => step.stage === MIGRATION_STAGES.REMOVALS && step.files[0] === removedFile && step.says.startsWith(`removes the file ${removedFile}`);

const isTheMemberRemoval = (step, { theClass, member }) => step.stage === MIGRATION_STAGES.REMOVALS && step.files[0] === theClass.file
  && (REMOVED_NAMES.exec(step.says)?.[1] || "").split(", ").includes(member);

const createSplitDefect = (model, replacement, step, removedName) => createDefect(DEFECT_CODES.REPLACEMENT_SPLIT_ACROSS_GROUPS, model.getClassPath(replacement.replacement), `step ${step.number} of migration group ${step.group} removes ${removedName}, and ${model.getClassDisplayName(replacement.replacement)}, which replaces ${replacement.removedClassName} as ${replacement.sharedInterface}, is created in group ${replacement.group}, so a stop between the 2 groups leaves 2 implementations of ${replacement.sharedInterface}; give the classes of both files the same group`);

// A replacement and the removal of what it replaces stand in 1 group: the removal of the file and of each method that builds its class, read from the steps of the migration.
export const findReplacementSplitDefects = (model, steps, replacements) => replacements.flatMap(replacement => [
  ...steps.filter(step => isTheFileRemoval(step, replacement.removedFile) && step.group !== replacement.group).map(step => createSplitDefect(model, replacement, step, replacement.removedFile)),
  ...replacement.factoryRemovals.flatMap(factoryRemoval => steps
    .filter(step => isTheMemberRemoval(step, factoryRemoval) && step.group !== replacement.group)
    .map(step => createSplitDefect(model, replacement, step, `${model.getClassDisplayName(factoryRemoval.theClass)}#${factoryRemoval.member}`))),
]);

// A step of 1 group that needs a file, a class, a member or an implementation that a later group writes cannot build, and a replacement whose removal stands in another group leaves 2 implementations of 1 interface after a stop between them; the order is the designer's to change, so the plan only reports it.
export const findGroupOrderDefects = (model, steps, currentTree = null) => {
  const createStepOfFileMap = buildCreateStepOfFileMap(steps);
  const reportedPairs = new Set();
  return [
    ...steps.flatMap(step => [...findLaterFileDefects(step, createStepOfFileMap), ...findLaterClassDefects(model, step, createStepOfFileMap, reportedPairs)]),
    ...findLaterMemberDefects(model, steps, currentTree),
    ...findLaterImplementationDefects(model, steps),
    ...findReplacementSplitDefects(model, steps, listReplacements(model, currentTree)),
    ...findTestMethodIn2GroupsDefects(model, steps),
  ];
};
