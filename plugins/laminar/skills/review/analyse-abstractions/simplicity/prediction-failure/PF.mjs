import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";
import { createCheckOfTheScript } from "../../../scripts/review/findings/checks/ScriptCheck.mjs";

const WRONG = "wrong";

const NEW = "new";

const MISLEADS = "misleads";

const WORDS_OF_A_QUOTED_TEXT = 8;

const createVerdictOfEachStatement = values => ({
  verdicts: {
    type: "list",
    item: { number: { type: "number", of: "statements" }, verdict: { type: "oneOf", values } },
    eachOnce: { field: "number", of: "statements" },
  },
});

export const PF = {
  failure: "Prediction Failure",
  question: "Does my prediction from the name match what happens inside?",
  report: {
    position: 2,
    title: "Names that mislead",
    explanation: "The name makes a reader expect 1 thing, and the lines below it say another.",
  },
  checks: {
    misleadingName: {
      guide: "Before you write the internals of an abstraction, write what its name predicts, and check that the internals of the abstraction do exactly that.",
      guideSource: "the review's own",
      needs: { name: 1, statements: 1 },
      leavesOutAPassingMention: true,
      leavesOutANameOfAStandard: true,
      leavesOutAnId: true,
      leavesOutANameInCode: true,
      steps: {
        whatTheNamePredicts: {
          ask: "PF1-what-the-name-predicts",
          sees: ["sourceWord", "namesTheSubject", "name", "enclosing.name"],
          answer: {
            prediction: { type: "text", words: 15 },
          },
        },
        whatEachStatementDoes: {
          ask: "PF2-what-each-statement-does-to-the-prediction",
          sees: ["namesTheSubject", "name", "enclosing.name", "answers.whatTheNamePredicts.prediction", "statements"],
          answer: createVerdictOfEachStatement(["expected", NEW, WRONG]),
        },
        whetherTheNameMisleads: {
          ask: "PF3-whether-the-name-misleads",
          after: ["whatEachStatementDoes"],
          when: ({ whatEachStatementDoes }) => listNumbersOfTheVerdict(whatEachStatementDoes, WRONG).length > 0,
          shownStatements: ({ whatEachStatementDoes }) => listNumbersOfTheVerdict(whatEachStatementDoes, WRONG),
          sees: ["namesTheSubject", "name", "enclosing.name", "statements"],
          answer: createVerdictOfEachStatement(["fits", MISLEADS]),
        },
        whetherTheNameLeadsToIt: {
          ask: "PF4-whether-the-name-leads-to-it",
          after: ["whatEachStatementDoes"],
          when: ({ whatEachStatementDoes }, { mustBeOpened }) => mustBeOpened && whatEachStatementDoes.verdicts.every(({ verdict }) => verdict === NEW),
          sees: ["name", "enclosing.name", "statements"],
          answer: {
            leads: { type: "yesOrNo" },
          },
        },
      },
      decide: findMisleadingName,
    },
    misplacedInnerPart: {
      guide: "Before you put an inner abstraction under a name, ask under which of the names beside each other a reader would look for it, and put it there.",
      guideSource: "the review's own",
      needs: { name: 1, namesBeside: 2, innerParts: 2 },
      wholeOnly: true,
      leavesOutAPassingMention: true,
      leavesOutANameInCode: true,
      outermostNamesOnly: true,
      joinsTheEntryOf: ["UP"],
      steps: {
        whatTheNameDoesNotDescribe: {
          ask: "PF5-what-the-name-does-not-describe",
          sees: ["sourceName", "name", "innerParts"],
          answer: {
            elsewhere: { type: "list", item: { number: { type: "number", of: "innerParts" }, isFor: { type: "text", words: 5 } } },
          },
        },
        underWhichNamesAReaderLooks: {
          ask: "PF6-under-which-names-a-reader-looks",
          about: "each inner part",
          after: ["whatTheNameDoesNotDescribe"],
          askedInnerParts: ({ whatTheNameDoesNotDescribe }) => listNumbersNotDescribed(whatTheNameDoesNotDescribe),
          sees: ["sourceName", "namesBeside", "innerPart"],
          answer: {
            tells: { type: "text", words: 10 },
            names: { type: "numbers", of: "namesBeside" },
          },
        },
      },
      decide: findInnerPartsThatNobodyLooksForHere,
    },
    ...createCheckOfTheJudge({
      marker: "PF",
      judgeType: "judge-simplicity-variable",
      checkId: "S2",
      guide: "Write what the name of a value predicts, and compare it with what the value holds and how it is used.",
    }),
    ...createCheckOfTheJudge({
      marker: "PF",
      judgeType: "judge-simplicity-method",
      checkId: "S2",
      guide: "Write what the name of a method predicts, and compare it with what its body does.",
    }),
    ...createCheckOfTheJudge({
      marker: "PF",
      judgeType: "judge-simplicity-class",
      checkId: "S2",
      guide: "Write what the name of a class predicts, and compare it with its members.",
    }),
    ...createCheckOfTheJudge({
      marker: "PF",
      judgeType: "judge-simplicity-module",
      checkId: "S2",
      guide: "Write what the whole path of a folder predicts, and compare it with what stands in it.",
    }),
    ...createCheckOfTheJudge({
      marker: "PF",
      judgeType: "judge-correctness-simplicity-test-method",
      checkId: "S2",
      guide: "Write which outcome and which condition the name of a test predicts, and compare them with its body.",
    }),
    ...createCheckOfTheJudge({
      marker: "PF",
      judgeType: "judge-simplicity-comment",
      checkId: "S2",
      guide: "For each comment, ask whether a better name would say the same.",
    }),
    ...createCheckOfTheScript({ name: "exposedDomainTypes", checkId: "S2", guide: "A module keeps its hidden types for itself, so open none of them to another module." }),
    ...createCheckOfTheScript({ name: "appImportsInOut", checkId: "S2", guide: "Let the app call the outside only through the interfaces that it declares." }),
    ...createCheckOfTheScript({ name: "spiImplementedInsideApp", checkId: "S2", guide: "Put the implementation of an spi interface at the edge of the module, outside the app." }),
    ...createCheckOfTheScript({ name: "testFileName", checkId: "S2", guide: "Start the name of a test file with the name of the file that it tests." }),
    ...createCheckOfTheScript({ name: "testNameWithNoShould", checkId: "S2", guide: "Let a test name state the outcome that the test verifies and the condition that produces it." }),
    ...createCheckOfTheScript({ name: "singleLetterName", checkId: "S2", guide: "Name a value for what it holds, because a single letter predicts nothing." }),
    ...createCheckOfTheScript({ name: "methodNameWithARelatingWord", checkId: "S2", guide: "Start a method name with a verb that states its work, and never end it in a preposition." }),
    ...createCheckOfTheScript({ name: "noteOfWorkWithNoTicket", checkId: "S2", guide: "Let a note of work left undone name its ticket." }),
  },
  search: null,
  decideByModel: null,
};

