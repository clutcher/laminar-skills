import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";
import { hasOneOwner, hasSeveralOwners, HowLong, isChangedBesideTheOwner, listDataOfSeveralWriters, listNumbersOfTheOtherWriters, WayOfChange, WhatItDoes } from "./change-in-several-places/DataWithoutOneOwner.mjs";
import { findDecisionWithoutOneOwner, listNumbersWithAVerdict, namesSeveralPossibleDeciders, Tells, Verdict } from "./decision-in-several-places/DecisionWithoutOneOwner.mjs";
import { createStepsWhereItIsKept, findChangeInSeveralPlaces, isKeptInAnotherAbstraction } from "./change-in-several-places/KeptData.mjs";

const CHANGE_OF_EACH_WRITER = Object.freeze({
  changes: {
    type: "list",
    eachOnce: { field: "number", of: "writers" },
    item: { number: { type: "number", of: "writers" }, words: { type: "text", words: 15 }, change: { type: "oneOf", values: Object.values(WayOfChange) } },
  },
});

const HOW_LONG_EACH_WRITER_WRITES = Object.freeze({
  times: {
    type: "list",
    eachOnce: { field: "number", of: "writersUnderTheirHeadings" },
    item: { number: { type: "number", of: "writersUnderTheirHeadings" }, words: { type: "text", words: 15 }, lasts: { type: "oneOf", values: Object.values(HowLong) } },
  },
});

const WHAT_EACH_WRITER_DOES = Object.freeze({
  writes: {
    type: "list",
    eachOnce: { field: "number", of: "writers" },
    item: { number: { type: "number", of: "writers" }, words: { type: "text", words: 15 }, does: { type: "oneOf", values: Object.values(WhatItDoes) } },
  },
});

const STEPS_ON_THE_WRITERS = Object.freeze({
  whoWritesTheSameData: {
    ask: "IM8-who-writes-the-same-data",
    when: (answers, fields) => fields.writers.length > 1 && fields.owners.length === 0 && !isKeptInAnotherAbstraction(fields),
    sees: ["name", "sourceWord", "statements", "writers"],
    answer: {
      shared: {
        type: "list",
        item: { data: { type: "text", words: 6 }, writers: { type: "numbers", of: "writers" } },
      },
    },
  },
  whoChangesItWithoutTheOwner: {
    ask: "IM9-who-changes-it-without-the-owner",
    when: ({ whoWritesTheSameData }) => listDataOfSeveralWriters(whoWritesTheSameData.shared).length > 0,
    sees: ["name", "sourceWord", "statements", "writers", "answers.whoWritesTheSameData.shared"],
    answer: CHANGE_OF_EACH_WRITER,
  },
  howLongEachWriterWrites: {
    ask: "IM10-how-long-each-writer-writes",
    after: ["whoWritesTheSameData"],
    when: ({ whoWritesTheSameData }) => listDataOfSeveralWriters(whoWritesTheSameData?.shared ?? []).length > 0,
    sees: ["name", "statements", "writersUnderTheirHeadings"],
    answer: HOW_LONG_EACH_WRITER_WRITES,
  },
  whoChangesWhatAnotherWrote: {
    ask: "IM12-who-changes-what-another-wrote",
    after: ["whoChangesItWithoutTheOwner", "howLongEachWriterWrites"],
    when: (answers, fields) => hasSeveralOwners(answers, fields),
    sees: ["name", "sourceWord", "statements", "writers", "answers.whoWritesTheSameData.shared"],
    answer: WHAT_EACH_WRITER_DOES,
  },
  whoChangesTheOwnedData: {
    ask: "IM9-who-changes-it-without-the-owner",
    when: (answers, fields) => hasOneOwner(fields) && listNumbersOfTheOtherWriters(fields).length > 0,
    sees: ["name", "sourceWord", "statements", "writers", "owners"],
    answer: CHANGE_OF_EACH_WRITER,
  },
  howLongEachWriterWritesTheOwnedData: {
    ask: "IM10-how-long-each-writer-writes",
    when: (answers, fields) => hasOneOwner(fields) && listNumbersOfTheOtherWriters(fields).length > 0,
    sees: ["name", "statements", "writersUnderTheirHeadings", "owners"],
    answer: HOW_LONG_EACH_WRITER_WRITES,
  },
  whoChangesWhatTheOwnerWrote: {
    ask: "IM12-who-changes-what-another-wrote",
    after: ["whoChangesTheOwnedData", "howLongEachWriterWritesTheOwnedData"],
    when: (answers, fields) => isChangedBesideTheOwner(answers, fields),
    sees: ["name", "sourceWord", "statements", "writers"],
    answer: WHAT_EACH_WRITER_DOES,
  },
});

