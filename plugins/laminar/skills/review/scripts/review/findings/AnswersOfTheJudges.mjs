import { TargetAbstractionIds, createKeyOfTheQuestion } from "../../abstractions/TargetAbstractionIds.mjs";
import { IO_PATHS_JUDGE } from "../../checks/JudgeType.mjs";
import { SlotName } from "../../checks/Slots.mjs";
import { createCheckIdOfTheJudge } from "../judges/AgentsOfTheReview.mjs";
import { findEndMethodOfTheCall, listUnansweredEndCalls } from "../judges/io/EndMethodsOfTheRun.mjs";
import { writeTextOfTheJudge } from "../judges/messages/TextOfTheJudge.mjs";
import { listOpenCheckIds, listScreenFields } from "../judges/ScreenGates.mjs";
import { checkTheAnswerOfAJudge } from "./FindingsOfAJudge.mjs";
import { JudgedCode } from "./JudgedCode.mjs";
import { listCodesInTheOrderOfTheAnswers } from "./OrderOfTheAnswers.mjs";

const NO_MARKER = "";

const NO_END_CALL_IS_IO = Object.freeze({ field: "callsOutsideProcess", reason: "the I/O rules marked no end call of this end method io" });

const NO_RULE_ANSWERED_IT = Object.freeze({ isUnknown: true, reason: "no rule answered an end call of this end method and no end call of it is io, so it is listed as unknown" });

const NO_IO_SCREEN_ANSWERED = Object.freeze({ reason: "the I/O screen gave no answer, so no rule says whether an end call of this end method is io" });

const NO_JUDGE_REACHED_IT = Object.freeze({ reason: "the judge call returned nothing" });

const NAMES_OF_THE_JUDGE_STEPS = Object.freeze(["judge", "judgeWithNoScreen"]);

const createCallKey = (judgeType, target) => JSON.stringify([createCheckIdOfTheJudge(NO_MARKER, judgeType), createKeyOfTheQuestion(target)]);

const createKeyOfTheResult = ({ checkId, target }) => JSON.stringify([checkId.slice(checkId.indexOf("/")), createKeyOfTheQuestion(target)]);

const readFirstAnswer = step => step?.calls.find(({ answer }) => answer !== undefined && answer !== null)?.answer;

// The text of the file that a judge was given, written again, because a judge may name a line by its number there. The path of a file beside it stands on 1 line, so the numbers hold with any path.
export const createReaderOfTheJudgeFile = (judgeCall, given) => () => writeTextOfTheJudge(new TargetAbstractionIds(judgeCall.target.ids), judgeCall, { ...given, writeFileBeside: () => "" });

// What the judges and the screen answered in 1 run, as results.json holds it.
export class AnswersOfTheJudges {
  #given;
  #stepsByCallKeyMap;
  #isAnIoScreenCallUnanswered;

  constructor({ checkResults, slotCalls = [] }, given) {
    this.#given = given;
    this.#isAnIoScreenCallUnanswered = slotCalls.some(({ slot, answer }) => slot === SlotName.PREPARE && (answer === undefined || answer === null));
    this.#stepsByCallKeyMap = Map.groupBy(checkResults.filter(({ steps }) => Object.keys(steps ?? {}).length > 0), createKeyOfTheResult);
  }

  #listStepsOfTheCall({ judgeType, target }) {
    return (this.#stepsByCallKeyMap.get(createCallKey(judgeType, target)) ?? []).map(({ steps }) => steps);
  }

  #findAnswerOfTheJudge(judgeCall) {
    return this.#listStepsOfTheCall(judgeCall).flatMap(steps => NAMES_OF_THE_JUDGE_STEPS.map(name => readFirstAnswer(steps[name]))).find(Boolean);
  }

  // The engine gives each abstraction its own answer out of the answer on a batch.
  #findAnswerOfTheScreen(judgeCall) {
    return this.#listStepsOfTheCall(judgeCall).map(({ screen }) => readFirstAnswer(screen)).find(Boolean);
  }

  #isUnknownWhetherItCallsIo(judgeCall) {
    return listUnansweredEndCalls(findEndMethodOfTheCall(judgeCall, this.#given), this.#given).length > 0;
  }

  #findWhyTheIoJudgeWasNotAsked(judgeCall) {
    if (!this.#isUnknownWhetherItCallsIo(judgeCall)) return NO_END_CALL_IS_IO;
    return this.#isAnIoScreenCallUnanswered ? NO_IO_SCREEN_ANSWERED : NO_RULE_ANSWERED_IT;
  }

  #hasNoIoCall(judgeCall) {
    return judgeCall.judgeType === IO_PATHS_JUDGE && this.#listStepsOfTheCall(judgeCall).some(({ judge }) => judge?.calls.length === 0);
  }

  #listClosedChecksOfTheCall(judgeCall) {
    if (this.#hasNoIoCall(judgeCall)) {
      const why = this.#findWhyTheIoJudgeWasNotAsked(judgeCall);
      return judgeCall.checkIds.map(checkId => ({ judgeCallId: judgeCall.id, checkId, ...why }));
    }

    const screenAnswer = this.#findAnswerOfTheScreen(judgeCall);
    const openCheckIds = listOpenCheckIds(judgeCall, screenAnswer, this.#given);
    const isAnswered = this.#findAnswerOfTheJudge(judgeCall) !== undefined;
    return judgeCall.checkIds.filter(checkId => !openCheckIds.includes(checkId) || !isAnswered).map(checkId => ({
      judgeCallId: judgeCall.id,
      checkId,
      ...(openCheckIds.includes(checkId) ? NO_JUDGE_REACHED_IT : { field: listScreenFields(checkId, judgeCall, this.#given).find(field => screenAnswer[field] === false) }),
    }));
  }

  // The checks with no answer of a judge: the screen closed a check with a field, no I/O rule reaches a check that is unknown, and no agent call came back for the others.
  listClosedChecks() {
    return this.#given.runFacts.judgeCalls.flatMap(judgeCall => this.#listClosedChecksOfTheCall(judgeCall));
  }

  // Each finding and each covered path of each answer with what the line check made of it, also those that no result holds, in the order of the answers.
  listCheckedAnswers() {
    const codes = this.#given.runFacts.judgeCalls.map(judgeCall => new JudgedCode(judgeCall, this.#given));
    return listCodesInTheOrderOfTheAnswers(codes).flatMap(({ judgeCall }) => {
      const answer = this.#findAnswerOfTheJudge(judgeCall);
      if (answer === undefined) return [];
      const openCheckIds = listOpenCheckIds(judgeCall, this.#findAnswerOfTheScreen(judgeCall), this.#given);
      return { judgeCallId: judgeCall.id, ...checkTheAnswerOfAJudge(answer, { judgeCall, given: this.#given, readTheJudgeFile: createReaderOfTheJudgeFile(judgeCall, this.#given), openCheckIds }) };
    });
  }
}
