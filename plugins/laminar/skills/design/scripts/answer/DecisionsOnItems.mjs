import { ANSWER_GIVERS, isAText, readList } from "../model/DesignModel.mjs";

export const ACCEPTING_OPTION = "keep the model";

export const ID_OF_AN_ITEM = /^(?:answer|behavior)-[\da-f]{10}$/;

const isDecidedByAPerson = question => isAText(question.answer?.option) && [ANSWER_GIVERS.USER, ANSWER_GIVERS.DELEGATE].includes(question.answer.by);

const listDecisionsOnItems = model => readList(model.decisions.questions).filter(question => ID_OF_AN_ITEM.test(question.id) && isDecidedByAPerson(question));

const acceptsTheModel = question => question.answer.option === ACCEPTING_OPTION;

export const listAcceptedIds = model => new Set(listDecisionsOnItems(model).filter(acceptsTheModel).map(({ id }) => id));

export const readOrderOfIdMap = model => new Map(listDecisionsOnItems(model).filter(question => !acceptsTheModel(question)).map(({ id, answer }) => [id, answer.option]));
