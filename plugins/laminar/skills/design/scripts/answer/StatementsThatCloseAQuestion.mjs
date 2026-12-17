import { OVERRIDE_KINDS, isAText, isAnInterface, readList } from "../model/DesignModel.mjs";
import { listRenamedKeys } from "../migration/RenamedKeySteps.mjs";
import { isAnOpenQuestion } from "../plan/PlanFolder.mjs";
import { listPlannedCode } from "./PlannedCode.mjs";

export const STATEMENT_KINDS = Object.freeze({
  RENAMED_KEY: "renamed key", OVERRIDE: "override", DEPTH: "depth of a choice", DEFECT_NOT_FIXED: "defect not fixed", KEPT_AFTER_A_STOP: "form kept after a stop",
  OPEN_QUESTION: "question left open", TEST_NAME_FORMS: "forms of a test name", ZONE_ORDER: "zone order", REMOVED_TEST: "removed test", SECOND_CALL: "second call of an exit",
});

const DEFAULT_ZONE_ORDER = "default";

const DEPTH_TAKERS_THAT_CLOSE_A_CHECK = new Set(["forecast", "user"]);

const createStatement = ({ kind, about, question, answers, identity, plannedCode = [] }) => ({ kind, about, question, answer: answers.filter(isAText).join("\n"), identity, plannedCode });

const listRenamedKeyStatements = model => listRenamedKeys(model).map(({ oldKey, newKey, reason }) => createStatement({
  kind: STATEMENT_KINDS.RENAMED_KEY,
  about: oldKey,
  question: `is ${newKey} the better name of the configuration key ${oldKey}, and does no place outside the files of the repository still set or read ${oldKey}`,
  answers: [reason, `the migration renames the key to ${newKey} in each file that holds it`],
  identity: [oldKey, newKey],
}));

const listOverrides = model => readList(model.decisions.conventions?.overrides).filter(({ kind }) => kind === OVERRIDE_KINDS.OVERRIDE).map(({ project, codeStyle, says }) => createStatement({
  kind: STATEMENT_KINDS.OVERRIDE,
  about: codeStyle ?? "",
  question: `does the rule ${project} take the place of the rule ${codeStyle}, so that no check of ${codeStyle} runs on the design`,
  answers: [`${project} wins over ${codeStyle}`, says],
  identity: [project, codeStyle],
}));

const namesAnInterface = (model, { owner, depth }) => model.classes.filter(isAnInterface).some(({ name }) => name === owner || String(depth.shape ?? "").includes(name));

const turnsOffTheInterfaceCheck = (model, owner) => DEPTH_TAKERS_THAT_CLOSE_A_CHECK.has(owner.depth?.takenBy) && namesAnInterface(model, owner);

const listDepths = model => readList(model.decisions.owners).filter(owner => turnsOffTheInterfaceCheck(model, owner)).map(({ owner, decision, depth, forecast }) => createStatement({
  kind: STATEMENT_KINDS.DEPTH,
  about: owner ?? "",
  question: `does the choice of ${owner}, ${decision}, have a second answer that earns the boundary ${depth.shape}`,
  answers: [`taken by ${depth.takenBy}: ${depth.reason ?? ""}`, forecast ? `forecast: ${forecast.evidence}, ${forecast.reason}` : ""],
  identity: [owner, decision, depth.shape],
  plannedCode: listPlannedCode(model, owner ?? ""),
}));

const listDefectsNotFixed = model => readList(model.decisions.existingDefects).filter(({ notFixed }) => isAText(notFixed)).map(({ class: className, member, defect, notFixed }) => createStatement({
  kind: STATEMENT_KINDS.DEFECT_NOT_FIXED,
  about: [className, member].filter(isAText).join("#"),
  question: defect ?? "",
  answers: [notFixed],
  identity: [className, member, defect],
}));

const listFormsKeptAfterAStop = model => readList(model.decisions.stops).filter(({ keptBy }) => isAText(keptBy)).map(({ at, says, plan, keptBy }) => createStatement({
  kind: STATEMENT_KINDS.KEPT_AFTER_A_STOP,
  about: at ?? "",
  question: says ?? "",
  answers: [keptBy],
  identity: [at, plan, says],
  plannedCode: listPlannedCode(model, at ?? ""),
}));

const listQuestionsLeftOpen = model => readList(model.decisions.questions).filter(isAnOpenQuestion).map(({ id, fact, recommendation }) => createStatement({
  kind: STATEMENT_KINDS.OPEN_QUESTION,
  about: id,
  question: fact ?? "",
  answers: ["the question decides no line that a writer writes in this change, so the plan may go on with no answer", recommendation],
  identity: [id],
}));

const listTestNameForms = model => {
  const { testNameForms } = model.decisions.conventions ?? {};
  if (!readList(testNameForms).length) return [];
  return [createStatement({
    kind: STATEMENT_KINDS.TEST_NAME_FORMS,
    about: "conventions.testNameForms",
    question: "which forms of a test name do the rule files of the project state",
    answers: testNameForms,
    identity: ["testNameForms"],
  })];
};

const listZoneOrder = model => {
  const { zoneOrder, files } = model.decisions.conventions ?? {};
  if (!isAText(zoneOrder) || !readList(files).length) return [];
  return [createStatement({
    kind: STATEMENT_KINDS.ZONE_ORDER,
    about: "conventions.zoneOrder",
    question: "which rule file of the project holds the zone order",
    answers: [zoneOrder === DEFAULT_ZONE_ORDER ? "none of them, so the default zone order holds" : zoneOrder],
    identity: ["zoneOrder"],
  })];
};

const listRemovedTests = model => readList(model.decisions.tests?.removed).map(({ class: className, file, test, why }) => createStatement({
  kind: STATEMENT_KINDS.REMOVED_TEST,
  about: className ?? "",
  question: `why may the test ${test} of ${file} go`,
  answers: [why],
  identity: [file, test],
}));

const listSecondCalls = model => readList(model.decisions.exits).filter(({ failure }) => isAText(failure?.secondCall)).map(({ exit, failure }) => createStatement({
  kind: STATEMENT_KINDS.SECOND_CALL,
  about: exit ?? "",
  question: `what does a second call of ${exit} change again, and what makes it safe`,
  answers: [failure.secondCall],
  identity: [exit],
  plannedCode: listPlannedCode(model, exit ?? ""),
}));

export const listStatementsThatCloseAQuestion = model => [listRenamedKeyStatements, listOverrides, listDepths, listDefectsNotFixed, listFormsKeptAfterAStop, listQuestionsLeftOpen, listTestNameForms, listZoneOrder, listRemovedTests, listSecondCalls]
  .flatMap(listStatements => listStatements(model));
