import { createAnswerSchema, createAnswerWithoutTheItemsTooMany, findProblemsOfTheAnswer } from "../checks/AnswerForm.mjs";
import { findProblemsOfTheSchema } from "../checks/AnswerSchema.mjs";
import { createCallHash } from "./CallHash.mjs";

const ID_SEPARATOR = ", ";

export function formatTargetText({ ids }, partNumber) {
  const idsText = ids.join(ID_SEPARATOR);
  return partNumber === undefined ? idsText : `${idsText} inner part ${partNumber}`;
}

function checkTheFormOfTheAnswer({ answerForm, answerSchema, shownFields }, returnedAnswer) {
  if (answerSchema !== undefined) return { answer: returnedAnswer, problems: findProblemsOfTheSchema(answerSchema, returnedAnswer) };

  const answer = createAnswerWithoutTheItemsTooMany(answerForm, returnedAnswer, shownFields);
  return { answer, problems: findProblemsOfTheAnswer(answerForm, answer, shownFields) };
}

export function checkTheAnswerOfTheCall(call, returnedAnswer) {
  const checked = checkTheFormOfTheAnswer(call, returnedAnswer);
  if (checked.problems.length > 0 || call.listProblemsOfTheAnswer === undefined) return checked;
  return { ...checked, problems: call.listProblemsOfTheAnswer(checked.answer) };
}

export class QuestionCall {
  #batch;
  #listProblemsOfTheAnswer;

  constructor({ callHash, label, target, partNumber, resultIds, agentType, model, effort, message, answerForm, answerSchema, shownFields, batch, listProblemsOfTheAnswer }) {
    this.callHash = callHash;
    this.label = label;
    this.target = target;
    this.partNumber = partNumber;
    this.resultIds = resultIds;
    this.agentType = agentType;
    this.model = model;
    this.effort = effort;
    this.message = message;
    this.answerForm = answerForm;
    this.answerSchema = answerSchema;
    this.shownFields = shownFields;
    this.#batch = batch;
    this.#listProblemsOfTheAnswer = listProblemsOfTheAnswer;
  }

  static createForAgent({ agentType, agentText, model, effort, answerForm, answerSchema }, asked) {
    const callHash = createCallHash({ message: asked.message, answerForm: answerForm ?? answerSchema, model, effort, agentText, slotName: asked.slotName });
    return new QuestionCall({ ...asked, callHash, agentType, model, effort, answerForm, answerSchema });
  }

  get batch() {
    return this.#batch;
  }

  // What a slot refuses beyond the form of an answer, such as a ruling on nothing that it asked.
  get listProblemsOfTheAnswer() {
    return this.#listProblemsOfTheAnswer;
  }

  createSchema() {
    return this.answerSchema ?? createAnswerSchema(this.answerForm);
  }
}
