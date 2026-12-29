const MOST_QUESTIONS_OF_1_CALL = 8;

const splitIntoCalls = questions => Array.from(
  { length: Math.ceil(questions.length / MOST_QUESTIONS_OF_1_CALL) },
  (_, order) => questions.slice(order * MOST_QUESTIONS_OF_1_CALL, (order + 1) * MOST_QUESTIONS_OF_1_CALL),
);

// The finder reads a document whole in every call, so its questions stay together; in code each question needs its own search.
const splitQuestionsOfAFile = (questions, givenInput) => (givenInput.documents.length ? [questions] : splitIntoCalls(questions));

export const splitQuestionsOfAWave = (questions, givenInput) => [...Map.groupBy(questions, question => question.file).values()]
  .flatMap(questionsOfAFile => splitQuestionsOfAFile(questionsOfAFile, givenInput));
