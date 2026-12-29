import { SlotName } from "../checks/Slots.mjs";
import { RefutationAttempt } from "./RefutationAttempt.mjs";
import { ResultsStop } from "./ResultsStop.mjs";
import { FilesBesideTheMessage } from "../ask/GivenFiles.mjs";
import { QuestionCall } from "../ask/QuestionCall.mjs";
import { StepState } from "../ask/StageCalls.mjs";

const NO_SHOWN_FIELDS = Object.freeze({});

// writeFile or writeMessage gives it in place of a text, where the slot can ask nothing about its input and the report says why.
const isLeftOut = written => typeof written?.leftOutBecause === "string";

function createCallOfTheSlot(slotName, { agentType, agentText, model, effort, answer: answerForm, answerSchema }, { targetText, target, resultIds, listProblemsOfTheAnswer }, message) {
  const agent = { agentType, agentText, model, effort, answerForm, answerSchema };
  return QuestionCall.createForAgent(agent, { label: `${slotName} ${targetText}`, message, shownFields: NO_SHOWN_FIELDS, target, resultIds, listProblemsOfTheAnswer, slotName });
}

const OTHER_WORDS = " (other words)";

const createAttemptInOtherWords = attempt =>
  new RefutationAttempt({ ...attempt, line: `${attempt.line}${OTHER_WORDS}`, rule: `${attempt.rule ?? ""}${OTHER_WORDS}`, reason: `${attempt.reason}${OTHER_WORDS}` });

export class SlotCalls {
  constructor(findAnswerByHash, givenFiles) {
    this.findAnswerByHash = findAnswerByHash;
    this.givenFiles = givenFiles;
    this.entries = [];
  }

  askTheSlot(slotName, slot, asked, input, stage = slotName) {
    const message = slot === null ? undefined : this.writeTheMessage(slotName, slot, input);
    if (message === undefined) return { state: StepState.NOT_ASKED };
    if (isLeftOut(message)) return { state: StepState.NOT_ASKED, leftOutBecause: message.leftOutBecause };

    const { listProblemsOfTheOutput } = asked;
    const listProblemsOfTheAnswer = listProblemsOfTheOutput && (answer => listProblemsOfTheOutput(slot.takeAnswer(input, answer)));
    const call = createCallOfTheSlot(slotName, slot, { ...asked, listProblemsOfTheAnswer }, message);
    const answer = this.findAnswerByHash(call.callHash);
    this.entries.push({ slotName, stage, call, answer });
    if (answer === undefined) return { state: StepState.UNANSWERED };
    return { state: StepState.ANSWERED, output: slot.takeAnswer(input, answer) };
  }

  // The message names a given file by the hash of its text, so a changed file gives another call.
  writeTheMessage(slotName, slot, givenInput) {
    const filesBeside = new FilesBesideTheMessage(this.givenFiles);
    const input = { ...givenInput, writeFileBeside: text => filesBeside.writeFileBeside(text) };
    const text = slot.writeFile?.(input);
    if (text === undefined) return this.stopOnAFileThatNothingNames(slotName, filesBeside, [], slot.writeMessage(input));
    if (isLeftOut(text)) return text;
    if (typeof text !== "string") throw new ResultsStop(`the slot ${slotName} returns no text of a file from writeFile; it returns the text, or nothing where it writes none`);

    const filePath = this.givenFiles.writeTheText(text);
    const message = slot.writeMessage({ ...input, filePath });
    if (message !== undefined && !message.includes(filePath)) {
      throw new ResultsStop(`the slot ${slotName} writes a file, and its message does not name it, so a changed file would give no new call; writeMessage puts the given filePath into the message`);
    }
    return this.stopOnAFileThatNothingNames(slotName, filesBeside, [text], message);
  }

  stopOnAFileThatNothingNames(slotName, filesBeside, texts, message) {
    if (message === undefined || isLeftOut(message)) return message;

    const unnamedFile = filesBeside.findFileThatNothingNames([...texts, message]);
    if (unnamedFile !== undefined) throw new ResultsStop(`the slot ${slotName} leaves out the file ${unnamedFile}, which it wrote beside the message; the message or a file of the slot names it`);
    return message;
  }

  // A stored answer is read again by its message, so a message that leaves out the attempts would give back a ruling on attempts that have changed.
  stopOnAMessageWithoutTheAttempts(slotName, slot, givenInput) {
    const filesBeside = new FilesBesideTheMessage(this.givenFiles);
    const input = { ...givenInput, writeFileBeside: text => filesBeside.writeFileBeside(text) };
    const text = slot.writeFile?.(input);
    if (isLeftOut(text)) return;
    const filePath = text === undefined ? undefined : this.givenFiles.writeTheText(text);
    const writeWith = given => slot.writeMessage(filePath === undefined ? given : { ...given, filePath });
    const message = writeWith(input);
    if (message === undefined || isLeftOut(message)) return;

    const inputInOtherWords = { ...input, attempts: input.attempts.map(createAttemptInOtherWords) };
    if (slot.writeFile?.(inputInOtherWords) !== text || writeWith(inputInOtherWords) !== message) return;
    throw new ResultsStop(`the slot ${slotName} writes the same message for other attempts, so a changed attempt would give no new call; writeMessage or writeFile puts the line, the rule and the reason of each attempt into it`);
  }

  recordTheCall(slotName, call) {
    this.entries.push({ slotName, stage: slotName, call, answer: this.findAnswerByHash(call.callHash) });
  }

  // 2 results with 1 message are asked 1 time, by the call of the first one.
  listCallsOfTheStage(stage) {
    const callByHashMap = new Map();
    for (const { call } of this.entries.filter(entry => entry.stage === stage)) {
      if (!callByHashMap.has(call.callHash)) callByHashMap.set(call.callHash, call);
    }
    return [...callByHashMap.values()];
  }

  // The report reads an answer of the finder only for the results that its call asked about.
  listRecords() {
    return this.entries.map(({ slotName, call, answer }) => ({ slot: slotName, callHash: call.callHash, label: call.label, answer, ...(slotName === SlotName.ANSWER_QUESTIONS ? { resultIds: call.resultIds } : {}) }));
  }
}
