import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

const NORMAL_RESULT = "a normal result";

const NOTHING = "nothing";

const AN_OLDER_VALUE = "an older value";

const AN_EMPTY_LIST = "an empty list";

const WHAT_IS_NOT_SO = "what is not so";

const YES = "yes";

const NOT_SAID = "not said";

const METHOD_SCALE = "method";

const createAnswerForEachCase = (fieldName, values) => ({
  cases: {
    type: "list",
    item: { number: { type: "number", of: "chosenNumbers" }, [fieldName]: { type: "oneOf", values } },
    eachOnce: { field: "number", of: "chosenNumbers" },
  },
});

export const FF = {
  failure: "Fail Fast",
  question: "When something goes wrong, does the one who waits for the result learn it?",
  questionSource: "the review's own",
  report: {
    position: 4,
    title: "Failures told as success",
    explanation: "The one who waits takes the result as real and goes on, so the failure shows late and in another place.",
    keepsItsOwnEntry: true,
  },
  checks: {
    failureToldAsSuccess: {
      guide: "For each thing that can go wrong, write what the one who waits for the result gets then, and check that this result claims nothing that did not happen.",
      guideSource: "the review's own",
      needs: { name: 1, textsInside: 1 },
      joinsFindings: true,
      steps: {
        whichTextsTellOfAFailure: {
          ask: "FF1-which-texts-tell-of-a-failure",
          sees: ["name", "textsInside"],
          answer: { numbers: { type: "numbers", of: "textsInside" } },
        },
        whatTheOneWhoWaitsGets: {
          ask: "FF2-what-the-one-who-waits-gets",
          after: ["whichTextsTellOfAFailure"],
          chosenNumbers: { of: "textsInside", choose: ({ whichTextsTellOfAFailure }) => whichTextsTellOfAFailure.numbers },
          sees: ["name", "textsInside", "chosenNumbers"],
          answer: createAnswerForEachCase("gets", ["that it failed", "that a part is missing", NORMAL_RESULT, NOTHING, NOT_SAID]),
        },
        whatTheResultSays: {
          ask: "FF3-what-the-result-says",
          after: ["whatTheOneWhoWaitsGets"],
          chosenNumbers: { of: "textsInside", choose: ({ whatTheOneWhoWaitsGets }) => listNumbersWithTheAnswer(whatTheOneWhoWaitsGets, "gets", NORMAL_RESULT) },
          sees: ["name", "textsInside", "chosenNumbers"],
          answer: createAnswerForEachCase("says", ["what is so", "a default", AN_OLDER_VALUE, AN_EMPTY_LIST, WHAT_IS_NOT_SO, NOT_SAID]),
        },
        whetherSomebodyGoesOn: {
          ask: "FF4-whether-somebody-goes-on",
          after: ["whatTheOneWhoWaitsGets"],
          chosenNumbers: { of: "textsInside", choose: ({ whatTheOneWhoWaitsGets }) => listNumbersWithTheAnswer(whatTheOneWhoWaitsGets, "gets", NOTHING) },
          sees: ["name", "textsInside", "users", "chosenNumbers"],
          answer: createAnswerForEachCase("goesOn", [YES, "no", NOT_SAID]),
        },
      },
      decide: findFailureToldAsSuccess,
    },
    ...createCheckOfTheJudge({
      marker: "FF",
      judgeType: "judge-correctness-prevention",
      checkId: "CP7",
      guide: "For each failure that the code catches, ask whether the one who waits for the result learns of it.",
    }),
  },
  search: null,
  decideByModel: null,
};

function listNumbersWithTheAnswer(answer, fieldName, wantedValue) {
  const cases = answer?.cases ?? [];
  return cases.filter(each => each[fieldName] === wantedValue).map(({ number }) => number);
}

const listNumbersWithTheClaim = (whatTheResultSays, claim) => listNumbersWithTheAnswer(whatTheResultSays, "says", claim);

const sortNumbers = numbers => [...numbers].sort((left, right) => left - right);

function groupTheNeighboringLines(numbers) {
  const groups = [];
  for (const number of numbers) {
    const lastGroup = groups.at(-1);
    if (lastGroup?.at(-1) === number - 1) lastGroup.push(number);
    else groups.push([number]);
  }
  return groups;
}

