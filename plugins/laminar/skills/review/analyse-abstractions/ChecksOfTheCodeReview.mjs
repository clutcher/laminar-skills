import { createCheckIdOfTheJudge, JUDGES, listMarkersByCheckId } from "../scripts/review/judges/AgentsOfTheReview.mjs";

// The order of the items in a screen batch follows this order, so the prevention checks stand before Leaked Details, D3.
const ORDER_OF_THE_CHECK_IDS = Object.freeze(["CP7", "CP1", "CP3", "CP4", "CP5", "CD2", "CD4", "CD5", "CD6", "CD7", "CP6", "D3", "D4", "D1", "D2", "D5", "P3", "P1", "P2", "P4", "S4", "S1", "S6", "S2", "S5"]);

const listChecksWithTheId = checkId => JUDGES.flatMap(judge => listMarkersByCheckId(judge)
  .filter(listed => listed.checkId === checkId)
  .map(({ marker }) => createCheckIdOfTheJudge(marker, judge.role)));

// A script answers these with no judge, in the order in which the report lists what they find.
const CHECKS_OF_THE_SCRIPTS = Object.freeze([
  "PF/exposedDomainTypes", "PF/appImportsInOut", "PF/spiImplementedInsideApp", "PF/testFileName",
  "PF/testNameWithNoShould", "PF/singleLetterName", "PF/methodNameWithARelatingWord", "UP/phaseCommentInProductionCode", "PF/noteOfWorkWithNoTicket", "IT/applicationRoot",
]);

// The checks which `review` asks by default: 1 for each present judge and each failure that it answers, and those of the scripts.
export const CHECKS_OF_THE_CODE_REVIEW = Object.freeze({
  checkIds: Object.freeze([...ORDER_OF_THE_CHECK_IDS.flatMap(listChecksWithTheId), ...CHECKS_OF_THE_SCRIPTS]),
  asksTheSlotsOfTheRun: true,
});
