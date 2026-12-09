import { glossaryEntriesOf } from "../../../scripts/glossary/GlossaryEntries.mjs";
import { SLICE_HEADER, getSliceBodyText } from "../../../scripts/glossary/SliceEntries.mjs";
export const VOCABULARY_PATH = ".claude/skills/run-checklist/data/vocabulary.md";
export const SLICE_PATH = ".claude/skills/run-checklist/data/book-glossary-slice.md";
export const RETIRED_WORDS_TEST_PATH = ".claude/skills/run-checklist/tests/review-scripts/retired-words.test.mjs";

export const ABSTRACTION_ENTRY = [
  "### abstraction -- Ch3 S3.1 (blockquote)",
  "**Canonical definition:** An abstraction is a simplified representation of something, with a boundary that exposes what is relevant and hides the rest.",
  "**Invariants:** Quality belongs to the abstraction, never to an abstraction level. RETIRED: \"well-defined abstraction levels\", \"better abstraction levels\".",
].join("\n");

export const ABSTRACTION_LEVEL_ENTRY = [
  "### abstraction level -- Ch3 S3.3 (blockquote)",
  "**Canonical definition:** An abstraction level is the degree of detail at which something is represented, where higher abstraction levels show less detail and more intent.",
].join("\n");

export const PART_ENTRY = [
  "### part -- Ch4 S4.1 (definition sentence)",
  "**Canonical definition:** An operation that belongs to what the boundary name describes is a part of the whole, like validateCart and chargePayment in order placing.",
].join("\n");

export const SUBSTITUTE_ENTRY = [
  "### substitute (test double) -- Ch9 S9.1 (book usage)",
  "**Canonical definition:** Anything that stands in for a real dependency in a test, such as a mock, a stub or a fake.",
].join("\n");

export const SIX_FAILURES_ENTRY = [
  "### six failures -- Ch5 S5.1 (book taxonomy)",
  "**Canonical definition:** incomplete mental model, prediction failure, working memory overload, unnamed part failure, compression failure, open construct overload.",
].join("\n");

export const FEATURE_ENVY_ENTRY = [
  "### Feature Envy -- Ch7 S7.3 (Fowler)",
  "**Canonical definition:** A method that uses the data of another class more than the data of its own class.",
].join("\n");

const SLICE_ENTRIES = [ABSTRACTION_ENTRY, ABSTRACTION_LEVEL_ENTRY, PART_ENTRY, SUBSTITUTE_ENTRY, SIX_FAILURES_ENTRY];

export const GLOSSARY_TEXT = ["# Glossary", "", "## Defined terms", "", ...[...SLICE_ENTRIES, FEATURE_ENVY_ENTRY].flatMap((entry) => [entry, ""]), "## Research term -> book term", "", "#### Memory model", ""].join("\n");

export const BOOK_SETTINGS = [
  "version: 1",
  "book:",
  "  title: Laminar Software Design",
  "terms:",
  "  families:",
  "    - {term: laminar, role: primary}",
  "    - {term: turbulent, role: antonym, also: [turbulence]}",
  "  compounds:",
  "    - laminar flow",
  "    - laminar code",
  "  watch_words:",
  "    word_sense:",
  "      scope_targets: [class, classes, method, methods, module, modules]",
  "      name: responsibility or concern",
  "      words:",
  "        - [responsibility, responsibilities]",
  "        - [role, roles]",
  "sources:",
  "  folder: sources",
  "",
].join("\n");

export const VOCABULARY_ROWS = [
  "| abstraction | `abstraction` | See the slice entry. | book: abstraction | node [scripts]; component [prose]; mark (for an abstraction) | open construct; `opensAConstruct` [book sense]; `node-test` [JavaScript] | in force |",
  "| part | `part` | See the slice entry. | book: part | part [scripts, outside the book's sense] | — | in force |",
  "| possible finding | `possibleFinding` | 1 check on 1 abstraction with its places, as a judge returned it. | the review's own | row [scripts]; candidate (for a possible finding) | — | in force |",
  "| call graph | `callGraph` | The methods, types and files of 1 language family with the calls between them. | the review's own | language graph [scripts] | — | in force |",
  "| substitute | — | See the slice entry. | book: substitute (test double) | mock [prose]; stub [prose] | — | in force |",
  "| design direction | — | 1 piece of the book's guidance on how to write code. | the review's own | direction [prose, compounds design direction and fixed direction] | wrong direction | in force |",
  "| pattern | — | A concrete shape that a sentence of the book states. | the review's own | technique [prose] | — | ruling pending: keep pattern for the named patterns only |",
];

export const RETIRED_WORDS_TEST_TEXT = [
  "const RETIRED_EVERYWHERE = [\"node\", \"row\"];",
  "const RETIRED_OUTSIDE_THE_BOOK_SENSE = [\"part\"];",
  "const RETIRED_WORD_PAIRS = [[\"language\", \"graph\"]];",
  "const BOOK_SENSE_NAMES = [\"opensAConstruct\"];",
  "const JAVASCRIPT_NAMES = [\"node-test\"];",
  "",
].join("\n");

export const PAIR_ROWS = ["| abstraction | place | A place is a file and a line, and it may belong to no abstraction. |"];

export function vocabularyTextOf(rows = VOCABULARY_ROWS, pairRows = PAIR_ROWS) {
  return [
    "# The vocabulary of the repository",
    "",
    "## Words",
    "",
    "| Word | Identifier form | Meaning | Source | Retires | Allowed senses | Status |",
    "|---|---|---|---|---|---|---|",
    ...rows,
    "",
    "## Pairs that stay apart",
    "",
    "| First | Second | Why they stay apart |",
    "|---|---|---|",
    ...pairRows,
    "",
  ].join("\n");
}

export function sliceTextOf(entries = SLICE_ENTRIES) {
  const glossaryEntries = glossaryEntriesOf(entries.join("\n\n"));

  return `${SLICE_HEADER.join("\n")}\n\n${getSliceBodyText(glossaryEntries, glossaryEntries)}\n`;
}

export function writeVocabularyFixture(repository, { rows = VOCABULARY_ROWS, pairRows = PAIR_ROWS, sliceEntries = SLICE_ENTRIES, glossaryText = GLOSSARY_TEXT, retiredWordsTestText = RETIRED_WORDS_TEST_TEXT } = {}) {
  return repository
    .writeBook()
    .writeBookFile("book.yaml", BOOK_SETTINGS)
    .writeBookFile("rules/glossary.md", glossaryText)
    .writeFile(VOCABULARY_PATH, vocabularyTextOf(rows, pairRows))
    .writeFile(SLICE_PATH, sliceTextOf(sliceEntries))
    .writeFile(RETIRED_WORDS_TEST_PATH, retiredWordsTestText);
}
