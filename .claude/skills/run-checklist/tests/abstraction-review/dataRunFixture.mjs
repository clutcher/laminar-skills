import path from "node:path";
import { createAbstraction, createAbstractionsFile, createPlace, createRelation, createStatedText } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";

const { createAnswerByStepNameMap, createCallsOfTheStage, createFinderOfTheOtherSide, listStepsOfThePair, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const CHANGE_IN_SEVERAL_PLACES = (await readShippedChecks()).find(check => check.id === "IM/changeInSeveralPlaces");

const LAST_STAGE = 4;

export const ORDERS_ID = "design:/orders";

const createThing = ({ id, name, enclosingAbstractionId }) => createAbstraction({ id, name, enclosingAbstractionId, visiblePart: createStatedText("a part of the shop") });

export const createRelationOfTheShop = (fromId, relation, toId, text, heading) => createRelation({ kind: relation, fromId, toId, place: createPlace(5, 5, heading), text });

export const createShopOfTheWriters = (things, relations) => createAbstractionsFile([...things, { id: ORDERS_ID, name: "orders" }].map(createThing), relations);

export function decideOnTheOrders(file, { changes, lasts, wordsOnTheTime = "until the move", does = changes.map(() => "changes"), wordsOnTheWrite, shared = [{ data: "orders", writers: changes.map((change, index) => index + 1) }] }) {
  const { pairs } = matchChecksToAbstractions(file, [CHANGE_IN_SEVERAL_PLACES], []);
  const book = createAnswerBook();
  const messageByQuestionIdMap = new Map();
  const createAnswerByQuestionIdMap = {
    IM8: () => ({ shared }),
    IM9: ({ words }) => ({ changes: changes.map((change, index) => ({ number: index + 1, words: change === "itself" ? words[index] : "", change })) }),
    IM10: () => ({ times: lasts.map((howLong, index) => ({ number: index + 1, words: wordsOnTheTime, lasts: howLong })) }),
    IM12: ({ words }) => ({ writes: does.map((whatItDoes, index) => ({ number: index + 1, words: wordsOnTheWrite ?? words[index], does: whatItDoes })) }),
  };
  const pair = pairs.find(({ target }) => target.ids[0] === ORDERS_ID);
  const words = pair.fields.writers.map(({ statedWrites }) => statedWrites[0].text);
  for (let stage = 1; stage <= LAST_STAGE; stage += 1) {
    book.answerTheCalls(createCallsOfTheStage([pair], book.findAnswerByHash, stage), call => {
      const [questionId] = call.label.split(" ");
      messageByQuestionIdMap.set(questionId, call.message);
      return createAnswerByQuestionIdMap[questionId]({ words });
    });
  }
  const answers = createAnswerByStepNameMap(listStepsOfThePair(pair, book.findAnswerByHash));
  return { decision: CHANGE_IN_SEVERAL_PLACES.decide(answers, pair.fields, createFinderOfTheOtherSide(pair, book.findAnswerByHash)), messageByQuestionIdMap };
}
