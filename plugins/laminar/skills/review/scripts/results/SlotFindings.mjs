import { Finding } from "./Finding.mjs";
import { SlotName } from "../checks/Slots.mjs";
import { ResultsStop } from "./ResultsStop.mjs";

const THE_WHOLE_RUN = Object.freeze({ targetText: "the run" });

const PRESENT_NAME_BY_FORMER_NAME_MAP = new Map([
  ["abstractionId", "reportedAt.recordId"],
  ["why", "claim"],
  ["consider", "claim"],
  ["cites", "citations"],
  ["shown", "shownEvidence"],
  ["keptIn", "keeper"],
  ["joinedAbstractionIds", "joinedRecordIds"],
]);

// A copy that stops a slot at the read of a former name, which would else give it nothing.
function createFindingForTheSlot(finding, slotName) {
  const findingForTheSlot = new Finding(finding);
  for (const [formerName, presentName] of PRESENT_NAME_BY_FORMER_NAME_MAP) {
    Object.defineProperty(findingForTheSlot, formerName, {
      get: () => {
        throw new ResultsStop(`the slot ${slotName} reads "${formerName}" of a finding, which holds it as "${presentName}"`);
      },
    });
  }
  return findingForTheSlot;
}

export const createFindingsForTheSlot = (findings, slotName) => findings.map(finding => createFindingForTheSlot(finding, slotName));

export function createOwnSection({ findings, considerations }, { ownSection }, abstractionsFile, slotCalls) {
  const input = {
    findings: createFindingsForTheSlot(findings, SlotName.OWN_SECTION),
    considerations: createFindingsForTheSlot(considerations, SlotName.OWN_SECTION),
    abstractionsFile,
  };
  return slotCalls.askTheSlot(SlotName.OWN_SECTION, ownSection, THE_WHOLE_RUN, input).output;
}
