import { TRACKS } from "../../../checks/CheckCatalog.mjs";
import { JUDGE_TYPE_BY_TRACK_MAP } from "../../../checks/JudgeType.mjs";
import { isAConsideration } from "../marks/Considerations.mjs";

const JUDGE_TYPES_LEFT_UNREFUTED = Object.freeze([JUDGE_TYPE_BY_TRACK_MAP[TRACKS.TEST_PLAN], JUDGE_TYPE_BY_TRACK_MAP[TRACKS.IO_PATHS]]);

// A group that the script settled holds no numbered finding, so a finding of the script never stands before the refuter.
const canStandBeforeTheRefuter = finding => Number.isInteger(finding.number) && !JUDGE_TYPES_LEFT_UNREFUTED.includes(finding.judgeType);

export const isReadByTheRefuter = finding => canStandBeforeTheRefuter(finding) && !isAConsideration(finding);

// An answer can make the question a finding, so only a question whose finding the refuter reads is asked.
export const isAskedOfTheAnswerFinder = finding => canStandBeforeTheRefuter(finding) && isAConsideration(finding);
