export const KINDS = Object.freeze({ CREATED: "created", MOVED: "moved", MODIFIED: "modified", REMOVED: "removed", UNCHANGED: "unchanged" });

export const DOES = Object.freeze({ COMPUTES: "computes", COORDINATES: "coordinates", TRANSLATES: "translates" });

export const AUTONOMOUS_ANSWERS = Object.freeze({ DEFAULT: "default", STOP: "stop", OPEN: "open" });

const FORECAST_LEVELS = Object.freeze(["low", "medium", "high"]);

const FORECAST_CHANGES = Object.freeze(["new variant", "new rule", "new caller", "replaced technology", "removal"]);

const FORECAST_EVIDENCE = Object.freeze(["domain", "roadmap", "churn", "none"]);

const DEPTH_TAKERS = Object.freeze(["user", "forecast", "designer"]);

export const ANSWER_GIVERS = Object.freeze({ USER: "user", DEFAULT: "default", DELEGATE: "delegate" });

export const OVERRIDE_KINDS = Object.freeze({ OVERRIDE: "override", CONTRADICTION: "contradiction", PROPOSED: "proposed" });

export const FINDING_REASONS = Object.freeze(["outside the change", "shown by the code", "question to the author", "project convention", "exempt by the book", "fix apart"]);

export const STOP_REASONS = Object.freeze(["input-nothing-provides", "signature-the-stack-cannot-carry", "test-that-cannot-reach-its-branch", "behavior-the-design-did-not-decide", "migration-order-cannot-build", "fix-changes-the-model", "model-breaks-code-style", "stopped-without-a-reason", "build-failed", "tests-failed", "self-check-not-run"]);

const SHOWN_VALUE_LENGTH = 40;

const TEXT = Object.freeze({ form: "text" });

const TEXT_WITH_NO_SPACE = Object.freeze({ form: "text", noSpace: true });

const TRUE_OR_FALSE = Object.freeze({ form: "flag" });

const NUMBER = Object.freeze({ form: "number" });

const TEXT_OR_NUMBER = Object.freeze({ form: "text or number" });

const TEXTS = Object.freeze({ form: "list", item: TEXT });

const createTextOf = values => ({ form: "text", values });

const createListOf = item => ({ form: "list", item });

const createObjectOf = keys => ({ form: "object", keys });

const METHOD_FORM = createObjectOf({
  visibility: TEXT, name: TEXT, returns: TEXT, body: TEXT, oldName: TEXT, unchanged: TRUE_OR_FALSE, static: TRUE_OR_FALSE, uses: TEXTS, calls: TEXTS,
  takesCodeFrom: createListOf(createObjectOf({ displayName: TEXT, check: TEXT })),
  parameters: createListOf(createObjectOf({ name: TEXT, type: TEXT })),
});

const CLASS_FORM = createObjectOf({
  file: TEXT, kindWord: TEXT, name: TEXT, zone: TEXT, does: createTextOf(Object.values(DOES)), exposed: TRUE_OR_FALSE, oldName: TEXT, group: NUMBER,
  extends: TEXTS, implements: TEXTS, removed: TEXTS, replacedBy: createListOf(createObjectOf({ removed: TEXT, by: TEXT })), addedForFindings: createListOf(NUMBER),
  represents: TEXT, for: TEXTS, madeWhen: TEXT, partOf: TEXT, typeParameters: TEXTS,
  fields: createListOf(createObjectOf({ visibility: TEXT, name: TEXT, type: TEXT, value: TEXT, oldName: TEXT })),
  methods: createListOf(METHOD_FORM),
});

const FOLDER_FORM = createObjectOf({
  path: TEXT, kind: createTextOf(Object.values(KINDS)),
  innerAbstractions: createListOf(createObjectOf({ name: TEXT, kind: createTextOf(Object.values(KINDS)), oldPath: TEXT, removedClasses: TEXTS, group: NUMBER })),
});

