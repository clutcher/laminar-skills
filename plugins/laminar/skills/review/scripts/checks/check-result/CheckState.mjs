import { FindingState } from "./FindingState.mjs";

export const CheckState = Object.freeze({
  FAIL: FindingState.FAIL,
  TO_CONSIDER: FindingState.TO_CONSIDER,
  PASS: "pass",
  NOT_JUDGED: "not judged",
  NOT_ASKED: "not asked",
});
