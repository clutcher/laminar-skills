import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readMaintainerSettings } from "../../scripts/settings/MaintainerSettings.mjs";
import { readVocabulary, retiredScriptListsOf } from "../../scripts/vocabulary/VocabularyTable.mjs";

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const CONFIG = readMaintainerSettings({ repositoryRoot: REPOSITORY_ROOT });
const SCRIPTS = CONFIG.reviewScripts.folder;
const WORKFLOWS = path.resolve(SCRIPTS, "../../../workflows");
const DESIGN_SCRIPTS = path.resolve(SCRIPTS, "../../design/scripts");
const RETIRED_SCRIPT_LISTS = retiredScriptListsOf(readVocabulary(path.join(REPOSITORY_ROOT, CONFIG.vocabulary.file)).rows);

const RETIRED_EVERYWHERE = RETIRED_SCRIPT_LISTS.everywhere;
const RETIRED_OUTSIDE_THE_BOOK_SENSE = RETIRED_SCRIPT_LISTS.outsideTheBookSense;
const RETIRED_WORD_PAIRS = RETIRED_SCRIPT_LISTS.wordPairs.map(pair => pair.split(" "));

const WORDS_AFTER_THE_BOOKS_ENTRY = ["boundary", "boundarie", "method", "path"];
const WORD_BEFORE_THE_BOOKS_OPEN_CONSTRUCT = "open";
const WORD_BEFORE_AN_ALLOWED_SITE = "call";
const WORD_AFTER_THE_BOOKS_UNIT = "test";
const WORDS_ALLOWED_AS_THE_FIRST_VERB = ["record", "schedule"];
const FILE_OF_THE_SARIF_LOCATIONS = "review/render/reports/SarifReport.mjs";
const FOLDER_OF_THE_DESIGN_SCRIPTS = "design/scripts/";
// The design model names the book's single owner of a decision, entry boundary, part of a method and unit test by its keys owners, entries, uses and tests.unit, so the design scripts keep these words in the book's sense.
const BOOK_SENSE_WORDS_OF_THE_DESIGN_MODEL = ["owner", "entry", "part", "unit"];

const BOOK_SENSE_NAMES = RETIRED_SCRIPT_LISTS.bookSenseNames;
const JAVASCRIPT_NAMES = RETIRED_SCRIPT_LISTS.javaScriptNames;

const KEYWORDS_BEFORE_A_REGEX = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"]);

const listScriptFiles = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(child => {
  const childPath = path.join(folder, child.name);
  if (child.isDirectory()) return listScriptFiles(childPath);
  return child.name.endsWith(".mjs") ? [childPath] : [];
});

