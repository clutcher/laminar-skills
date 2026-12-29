import { IO_PATHS_JUDGE } from "../../../checks/JudgeType.mjs";
import { readPlaceOfTheRelation } from "../../judges/choice/CallsOfTheRelations.mjs";

const readPathOfTheEndMethod = ({ judgeCall, abstractionsFile }) => abstractionsFile.findAbstractionOrDecision(judgeCall.target.aboutId).places[0].source;

// The file whose lines the judge file shows where it names no other file. The first abstraction of a relation can stand in another file.
export function readPathOfTheJudgeCall(code) {
  if (code.judgeType === IO_PATHS_JUDGE) return readPathOfTheEndMethod(code);
  return readPlaceOfTheRelation(code.judgeCall, code)?.path ?? code.path;
}