// The key of a folder that 0.80.2 and earlier wrote, by the key that holds its fact now; a model that still holds it is refused, because no script reads it.
const NEW_KEY_OF_RETIRED_FOLDER_KEY_MAP = new Map([["children", "innerAbstractions"]]);

const FORECAST_FORM = createObjectOf({
  sixMonths: createTextOf(FORECAST_LEVELS), oneYear: createTextOf(FORECAST_LEVELS), threeYears: createTextOf(FORECAST_LEVELS),
  change: createTextOf(FORECAST_CHANGES), evidence: createTextOf(FORECAST_EVIDENCE), reason: TEXT,
});

const DECISIONS_FORM = createObjectOf({
  conventions: createObjectOf({
    folder: TEXT, found: TRUE_OR_FALSE, files: TEXTS, zoneOrder: TEXT, testNameForms: TEXTS,
    overrides: createListOf(createObjectOf({ kind: createTextOf(Object.values(OVERRIDE_KINDS)), project: TEXT, codeStyle: TEXT, says: TEXT, rule: TEXT, question: TEXT })),
  }),
  owners: createListOf(createObjectOf({
    decision: TEXT, owner: TEXT, placement: TEXT, callers: TEXTS, forecast: FORECAST_FORM,
    depth: createObjectOf({ shape: TEXT, takenBy: createTextOf(DEPTH_TAKERS), reason: TEXT }),
  })),
  entries: createListOf(createObjectOf({
    entry: TEXT, changed: TRUE_OR_FALSE, reads: TEXTS, handler: TEXT,
    validates: createListOf(createObjectOf({ data: TEXT, check: TEXT, at: TEXT })),
    invariants: createListOf(createObjectOf({ type: TEXT, carries: TEXT })),
    responses: createListOf(createObjectOf({ outcome: TEXT, status: TEXT_OR_NUMBER, type: TEXT, handledAt: TEXT })),
  })),
  exits: createListOf(createObjectOf({
    exit: TEXT, from: TEXT, does: TEXT,
    failure: createObjectOf({ absent: TEXT, failed: TEXT, handledAt: TEXT, question: TEXT, secondCall: TEXT }),
  })),
  tests: createObjectOf({
    integration: createListOf(createObjectOf({ entry: TEXT, file: TEXT, substitutes: TEXTS, tests: TEXTS })),
    "unit": createListOf(createObjectOf({ "class": TEXT, file: TEXT, tests: TEXTS })),
    removed: createListOf(createObjectOf({ "class": TEXT, file: TEXT, test: TEXT, why: TEXT })),
  }),
  questions: createListOf(createObjectOf({
    id: TEXT_WITH_NO_SPACE, fact: TEXT, recommendation: TEXT, autonomous: createTextOf(Object.values(AUTONOMOUS_ANSWERS)),
    options: createListOf(createObjectOf({ name: TEXT, shape: TEXT, code: TEXT })),
    answer: createObjectOf({ option: TEXT, by: createTextOf(Object.values(ANSWER_GIVERS)), says: TEXT }),
  })),
  stops: createListOf(createObjectOf({ reason: createTextOf(STOP_REASONS), at: TEXT, says: TEXT, plan: NUMBER, group: NUMBER, round: NUMBER, committed: TRUE_OR_FALSE, keptBy: TEXT })),
  findings: createListOf(createObjectOf({ run: NUMBER, number: NUMBER, check: TEXT, closedBy: TEXT, reason: TEXT, says: TEXT, decidedBy: TEXT, openAfterCeiling: TEXT, doesNotClose: TEXT, shownBy: createListOf(createObjectOf({ file: TEXT, member: TEXT, question: TEXT_WITH_NO_SPACE })) })),
  existingDefects: createListOf(createObjectOf({ class: TEXT, member: TEXT, defect: TEXT, fix: TEXT, notFixed: TEXT, group: NUMBER })),
  scriptCases: createListOf(createObjectOf({ code: TEXT, name: TEXT, text: TEXT, reason: TEXT, businessRules: TEXTS, unrelatedInputs: createListOf(createObjectOf({ parameter: TEXT, belongsTo: TEXT })) })),
  renamedKeys: createListOf(createObjectOf({ oldKey: TEXT_WITH_NO_SPACE, newKey: TEXT_WITH_NO_SPACE, reason: TEXT })),
  referencesRead: TEXTS,
});

