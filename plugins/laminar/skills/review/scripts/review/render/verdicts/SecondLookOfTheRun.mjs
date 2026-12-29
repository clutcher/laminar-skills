import { SlotName } from "../../../checks/Slots.mjs";
import { readVerdictByResultIdMap, VerdictRuling } from "../../../results/Verdict.mjs";

export const NOT_VERIFIED_STAGES = Object.freeze({ REFUTER: "refuter", VERIFIER: "verifier" });

const STAGE_BY_SLOT_MAP = new Map([[SlotName.REFUTE, NOT_VERIFIED_STAGES.REFUTER], [SlotName.VERIFY, NOT_VERIFIED_STAGES.VERIFIER]]);

const indexByResultId = list => new Map(list.map(each => [each.resultId, each]));

const createCombine = verdict => ({ verdict, memberIds: new Set(verdict.memberIds) });

const isGivenByTheVerifier = ({ givenBy }) => givenBy === undefined;

// What the refuter and the verifier said on the findings and the covered paths, as results.json holds it. The report reads the answers of the answer finder itself.
export class SecondLookOfTheRun {
  constructor({ refutationAttempts = [], verdicts = [], missingLooks = [], droppedVerdicts = [] }) {
    const looksOfTheReport = missingLooks.filter(({ slot }) => STAGE_BY_SLOT_MAP.has(slot));
    this.attemptByResultIdMap = indexByResultId(refutationAttempts);
    this.verdictByResultIdMap = readVerdictByResultIdMap(verdicts.filter(isGivenByTheVerifier));
    this.stageByResultIdMap = new Map(looksOfTheReport.map(({ resultId, slot }) => [resultId, STAGE_BY_SLOT_MAP.get(slot)]));
    this.droppedVerdicts = droppedVerdicts;
    this.combines = verdicts.filter(({ ruling }) => ruling === VerdictRuling.COMBINE).map(createCombine);
  }

  findVerdictOn({ id }) {
    return this.verdictByResultIdMap.get(id);
  }

  findAttemptOn({ id }) {
    return this.attemptByResultIdMap.get(id);
  }

  findStageNotTaken({ id }) {
    return this.stageByResultIdMap.get(id);
  }

  findCombineOf({ id }) {
    return this.combines.find(({ memberIds }) => memberIds.has(id));
  }
}
