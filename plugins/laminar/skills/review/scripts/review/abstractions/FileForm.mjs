import { Scale, TestRole } from "../../abstractions/Abstraction.mjs";
import { CHANGE_MODES, Scale as CodeScale, TEST_KINDS } from "../../code/index.mjs";

export const MEASURES_THAT_LEFT_THE_FILE = Object.freeze(["explicitBranchCount", "shortCircuitCount", "catchClauseCount"]);

export const FACTS_OF_A_REVIEWED_ABSTRACTION = Object.freeze(["hiddenDependency", "interactionAssertion", "hasNoTestRunner", "nestedUsedBare"]);

export const TEST_KIND_BY_TEST_ROLE_MAP = new Map([
  [TestRole.TEST, TEST_KINDS.TEST],
  [TestRole.HELPER, TEST_KINDS.HELPER],
  [TestRole.HOOK, TEST_KINDS.HOOK],
]);

// A document states no role in an application and no script of the code knows one for it, so the 2 kinds of run give 2 words for a rank that the file leaves out.
export const RANK_OF_A_DOCUMENT_ITEM = "INTERNAL";

export const readRankOfAnUnrankedAbstraction = mode => (mode === CHANGE_MODES.DOCUMENT ? RANK_OF_A_DOCUMENT_ITEM : "UNKNOWN");

// The word of a scale in the scripts that read the code by the scale of the file; a deployable service is a system in the file and an application in those scripts.
export const WORD_OF_THE_SCALE_BY_LISTED_SCALE_MAP = new Map([
  [Scale.VARIABLE, CodeScale.VARIABLE.name],
  [Scale.METHOD, CodeScale.METHOD.name],
  [Scale.CLASS, CodeScale.CLASS.name],
  [Scale.MODULE, CodeScale.MODULE.name],
  [Scale.SYSTEM, CodeScale.APPLICATION.name],
]);

export const LISTED_UNDER_KEY = "listedUnderAbstractionId";

const MEASURES_OF_AN_EXTRACTED_ABSTRACTION = Object.freeze(["stepCount", "phaseMarks", "nestingDepth", ...MEASURES_THAT_LEFT_THE_FILE]);

export const findUnknownMeasure = measures => Object.keys(measures).find(measure => !MEASURES_OF_AN_EXTRACTED_ABSTRACTION.includes(measure));

export const SCALES_OF_A_FOLDER = new Set([Scale.MODULE, Scale.SYSTEM]);
