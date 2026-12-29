const UNNAMED_PART_FOLDER = new URL("../../../../../plugins/laminar/skills/review/analyse-abstractions/simplicity/unnamed-part-failure/", import.meta.url);

export const importUnnamedPartModule = fileName => import(new URL(fileName, UNNAMED_PART_FOLDER));

export const createNumberedEntries = names => names.map((name, index) => ({ number: index + 1, name }));

export const createFields = (name, namesOfEachList) => ({
  name,
  innerAbstractions: createNumberedEntries(namesOfEachList.innerAbstractions ?? []),
  publicMethods: createNumberedEntries(namesOfEachList.publicMethods ?? []),
  publicFields: createNumberedEntries(namesOfEachList.publicFields ?? []),
});

export const LATER_QUESTIONS = Object.freeze(["WhetherEachIsADirectPart", "WhereEachBelongs", "WhichSchemaTheListMatches", "WhichNamesOnlyListSteps", "WhetherSomeTellOf1SmallerThing"]);

export function createAnswersWithNoGroup(listName, entryCount) {
  const numbers = Array.from({ length: entryCount }, (_, index) => index + 1);
  return {
    [`${listName}WhichAreTogether`]: { anyGroup: "none", groups: [] },
    [`${listName}WhetherEachIsADirectPart`]: { entries: numbers.map(number => ({ number, answer: "direct part", of: "" })) },
    [`${listName}WhereEachBelongs`]: { entries: numbers.map(number => ({ number, place: "here" })) },
    [`${listName}WhichSchemaTheListMatches`]: { schema: "none", places: numbers.map(number => ({ number, place: "none" })) },
    [`${listName}WhichNamesOnlyListSteps`]: { numbers: [] },
    [`${listName}WhetherSomeTellOf1SmallerThing`]: { first: "all about Name itself", groups: [] },
  };
}

const QUESTION_IDS = Object.freeze(["UP1", "UP2", "UP3", "UP4", "UP5", "UP20"]);

const STEP_NAME_ENDING_BY_QUESTION_ID_MAP = new Map(["WhichAreTogether", ...LATER_QUESTIONS].map((ending, index) => [QUESTION_IDS[index], ending]));

const readQuestionId = ({ label }) => label.split(" ")[0];

export const createGroupOfTheLast2Of4 = thing => ({ anyGroup: "some", groups: [{ members: [3, 4], thing }] });

export function createAnswerWithNoGroup(call) {
  const answers = createAnswersWithNoGroup("innerAbstractions", call.shownFields?.innerAbstractions.length ?? 4);
  return answers[`innerAbstractions${STEP_NAME_ENDING_BY_QUESTION_ID_MAP.get(readQuestionId(call))}`];
}

// The first question names the group, and the question on direct parts is its second.
export function createAnswerThatFindsTheLast2Of4(call, thing) {
  if (readQuestionId(call) === "UP1") return createGroupOfTheLast2Of4(thing);
  if (readQuestionId(call) === "UP2") return createDirectPartAnswer(4, { 3: thing, 4: thing });
  return createAnswerWithNoGroup(call);
}

export const createDirectPartAnswer = (entryCount, thingByNumber) => ({
  entries: Array.from({ length: entryCount }, (_, index) => {
    const of = thingByNumber[index + 1] ?? "";
    return { number: index + 1, answer: of === "" ? "direct part" : "detail", of };
  }),
});

export const createPlaceAnswer = (entryCount, placeByNumber) => ({
  entries: Array.from({ length: entryCount }, (_, index) => ({ number: index + 1, place: placeByNumber[index + 1] ?? "here" })),
});
