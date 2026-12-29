import crypto from "node:crypto";

// The call of a slot covers the slot, so 2 slots with 1 agent and 1 message do not read the answer of each other.
export function createCallHash({ message, answerForm, model, effort, agentText, slotName }) {
  const parts = [message, answerForm, model, effort, agentText, ...(slotName === undefined ? [] : [slotName])];
  return crypto.createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}
