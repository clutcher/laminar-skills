import { isAText, readList } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createDefect } from "./DesignDefect.mjs";

const SHOWN_BY_THE_CODE = "shown by the code";

const describeTheItem = finding => `the item ${finding.number}${Number.isFinite(finding.run) ? ` of shape run ${finding.run}` : ""}`;

const isAnsweredQuestion = (model, id) => readList(model.decisions.questions).some(question => question.id === id && question.answer && isAText(question.answer.option));

// A member of a class of the model counts by its name, among the class name, the fields and the methods, also where the change creates the file.
const isAMemberOfTheModel = (model, file, member) => model.classes
  .filter(theClass => theClass.file === file)
  .some(theClass => theClass.name === member || readList(theClass.fields).some(field => field.name === member) || readList(theClass.methods).some(method => method.name === member));

const isAMemberOfTheTree = (currentTree, file, member) => currentTree.holdsTheFile(file) && currentTree.holdsTheWord(file, member);

// The reason why 1 piece of evidence of shownBy shows nothing, else null; without a current tree, evidence outside the model is read by its form alone.
const findWhyTheEvidenceShowsNothing = (model, evidence, currentTree) => {
  if (isAText(evidence.question)) return isAnsweredQuestion(model, evidence.question) ? null : `the question ${evidence.question} is no answered question of the model`;
  if (!isAText(evidence.file) || !isAText(evidence.member)) return "a piece of evidence holds neither a question nor a file with a member";
  if (isAMemberOfTheModel(model, evidence.file, evidence.member) || currentTree === null) return null;
  return isAMemberOfTheTree(currentTree, evidence.file, evidence.member) ? null : `the file ${evidence.file} holds no ${evidence.member} in the current tree or in the model`;
};

// The reason why a finding left as shown by the code is not proven, else null: only a kept item of a shape run takes it, with 1 or more pieces of evidence that each show the answer.
const findWhyTheFindingIsUnproven = (model, finding, currentTree) => {
  if (!Number.isFinite(finding.run)) return `${describeTheItem(finding)} is no item of a shape run`;
  const evidenceList = readList(finding.shownBy);
  if (!evidenceList.length) return `${describeTheItem(finding)} names no evidence under shownBy`;
  return evidenceList.map(evidence => findWhyTheEvidenceShowsNothing(model, evidence, currentTree)).find(Boolean) || null;
};

// A finding that the code shows wrong or already decided ends in autonomous mode with no user, so each piece of evidence it names must stand in the model or in the current tree; a reason that the calling session decided needs no evidence.
export const findShownByTheCodeDefects = (model, currentTree) => {
  const defects = [];
  readList(model.decisions.findings).forEach((finding, at) => {
    const path = `decisions.findings[${at}]`;
    if (finding.reason !== SHOWN_BY_THE_CODE) {
      if (finding.shownBy !== undefined) defects.push(createDefect(DEFECT_CODES.SHOWN_BY_THE_CODE_UNPROVEN, `${path}.shownBy`, `${describeTheItem(finding)} holds shownBy, and only the reason class ${SHOWN_BY_THE_CODE} takes it`));
      return;
    }
    if (isAText(finding.decidedBy)) return;
    const why = findWhyTheFindingIsUnproven(model, finding, currentTree);
    if (why) defects.push(createDefect(DEFECT_CODES.SHOWN_BY_THE_CODE_UNPROVEN, `${path}.shownBy`, `${why}, so ${SHOWN_BY_THE_CODE} does not hold; name the file and the member, or the answered question, that answers the item, or give the item another ending`));
  });
  return defects;
};