const WHAT_IT_TELLS = Object.freeze({ tells: { type: "oneOf", values: Object.values(Tells) } });

const DECIDER_LINE = Object.freeze({ isNamed: { type: "yesOrNo" }, who: { type: "text", words: 6 } });

export const IM = {
  failure: "Incomplete Mental Model",
  question: "Does the decision I am changing live in any other place?",
  report: {
    position: 1,
    title: "What is decided or changed in more than 1 place",
    explanation: "A reader who follows or changes 1 of the places below can miss the others.",
  },
  checks: {
    decisionInSeveralPlaces: {
      guide: "Before you state a decision, find every other place of the source that states it, check that all of them give the same answer, and say which 1 abstraction owns the decision.",
      guideSource: "the review's own",
      needs: { decision: 1 },
      wholeOnly: true,
      joinsFindings: true,
      steps: {
        whereElseItIsDecided: {
          ask: "IM1-where-else-it-is-decided",
          when: (answers, { otherDecisions }) => otherDecisions.length > 0,
          sees: ["headingPath", "path", "decision", "otherDecisions"],
          answer: { samePoint: { type: "numbers", of: "otherDecisions" } },
        },
        repeatsOrContradicts: {
          ask: "IM3-does-it-repeat-or-contradict",
          when: ({ whereElseItIsDecided }) => whereElseItIsDecided.samePoint.length > 0,
          sees: ["headingPath", "path", "decision", "otherDecisions", "answers.whereElseItIsDecided.samePoint"],
          answer: {
            settles: { type: "text", words: 12 },
            holdsFor: { type: "text", words: 10 },
            places: { type: "list", eachOnce: { field: "place", of: "answers.whereElseItIsDecided.samePoint" }, item: { place: { type: "number", of: "otherDecisions" }, settles: { type: "text", words: 12 }, holdsFor: { type: "text", words: 10 }, verdict: { type: "oneOf", values: Object.values(Verdict) } } },
          },
        },
        whichTestsContradictIt: {
          ask: "IM2-which-tests-contradict-it",
          when: (answers, { checkingTexts }) => checkingTexts.length > 0,
          sees: ["headingPath", "path", "decision", "checkingTexts"],
          answer: { differing: { type: "numbers", of: "checkingTexts" } },
        },
        whatItGivesForEachTest: {
          ask: "IM4-what-it-gives-for-each-test",
          after: ["whichTestsContradictIt"],
          when: ({ whichTestsContradictIt }) => whichTestsContradictIt?.differing.length > 0,
          sees: ["headingPath", "path", "decision", "checkingTexts"],
          shownCheckingTexts: ({ whichTestsContradictIt }) => whichTestsContradictIt.differing,
          answer: {
            checks: { type: "list", eachOnce: { field: "check", of: "checkingTexts" }, item: { check: { type: "number", of: "checkingTexts" }, byDecision: { type: "text", words: 12 }, isAnotherResult: { type: "yesOrNo" } } },
          },
        },
        whatItTellsForTheChecks: {
          ask: "IM5-what-it-tells",
          after: ["whichTestsContradictIt"],
          when: ({ whichTestsContradictIt }) => whichTestsContradictIt?.differing.length > 0,
          sees: ["headingPath", "path", "decision"],
          answer: WHAT_IT_TELLS,
        },
        whatItTells: {
          ask: "IM5-what-it-tells",
          after: ["repeatsOrContradicts"],
          when: ({ repeatsOrContradicts }) => listNumbersWithAVerdict(repeatsOrContradicts, [Verdict.REPEATS, Verdict.CONTRADICTS]).length > 0,
          sees: ["headingPath", "path", "decision"],
          answer: WHAT_IT_TELLS,
        },
        whetherBothCanHold: {
          ask: "IM6-whether-both-can-hold",
          after: ["repeatsOrContradicts"],
          when: ({ repeatsOrContradicts }) => listNumbersWithAVerdict(repeatsOrContradicts, [Verdict.CONTRADICTS]).length > 0,
          sees: ["headingPath", "path", "decision", "otherDecisions"],
          shownOtherDecisions: ({ repeatsOrContradicts }) => listNumbersWithAVerdict(repeatsOrContradicts, [Verdict.CONTRADICTS]),
          answer: {
            places: { type: "list", eachOnce: { field: "place", of: "otherDecisions" }, item: { place: { type: "number", of: "otherDecisions" }, moment: { type: "text", words: 12 }, canBothHold: { type: "yesOrNo" } } },
          },
        },
        whoDecidesIt: {
          ask: "IM7-who-decides-it",
          after: ["repeatsOrContradicts"],
          when: ({ repeatsOrContradicts }) => listNumbersWithAVerdict(repeatsOrContradicts, [Verdict.REPEATS]).length > 0,
          sees: ["headingPath", "path", "decision", "otherDecisions"],
          shownOtherDecisions: ({ repeatsOrContradicts }) => listNumbersWithAVerdict(repeatsOrContradicts, [Verdict.REPEATS]),
          answer: {
            here: { type: "list", least: 1, item: DECIDER_LINE },
            elsewhere: { type: "list", eachOnce: { field: "place", of: "otherDecisions" }, item: { place: { type: "number", of: "otherDecisions" }, ...DECIDER_LINE } },
          },
        },
        whatItTellsOfThePossibleDeciders: {
          ask: "IM5-what-it-tells",
          when: (answers, fields) => namesSeveralPossibleDeciders(fields),
          sees: ["headingPath", "path", "decision"],
          answer: WHAT_IT_TELLS,
        },
        whoDecidesItHere: {
          ask: "IM7-who-decides-it",
          when: (answers, fields) => namesSeveralPossibleDeciders(fields),
          sees: ["headingPath", "path", "decision"],
          answer: { here: { type: "list", least: 1, item: DECIDER_LINE }, elsewhere: { type: "list", item: DECIDER_LINE } },
        },
      },
      decide: findDecisionWithoutOneOwner,
    },
    changeInSeveralPlaces: {
      guide: "Before you let an abstraction write some data, list every other abstraction that writes the same data, and say which 1 abstraction owns the data and makes each change that the others ask for.",
      guideSource: "the review's own",
      needs: { name: 1, writers: 1 },
      leavesOutAPassingMention: true,
      needsOfAPassingMention: { possibleKeepers: 1 },
      steps: {
        whereItIsKept: {
          ask: "IM11-where-it-is-kept",
          when: (answers, fields) => isKeptInAnotherAbstraction(fields),
          sees: ["name", "textsOnTheData", "possibleKeepers"],
          answer: { words: { type: "text", words: 15 }, keeper: { type: "numberOrZero", of: "possibleKeepers" } },
        },
        ...STEPS_ON_THE_WRITERS,
        ...createStepsWhereItIsKept(STEPS_ON_THE_WRITERS),
      },
      decide: findChangeInSeveralPlaces,
    },
    ...createCheckOfTheJudge({
      marker: "IM",
      judgeType: "judge-simplicity-decision",
      checkId: "S1",
      guide: "For each decision in the code, open the other places that may hold it, and ask whether a change of 1 must change the others.",
    }),
    ...createCheckOfTheJudge({
      marker: "IM",
      judgeType: "judge-design-entry-boundary",
      checkId: "S1",
      guide: "For each value that another application reads from this entry, ask whether that application decides again what this one decided.",
    }),
  },
  search: null,
  decideByModel: null,
};
