import crypto from "node:crypto";

const numberByWriterMap = new WeakMap();

let writerCount = 0;

// 2 functions of the same text may read other values, so a writer is told apart by itself and not by its text.
function numberTheWriter(writer) {
  if (writer === undefined) return undefined;
  if (!numberByWriterMap.has(writer)) numberByWriterMap.set(writer, ++writerCount);
  return numberByWriterMap.get(writer);
}

export const createBatchKey = ({ ask, agentType, agentText, model, effort, answer, answerSchema, batch, writeMessage, writeFile }) =>
  JSON.stringify([ask, agentType, agentText, model, effort, answer ?? answerSchema, batch.size, numberTheWriter(writeMessage), numberTheWriter(writeFile)]);

const createHashOfTheSending = callHashes => (callHashes.length === 1 ? callHashes[0] : crypto.createHash("sha256").update(callHashes.join("\n")).digest("hex"));

// A stage file names only the hash of a sending. The calls of a stage stand in the order of its sendings, so the first ones that give this hash are its calls.
export function listCallHashesOfTheSending(sendingHash, callHashesOfTheStage) {
  const count = callHashesOfTheStage.findIndex((_, index) => createHashOfTheSending(callHashesOfTheStage.slice(0, index + 1)) === sendingHash) + 1;
  return callHashesOfTheStage.slice(0, count);
}

const createSendingOfTheCalls = (calls, message) => {
  const [firstCall] = calls;
  const { agentType, model, effort } = firstCall;
  const callHash = createHashOfTheSending(calls.map(call => call.callHash));
  const label = calls.length === 1 ? firstCall.label : `${firstCall.label} and ${calls.length - 1} more`;
  return { calls, callHash, label, agentType, model, effort, message, createSchema: () => firstCall.createSchema() };
};

function createSendingsOfTheGroup(calls) {
  const [{ batch, message }] = calls;
  if (batch === undefined) return [createSendingOfTheCalls(calls, message)];

  const groups = Array.from({ length: Math.ceil(calls.length / batch.size) }, (_, index) => calls.slice(index * batch.size, (index + 1) * batch.size));
  return groups.map(group => createSendingOfTheCalls(group, group.length === 1 ? group[0].message : batch.writeSending(group.map(call => call.batch.part))));
}

// A batch is only how open calls of 1 batch key are sent together: each call keeps its own hash and its own answer.
export function createSendings(openCalls) {
  const callsByBatchMap = Map.groupBy(openCalls, ({ batch, callHash }) => batch?.key ?? callHash);
  return [...callsByBatchMap.values()].flatMap(createSendingsOfTheGroup);
}
