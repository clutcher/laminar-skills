// The runs of the sample, each with what it shows a builder. The case is the folder of the suite run, or of the run that the root names.
export const StoredRoot = Object.freeze({ SUITE: "suite", DOCUMENTS: "documents", SHAPES: "shapes", PLANTED: "planted" });

const { SUITE, DOCUMENTS, SHAPES, PLANTED } = StoredRoot;

export const STORED_RUNS = Object.freeze([
  { name: "chains-and-scoped-parameters", root: SUITE, case: "case-017", shows: "over-extraction, scoped parameters, the 2 class judges, groups of fields" },
  { name: "member-groups", root: SUITE, case: "case-026", shows: "missing boundary, over-extraction, the class and the method judge" },
  { name: "leaked-details", root: SUITE, case: "case-246", shows: "leaked details, over-extraction, the method judge" },
  { name: "core-operations", root: SUITE, case: "case-092", shows: "leaked details of a core operation" },
  { name: "test-plan", root: SUITE, case: "case-431", shows: "the test plan and the test method judge, a hidden dependency" },
  { name: "test-plan-and-values", root: SUITE, case: "case-245", shows: "the test plan beside the judges of a class, a method and a value" },
  { name: "variant-types", root: SUITE, case: "case-278", shows: "type per variant, the prevention judge behind a screen" },
  { name: "entry-boundary", root: SUITE, case: "case-109", shows: "the entry boundary, the prevention judge, a finding to consider" },
  { name: "boundary-paths", root: SUITE, case: "case-211", shows: "validate at the boundary, 2 screen batches, a finding to consider" },
  { name: "loops-to-io", root: SUITE, case: "case-235", shows: "the screen of the I/O rules, the I/O paths and the performance judge" },
  { name: "second-file-beside-the-judge-file", root: SUITE, case: "case-325", shows: "a patch, a namespace, a judge file that names a second file" },
  { name: "comments-in-a-patch", root: SUITE, case: "case-089", shows: "a patch, the comment judge and the method judge" },
  { name: "removed-class", root: SUITE, case: "case-241", shows: "a removed class" },
  { name: "decisions", root: SUITE, case: "case-382", shows: "the decision judge and the test plan" },
  { name: "modules-with-a-removed-class", root: SUITE, case: "case-197", shows: "the 2 module judges, a removed class" },
  { name: "file-scoped-namespace", root: SUITE, case: "case-012", shows: "a namespace of 6 files, groups of fields" },
  { name: "document", root: DOCUMENTS, case: "prd-of-a-stationery-shop-loyalty-card", shows: "a document run" },
  { name: "shape", root: SHAPES, case: "due-date-rule-inline-in-three-loan-methods", shows: "a shape run" },
  { name: "named-files", root: PLANTED, case: "planted-fixture-cart-status-held-on-the-cart", shows: "a run of named files, which has no changes" },
]);

// The base is a suite run, prepared again by the present review with other options or other answers.
export const REPREPARED_RUNS = Object.freeze([
  { name: "every-judge-with-no-filter", case: "case-312", options: [], answers: "planted", shows: "no filter, so each judge and each screen field, with planted screen answers" },
  { name: "silent-screen", case: "case-278", options: ["--judges", "judge-correctness-prevention,judge-design-type-per-variant"], answers: "no screen", shows: "a screen that gives no answer, so each check that it gates is asked" },
  { name: "filter-by-path-scale-and-judge", case: "case-211", options: ["--paths", "records/src/main/java/org/example/dental/records/export/app/domain/model/exceptions/LanguageNotOfferedException.java", "--scales", "module,class", "--judges", "judge-simplicity-module,judge-simplicity-class"], answers: "planted", shows: "3 filters together, and the folder that a path to a file leaves out" },
  { name: "path-behind-an-entry", case: "case-002", options: ["--judges", "judge-correctness-validate-at-the-boundary,judge-design-leaked-details"], answers: "planted", shows: "the path behind an entry method, which the judge of the boundary reads" },
  { name: "cached-io-rules", case: "case-235", options: ["--judges", "judge-performance-abstraction,judge-performance-io-paths"], answers: "stored", isPreparedTwice: true, shows: "I/O rules from the cache, so no call asks for them" },
  { name: "answer-finder", case: "case-310", options: ["--judges", "judge-correctness-prevention"], answers: "stored", asksTheAnswerFinder: true, shows: "questions for the answer finder with planted answers, 1 that clears its question and 1 that proves it" },
]);

// The present review reads the stored model and the stored returns of the judges again, because the stored folder has a form that only its own version writes.
export const DECIDED_RUN = Object.freeze({ name: "decided-review", case: "3", decidedCase: "2", shows: "a shape run whose report reads the decided review of the shape run before it, with that old folder" });