function groupTheTextsOfOneSourceLine(numbers, textsInside) {
  const formatSourceLine = wantedNumber => {
    const { place } = textsInside.find(({ number }) => number === wantedNumber);
    return `${place.source}:${place.fromLine}`;
  };
  return [...Map.groupBy(numbers, formatSourceLine).values()];
}

function groupTheNumbersOfOneResult(numbers, { scale, textsInside }) {
  const sortedNumbers = sortNumbers(numbers);
  return scale === METHOD_SCALE ? groupTheNeighboringLines(sortedNumbers) : groupTheTextsOfOneSourceLine(sortedNumbers, textsInside);
}

function listFindings(numbers, fields, writeSentence) {
  const { textsInside } = fields;
  return groupTheNumbersOfOneResult(numbers, fields).map(group => ({ why: createSentences(group, textsInside, writeSentence).join(" "), cites: { textsInside: group } }));
}

const isBesideAFinding = (number, numbersOfTheFindings) => numbersOfTheFindings.some(numberOfAFinding => Math.abs(numberOfAFinding - number) === 1);

function leaveOutTheLinesBesideAFinding(numbers, numbersOfTheFindings, scale) {
  return scale === METHOD_SCALE ? numbers.filter(number => !isBesideAFinding(number, numbersOfTheFindings)) : numbers;
}

function listQuestions({ whatTheOneWhoWaitsGets, whatTheResultSays, whetherSomebodyGoesOn }, { scale, textsInside }, numbersOfTheFindings) {
  const leaveOutTheKnownFailures = numbers => leaveOutTheLinesBesideAFinding(numbers, numbersOfTheFindings, scale);
  const untoldOutcomes = leaveOutTheKnownFailures(listNumbersWithTheAnswer(whatTheOneWhoWaitsGets, "gets", NOT_SAID));
  const olderValues = leaveOutTheKnownFailures(listNumbersWithTheClaim(whatTheResultSays, AN_OLDER_VALUE));
  const emptyLists = leaveOutTheKnownFailures(listNumbersWithTheClaim(whatTheResultSays, AN_EMPTY_LIST));
  const uncertainResults = leaveOutTheKnownFailures(listNumbersWithTheClaim(whatTheResultSays, NOT_SAID));
  const uncertainFailures = leaveOutTheKnownFailures(listNumbersWithTheAnswer(whetherSomebodyGoesOn, "goesOn", NOT_SAID));
  const openNumbers = [untoldOutcomes, olderValues, emptyLists, uncertainResults, uncertainFailures].flat();
  if (openNumbers.length === 0) return [];

  const questions = [
    ...createSentences(untoldOutcomes, textsInside, quotes => `When this goes wrong, what does the one who waits get: ${quotes}?`),
    ...createSentences(olderValues, textsInside, quotes => `When something goes wrong, does the one who waits learn that the value is an older one: ${quotes}?`),
    ...createSentences(emptyLists, textsInside, quotes => `When something goes wrong, does the one who waits learn that the list could not be filled: ${quotes}?`),
    ...createSentences(uncertainResults, textsInside, quotes => `When something goes wrong, is the result that the one who waits gets still true: ${quotes}?`),
    ...createSentences(uncertainFailures, textsInside, quotes => `When something goes wrong, does somebody go on as if it had worked: ${quotes}?`),
  ];
  return [{ consider: questions.join(" "), cites: { textsInside: sortNumbers(openNumbers) } }];
}

function findFailureToldAsSuccess(answers, fields) {
  const falseResults = listNumbersWithTheClaim(answers.whatTheResultSays, WHAT_IS_NOT_SO);
  const hiddenFailures = listNumbersWithTheAnswer(answers.whetherSomebodyGoesOn, "goesOn", YES);
  const results = [
    ...listFindings(falseResults, fields, quotes => `When something goes wrong, the one who waits gets a normal result that is not true: ${quotes}.`),
    ...listFindings(hiddenFailures, fields, quotes => `When something goes wrong, nobody learns it, and the work goes on: ${quotes}.`),
    ...listQuestions(answers, fields, [...falseResults, ...hiddenFailures]),
  ];
  return results.length === 0 ? undefined : results;
}

function createSentences(numbers, textsInside, writeSentence) {
  if (numbers.length === 0) return [];

  const quotes = textsInside.filter(({ number }) => numbers.includes(number)).map(({ text }) => `"${removeEndMarks(text)}"`);
  return [writeSentence(quotes.join(" and "))];
}

const removeEndMarks = text => text.trim().replace(/[.!?]+$/, "");
