import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { CheckState } from "./CheckState.mjs";

export const NotCheckedCause = Object.freeze({
  ANSWER_IS_MISSING: "an answer is missing",
  ANSWER_ON_ANOTHER_TARGET_IS_MISSING: "an answer on another target is missing",
  LEFT_OUT_BY_WHAT_WAS_PREPARED: "left out by what was prepared",
  ANSWER_COULD_NOT_BE_USED: "the answer could not be used",
  NARROWED_BY_THE_PROJECT: "narrowed by the project",
  REMOVED: "removed",
  GIVEN_AS_CONTEXT: "given as context",
  MENTIONED_IN_PASSING: "mentioned in passing",
  LISTED_BY_A_TEMPLATE: "listed by a template",
  NAMED_BY_A_STANDARD: "named by a standard",
  NAMED_BY_AN_ID: "named by an id",
  NAMED_IN_CODE: "named in code",
  STATED_ONLY_IN_PART: "stated only in part",
  NOT_AN_OUTERMOST_NAME: "not an outermost name",
  LESS_THAN_THE_CHECK_NEEDS: "less than the check needs",
});

const CAUSES_OF_A_CHECK_THAT_WAS_ASKED = Object.freeze([NotCheckedCause.ANSWER_IS_MISSING, NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING, NotCheckedCause.LEFT_OUT_BY_WHAT_WAS_PREPARED, NotCheckedCause.ANSWER_COULD_NOT_BE_USED]);

const DETAIL_NAMES = Object.freeze(["unansweredStepNames", "unansweredTargets", "narrowedAt", "unusableBecause"]);

const DETAIL_NAME_BY_CAUSE_MAP = new Map([
  [NotCheckedCause.ANSWER_IS_MISSING, "unansweredStepNames"],
  [NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING, "unansweredTargets"],
  [NotCheckedCause.NARROWED_BY_THE_PROJECT, "narrowedAt"],
  [NotCheckedCause.ANSWER_COULD_NOT_BE_USED, "unusableBecause"],
]);

const isGiven = detail => detail !== undefined && !(Array.isArray(detail) && detail.length === 0);

function stopOnADetailThatDoesNotFitTheCause(cause, details) {
  if (!Object.values(NotCheckedCause).includes(cause)) throw new Error(`"${cause}" is no cause of a check that is not judged or not asked`);

  const ownDetailName = DETAIL_NAME_BY_CAUSE_MAP.get(cause);
  const wrongName = DETAIL_NAMES.find(name => isGiven(details[name]) !== (name === ownDetailName));
  if (wrongName === undefined) return;
  throw new Error(`the cause "${cause}" ${wrongName === ownDetailName ? "needs" : "takes no"} "${wrongName}"`);
}

export class NotCheckedReason {
  constructor({ cause, unansweredStepNames, unansweredTargets, narrowedAt, unusableBecause }) {
    stopOnADetailThatDoesNotFitTheCause(cause, { unansweredStepNames, unansweredTargets, narrowedAt, unusableBecause });
    this.cause = cause;
    this.unansweredStepNames = unansweredStepNames;
    this.unansweredTargets = unansweredTargets?.map(({ ids }) => new TargetAbstractionIds(ids));
    this.narrowedAt = narrowedAt;
    this.unusableBecause = unusableBecause;
  }

  determineState() {
    return CAUSES_OF_A_CHECK_THAT_WAS_ASKED.includes(this.cause) ? CheckState.NOT_JUDGED : CheckState.NOT_ASKED;
  }
}