const DESIGN_MODEL_FORM = createObjectOf({ version: NUMBER, folders: createListOf(FOLDER_FORM), classes: createListOf(CLASS_FORM), decisions: DECISIONS_FORM });

const isAnObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

const showValue = value => {
  const shown = JSON.stringify(value);
  return shown.length > SHOWN_VALUE_LENGTH ? `${shown.slice(0, SHOWN_VALUE_LENGTH)}...` : shown;
};

const joinKeyPath = (path, key) => (path ? `${path}.${key}` : key);

const describeTextProblem = (value, form) => {
  if (typeof value !== "string") return "a text";
  if (form.noSpace && /\s/.test(value)) return "a text with no space";
  if (form.values && !form.values.includes(value)) return `1 of ${form.values.join(", ")}`;
  return null;
};

const describeExpectedForm = (value, form) => {
  if (form.form === "text") return describeTextProblem(value, form);
  if (form.form === "flag") return typeof value === "boolean" ? null : "true or false";
  if (form.form === "number") return Number.isFinite(value) ? null : "a number";
  if (form.form === "text or number") return typeof value === "string" || Number.isFinite(value) ? null : "a text or a number";
  if (form.form === "list") return Array.isArray(value) ? null : "a list";
  return isAnObject(value) ? null : "an object";
};

const collectFormProblems = (value, form, path, problems) => {
  if (value === undefined) return;

  const expected = value === null ? "no null" : describeExpectedForm(value, form);
  if (expected) {
    problems.push(`${path || "the top level"}: ${showValue(value)}, where ${expected} is expected`);
    return;
  }
  if (form.form === "list") value.forEach((item, at) => collectFormProblems(item, form.item, `${path}[${at}]`, problems));
  if (form.form === "object") {
    for (const [key, keyForm] of Object.entries(form.keys)) collectFormProblems(value[key], keyForm, joinKeyPath(path, key), problems);
  }
};

const findRetiredFolderKeyProblems = given => {
  const folders = isAnObject(given) && Array.isArray(given.folders) ? given.folders : [];
  const problems = [];
  folders.forEach((folder, at) => {
    if (!isAnObject(folder)) return;

    for (const [retiredKey, newKey] of NEW_KEY_OF_RETIRED_FOLDER_KEY_MAP) {
      if (Object.hasOwn(folder, retiredKey)) problems.push(`folders[${at}].${retiredKey}: the key ${retiredKey} is retired, as a design model of 0.80.2 or earlier writes it; write it as ${newKey}`);
    }
  });
  return problems;
};

export const findDesignModelFormProblems = given => {
  if (given === undefined) return ["the top level: no value, where an object is expected"];

  const problems = findRetiredFolderKeyProblems(given);
  collectFormProblems(given, DESIGN_MODEL_FORM, "", problems);
  return problems;
};

const collectUnknownKeys = (value, form, path, unknownKeys) => {
  if (form.form === "list" && Array.isArray(value)) value.forEach((item, at) => collectUnknownKeys(item, form.item, `${path}[${at}]`, unknownKeys));
  if (form.form !== "object" || !isAnObject(value)) return;

  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(form.keys, key)) unknownKeys.push({ objectPath: path, key });
  }
  for (const [key, keyForm] of Object.entries(form.keys)) collectUnknownKeys(value[key], keyForm, joinKeyPath(path, key), unknownKeys);
};

// Each key that the form of its object does not know, with the path of that object, which is empty for the top level; no script reads such a key.
export const findUnknownDesignModelKeys = given => {
  const unknownKeys = [];
  collectUnknownKeys(given, DESIGN_MODEL_FORM, "", unknownKeys);
  return unknownKeys;
};