function findMisleadingName({ whatTheNamePredicts, whetherTheNameMisleads, whetherTheNameLeadsToIt }, { name, statements }) {
  const misleadingNumbers = whetherTheNameMisleads === undefined ? [] : listNumbersOfTheVerdict(whetherTheNameMisleads, MISLEADS);
  if (misleadingNumbers.length > 0) {
    const misleadingTexts = statements.filter(({ number }) => misleadingNumbers.includes(number)).map(({ text }) => text);
    const expectation = formatAsSentence(whatTheNamePredicts.prediction);
    return {
      why: `A reader of ${name} expects: ${expectation} The source states: ${formatAsSentence(misleadingTexts.join("; "))}`,
      cites: { statements: misleadingNumbers },
      shown: { sentence: `The name promises: ${expectation}` },
    };
  }

  if (whetherTheNameLeadsToIt === undefined || whetherTheNameLeadsToIt.leads) return undefined;
  const question = `Does the name ${name} tell a reader what stands behind it?`;
  return { consider: question, cites: { name: [1] }, shown: { sentence: question, cites: { statements: statements.map(({ number }) => number) }, byLineNumberAlone: true } };
}

const listNumbersOfTheVerdict = ({ verdicts }, wanted) => verdicts.filter(({ verdict }) => verdict === wanted).map(({ number }) => number);

function formatAsSentence(text) {
  const [, words, endMarks] = text.trim().match(/^(.*?)([.!?]*)$/s);
  return `${words}${endMarks.charAt(0) || "."}`;
}

function findInnerPartsThatNobodyLooksForHere({ underWhichNamesAReaderLooks = {} }, { abstractionId, name, namesBeside, innerParts }) {
  const numberOfTheName = namesBeside.find(beside => beside.abstractionId === abstractionId).number;
  const misplaced = innerParts
    .filter(({ number }) => underWhichNamesAReaderLooks[number] !== undefined)
    .map(innerPart => ({ innerPart, numbersOfTheNames: underWhichNamesAReaderLooks[innerPart.number].names }))
    .filter(({ numbersOfTheNames }) => !numbersOfTheNames.includes(numberOfTheName));
  const withNoName = misplaced.filter(({ numbersOfTheNames }) => numbersOfTheNames.length === 0).map(({ innerPart }) => innerPart);
  const withOtherNames = misplaced.filter(({ numbersOfTheNames }) => numbersOfTheNames.length > 0);

  const results = [
    ...(withNoName.length === 0 ? [] : [createFindingOnPartsThatNoNameLeadsTo(withNoName, name)]),
    ...withOtherNames.map(({ innerPart, numbersOfTheNames }) => createQuestionOnTheOtherNames(innerPart, name, namesBeside.filter(({ number }) => numbersOfTheNames.includes(number)))),
  ];
  return results.length === 0 ? undefined : results;
}

function createFindingOnPartsThatNoNameLeadsTo(innerParts, name) {
  const lines = innerParts.map(innerPart => ({
    name: nameTheInnerPart(innerPart), text: `stands under ${name}. None of the names beside it leads a reader to it`, cites: { innerParts: [innerPart.number] },
  }));
  return {
    why: lines.map(line => `${line.name} ${line.text}.`).join(" "),
    cites: { innerParts: innerParts.map(({ number }) => number) },
    lines,
  };
}

const createQuestionOnTheOtherNames = (innerPart, name, otherNames) => ({
  consider: `${nameTheInnerPart(innerPart)} stands under ${name}. Does a reader look for it under ${otherNames.map(otherName => otherName.name).join(" or ")}?`,
  cites: { innerParts: [innerPart.number] },
});

const listNumbersNotDescribed = ({ elsewhere }) => elsewhere.map(({ number }) => number);

const nameTheInnerPart = ({ name, line }) => name ?? quoteTheFirstWords(line);

function quoteTheFirstWords(text) {
  const words = text.split(" ");
  return words.length <= WORDS_OF_A_QUOTED_TEXT ? `"${text}"` : `"${words.slice(0, WORDS_OF_A_QUOTED_TEXT).join(" ")} …"`;
}
