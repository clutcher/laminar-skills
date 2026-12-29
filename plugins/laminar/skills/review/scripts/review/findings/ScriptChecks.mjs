import { Scale } from "../../code/index.mjs";
import { CHECKS_BY_ID_MAP, TRACKS } from "../../checks/CheckCatalog.mjs";
import { JUDGE_TYPE_BY_SCALE_MAP, JUDGE_TYPE_BY_TRACK_MAP } from "../../checks/JudgeType.mjs";

const MODULE_JUDGE = JUDGE_TYPE_BY_SCALE_MAP[Scale.MODULE.name];

// The checks that a script answers with no judge, by the name of each.
// - standsInFor: the judge that a finding of the script stands in for. A judge finding at the same place is folded into it;
// - settlesFiles: it settles whole files of a folder, and not single lines;
// - judgeFilesTheFormItself: the body of the judge names this form too.
const SCRIPT_CHECK_BY_NAME_MAP = new Map(Object.entries({
  exposedDomainTypes: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: MODULE_JUDGE, settlesFiles: true },
  appImportsInOut: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: MODULE_JUDGE, settlesFiles: true },
  spiImplementedInsideApp: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: MODULE_JUDGE, settlesFiles: true },
  testFileName: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: MODULE_JUDGE, settlesFiles: true, isAboutAFile: true },
  testNameWithNoShould: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: JUDGE_TYPE_BY_TRACK_MAP[TRACKS.TEST_METHOD] },
  singleLetterName: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: JUDGE_TYPE_BY_SCALE_MAP[Scale.VARIABLE.name] },
  methodNameWithARelatingWord: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: JUDGE_TYPE_BY_SCALE_MAP[Scale.METHOD.name], judgeFilesTheFormItself: true },
  phaseCommentInProductionCode: { checkId: CHECKS_BY_ID_MAP.S5.id, standsInFor: JUDGE_TYPE_BY_TRACK_MAP[TRACKS.COMMENT] },
  noteOfWorkWithNoTicket: { checkId: CHECKS_BY_ID_MAP.S2.id, standsInFor: JUDGE_TYPE_BY_TRACK_MAP[TRACKS.COMMENT] },
  applicationRoot: { checkId: CHECKS_BY_ID_MAP.CD4.id, standsInFor: JUDGE_TYPE_BY_TRACK_MAP[TRACKS.TEST_PLAN] },
}));

export function getScriptCheck(name) {
  const scriptCheck = SCRIPT_CHECK_BY_NAME_MAP.get(name);
  if (scriptCheck === undefined) throw new Error(`the code review has no script check ${name}; its script checks are ${[...SCRIPT_CHECK_BY_NAME_MAP.keys()].join(", ")}`);
  return scriptCheck;
}

export const isAboutAFile = name => getScriptCheck(name).isAboutAFile === true;

const NAMES_IN_THEIR_ORDER = Object.freeze([...SCRIPT_CHECK_BY_NAME_MAP.keys()]);

const compareEach = (left, right) => left.reduce((result, value, index) => result || value - right[index], 0);

// The facts of the folders come first, folder by folder, and then each other form in the order above.
function createRank({ scriptCheck, recordId }, positionByIdMap) {
  const positionOfTheForm = NAMES_IN_THEIR_ORDER.indexOf(scriptCheck);
  const positionInTheRun = positionByIdMap.get(recordId) ?? positionByIdMap.size;
  return getScriptCheck(scriptCheck).settlesFiles ? [0, positionInTheRun, positionOfTheForm] : [1, positionOfTheForm, positionInTheRun];
}

export function sortInTheOrderOfTheScripts(foundByTheScript, judgedOrder = []) {
  const positionByIdMap = new Map(judgedOrder.map(({ id }, index) => [id, index]));
  return foundByTheScript.toSorted((left, right) => compareEach(createRank(left, positionByIdMap), createRank(right, positionByIdMap)));
}
