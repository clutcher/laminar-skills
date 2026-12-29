import { IO_PATHS_JUDGE, JUDGE_TYPE_BY_DESIGN_CHECK_MAP, JUDGE_TYPE_BY_TRACK_MAP } from "../../checks/JudgeType.mjs";
import { CORE_OPERATION } from "../../enrichments/declarations/CoreOperation.mjs";

const TURN_WITH_NO_SCREEN = 0;
const TURN_AFTER_THE_SCREEN = 1;
const TURN_AFTER_THE_IO_RULES = 2;

const JUDGES_AFTER_THE_SCREEN = Object.freeze([JUDGE_TYPE_BY_TRACK_MAP.PREVENTION, JUDGE_TYPE_BY_TRACK_MAP.PERFORMANCE]);

const isADesignOperationBehindTheScreen = code => code.judgeType === JUDGE_TYPE_BY_DESIGN_CHECK_MAP.D3
  && (code.judgeCall.enrichment === "inOutOperation" || (code.judgeCall.enrichment === "coreOperation" && code.listItems(CORE_OPERATION, "ownOutput").length === 0));

// The judges that wait for a screen answer after the others, and equal findings keep that order in the report.
function readTurnOfTheCall(code) {
  if (code.judgeType === IO_PATHS_JUDGE) return TURN_AFTER_THE_IO_RULES;
  return JUDGES_AFTER_THE_SCREEN.includes(code.judgeType) || isADesignOperationBehindTheScreen(code) ? TURN_AFTER_THE_SCREEN : TURN_WITH_NO_SCREEN;
}

// The answers came in by turn and, inside a turn, by judge, in the order of the first call of each judge.
export function listCodesInTheOrderOfTheAnswers(codes) {
  const codesByTurnMap = Map.groupBy(codes, readTurnOfTheCall);
  const turns = [TURN_WITH_NO_SCREEN, TURN_AFTER_THE_SCREEN, TURN_AFTER_THE_IO_RULES];
  return turns.flatMap(turn => [...Map.groupBy(codesByTurnMap.get(turn) ?? [], ({ judgeType }) => judgeType).values()].flat());
}