const readIdentifiers = source => {
  const text = source.startsWith("#!") ? source.slice(source.indexOf("\n")) : source;
  const identifiers = [];
  const templateDepths = [];
  let last = null;
  let at = 0;
  const regexMayStart = () => last === null || (last.kind === "word" ? KEYWORDS_BEFORE_A_REGEX.has(last.text) : last.kind === "punct" && ![")", "]"].includes(last.text));
  const skipTemplateText = () => {
    while (at < text.length) {
      if (text[at] === "\\") { at += 2; continue; }
      if (text[at] === "`") { at++; return; }
      if (text[at] === "$" && text[at + 1] === "{") { at += 2; templateDepths.push(0); return; }
      at++;
    }
  };
  while (at < text.length) {
    const character = text[at];
    if (/\s/.test(character)) { at++; continue; }
    if (text.startsWith("//", at)) { at = text.indexOf("\n", at); if (at < 0) break; continue; }
    if (text.startsWith("/*", at)) { at = text.indexOf("*/", at) + 2; continue; }
    if (character === "'" || character === '"') {
      at++;
      while (text[at] !== character) at += text[at] === "\\" ? 2 : 1;
      at++; last = { kind: "string" }; continue;
    }
    if (character === "`") { at++; skipTemplateText(); last = { kind: "string" }; continue; }
    if (character === "}" && templateDepths.length && templateDepths[templateDepths.length - 1] === 0) { templateDepths.pop(); at++; skipTemplateText(); last = { kind: "string" }; continue; }
    if (character === "/" && regexMayStart()) {
      at++;
      let inClass = false;
      while (at < text.length && (text[at] !== "/" || inClass)) {
        if (text[at] === "\\") at++;
        else if (text[at] === "[") inClass = true;
        else if (text[at] === "]") inClass = false;
        at++;
      }
      at++;
      while (/[a-z]/.test(text[at] || "")) at++;
      last = { kind: "regex" }; continue;
    }
    if (/[0-9]/.test(character)) { while (/[0-9A-Za-z_.]/.test(text[at] || "") && !text.startsWith("..", at)) at++; last = { kind: "number" }; continue; }
    if (/[A-Za-z_$#]/.test(character)) {
      const start = at;
      at++;
      while (/[A-Za-z0-9_$]/.test(text[at] || "")) at++;
      const word = text.slice(start, at);
      identifiers.push(word.replace(/^#/, ""));
      last = { kind: "word", text: word }; continue;
    }
    if (templateDepths.length) { if (character === "{") templateDepths[templateDepths.length - 1]++; if (character === "}") templateDepths[templateDepths.length - 1]--; }
    last = { kind: "punct", text: text.startsWith("?.", at) ? "?." : character };
    at++;
  }
  return identifiers;
};

const splitIntoWords = name => name
  .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
  .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
  .split(/[\s_\-.]+/)
  .filter(Boolean)
  .map(word => word.toLowerCase());

const singularOf = word => (word.endsWith("ies") ? `${word.slice(0, -3)}y` : word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word);

const asScriptPath = file => path.relative(SCRIPTS, file).split(path.sep).join("/");

const isTheBooksSense = (words, at, scriptPath) => {
  const word = words[at];
  if (BOOK_SENSE_WORDS_OF_THE_DESIGN_MODEL.includes(word) && scriptPath.startsWith(FOLDER_OF_THE_DESIGN_SCRIPTS)) return true;
  if (word === "entry") return WORDS_AFTER_THE_BOOKS_ENTRY.includes(words[at + 1]);
  if (word === "construct") return words[at - 1] === WORD_BEFORE_THE_BOOKS_OPEN_CONSTRUCT;
  if (word === "site") return words[at - 1] === WORD_BEFORE_AN_ALLOWED_SITE;
  if (word === "unit") return words[at + 1] === WORD_AFTER_THE_BOOKS_UNIT;
  if (word === "location") return scriptPath === FILE_OF_THE_SARIF_LOCATIONS;
  return at === 0 && words.length > 1 && WORDS_ALLOWED_AS_THE_FIRST_VERB.includes(word);
};

const findRetiredWords = (name, scriptPath) => {
  const words = splitIntoWords(name).map(singularOf);
  const retired = [...RETIRED_EVERYWHERE, ...RETIRED_OUTSIDE_THE_BOOK_SENSE];
  return words.filter((word, at) => retired.includes(word) && !isTheBooksSense(words, at, scriptPath));
};

const joinGraphAndQl = words => words.reduce((joined, word) => (word === "ql" && joined[joined.length - 1] === "graph" ? [...joined.slice(0, -1), "graphql"] : [...joined, word]), []);

const findRetiredWordPairs = name => {
  const words = joinGraphAndQl(splitIntoWords(name).map(singularOf));
  return RETIRED_WORD_PAIRS
    .filter(([first, second]) => words.some((word, at) => word === first && words[at + 1] === second))
    .map(pair => pair.join(" "));
};

const ALLOWED_NAMES = new Set([...BOOK_SENSE_NAMES, ...JAVASCRIPT_NAMES]);

const isAllowed = (name, scriptPath) => ALLOWED_NAMES.has(name) || ALLOWED_NAMES.has(`${scriptPath}:${name}`);

const listWorkflowFiles = () => fs.readdirSync(WORKFLOWS).filter(name => name.endsWith(".js")).map(name => path.join(WORKFLOWS, name));

const asWorkflowPath = file => `workflows/${path.basename(file)}`;

const asDesignScriptPath = file => `design/scripts/${path.relative(DESIGN_SCRIPTS, file).split(path.sep).join("/")}`;

const listRetiredUsesIn = (file, filePath) => {
  const segments = filePath.replace(/\.m?js$/, "").split("/");
  const names = [...new Set([...segments, ...readIdentifiers(fs.readFileSync(file, "utf8"))])];
  return names
    .filter(name => (findRetiredWords(name, filePath).length > 0 || findRetiredWordPairs(name).length > 0) && !isAllowed(name, filePath))
    .map(name => `${filePath}: ${name}`);
};

const listRetiredUses = () => [
  ...listScriptFiles(SCRIPTS).flatMap(file => listRetiredUsesIn(file, asScriptPath(file))),
  ...listWorkflowFiles().flatMap(file => listRetiredUsesIn(file, asWorkflowPath(file))),
  ...listScriptFiles(DESIGN_SCRIPTS).flatMap(file => listRetiredUsesIn(file, asDesignScriptPath(file))),
];

test("should hold no retired word in a file name, a folder name or an identifier of the review scripts, the design scripts and the workflows", () => {
  // given
  const scriptFiles = [...listScriptFiles(SCRIPTS), ...listWorkflowFiles(), ...listScriptFiles(DESIGN_SCRIPTS)];

  // when
  const retiredUses = listRetiredUses();

  // then
  assert.ok(scriptFiles.length > 0);
  assert.deepEqual(retiredUses, []);
});

test("should find a retired word in a camel case name and in an upper snake case name", () => {
  // given
  const camelCase = "listEveryNode";
  const upperSnakeCase = "MAX_ENTRY_CANDIDATES";

  // when
  const inCamelCase = findRetiredWords(camelCase, "review/prepare/Example.mjs");
  const inUpperSnakeCase = findRetiredWords(upperSnakeCase, "review/prepare/Example.mjs");

  // then
  assert.deepEqual(inCamelCase, ["node"]);
  assert.deepEqual(inUpperSnakeCase, ["entry", "candidate"]);
});

test("should allow member for a field or a method of a type in every step of the scripts", () => {
  // given
  const name = "declaredMembers";

  // when
  const inExtract = findRetiredWords(name, "code/extract/ExtractStep.mjs");
  const inMerge = findRetiredWords(name, "review/merge/MergeStep.mjs");

  // then
  assert.deepEqual(inExtract, []);
  assert.deepEqual(inMerge, []);
});

test("should allow the book's entry boundary, open construct and unit test, and a verb that leads a name", () => {
  // given
  const names = ["readEntryBoundaryPlaces", "OPEN_CONSTRUCTS_ALLOWED", "unitTestNeeded", "recordTheCall", "CALL_SITE_READERS"];

  // when
  const retired = names.flatMap(name => findRetiredWords(name, "review/prepare/Example.mjs"));

  // then
  assert.deepEqual(retired, []);
});

test("should find a retired word pair in a camel case name and a path segment", () => {
  // given
  const pathSegment = "LanguageGraph";
  const camelCase = "languageViewOf";

  // when
  const inPathSegment = findRetiredWordPairs(pathSegment);
  const inCamelCase = findRetiredWordPairs(camelCase);

  // then
  assert.deepEqual(inPathSegment, ["language graph"]);
  assert.deepEqual(inCamelCase, ["language view"]);
});

test("should not find a retired word pair in the name of the call graph view", () => {
  // given
  const name = "CallGraphView";

  // when
  const pairs = findRetiredWordPairs(name);

  // then
  assert.deepEqual(pairs, []);
});

test("should not read a GraphQL name as the word graph", () => {
  // given
  const name = "readLanguageGraphQlSchema";

  // when
  const pairs = findRetiredWordPairs(name);

  // then
  assert.deepEqual(pairs, []);
});

test("should find the retired words of the refuter, the refutation and the refuted possible finding", () => {
  // given
  const names = ["askTheChallenger", "OBJECTOR_EFFORT", "readChallenge", "listChallengedFindings", "countDisputedItems", "keepWhatFalls"];

  // when
  const retired = names.flatMap(name => findRetiredWords(name, "review/merge/Example.mjs"));

  // then
  assert.deepEqual(retired, ["challenger", "objector", "challenge", "challenged", "disputed", "fall"]);
});

test("should allow the refuter, the refutation and the refute file", () => {
  // given
  const names = ["askTheRefuter", "readRefutation", "REFUTE_FILE_FORM", "listRefutedPossibleFindings"];

  // when
  const retired = names.flatMap(name => findRetiredWords(name, "review/merge/Example.mjs"));

  // then
  assert.deepEqual(retired, []);
});
