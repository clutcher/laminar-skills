export const METHOD_JUDGE_PATH = "plugins/laminar/agents/review/simplicity/judge-method.md";
export const CLASS_JUDGE_PATH = "plugins/laminar/agents/review/simplicity/judge-class.md";
export const VERIFIER_PATH = "plugins/laminar/agents/review/verifier.md";
export const RULED_SENTENCES_PATH = ".claude/skills/run-checklist/data/ruled-sentences.md";

export const BOOK_QUOTE = "A boundary that hides its state controls every transition into it, so no caller can leave it half changed.";
export const SECOND_BOOK_QUOTE = "The extra mapping into a separate set of classes is the price of the boundary";
export const OUTPUT_SENTENCE = "Return the structured object your call asks for, 1 possible finding per finding.";
export const ONLY_SOURCE_TEXT = "Name every line and every place by its file and its line number from the code under review, never from memory.";

export const JUDGE_SECTIONS = {
  frontmatter: ["---", "name: review-judge-simplicity-method", "model: sonnet", "effort: low", "tools: [Read]", "---", ""],
  whatYouJudge: ["## What you judge", "", "You judge 1 method that a change touched.", ""],
  howToWork: ["## How to work", "", "1. Read the code under review your message names with 1 Read call.", ""],
  rulesHeading: ["## Method rules", ""],
  words: ["### Words", "", "Where a rule uses 1 of these words, read it only in this sense.", "", `- Part: "${BOOK_QUOTE}"`, ""],
  principles: ["### Principles", "", `- Prediction Failure: a method that changes the state it reads, "${BOOK_QUOTE}"`, ""],
  derivedPatterns: ["### Derived patterns", "", `- Unnamed Part Failure: derived from the rule that "${SECOND_BOOK_QUOTE}": a \`Mapper\` that maps 1 request is a part.`, ""],
  reviewConventions: ["### Review conventions", "", "- Prediction Failure: a label `no prediction possible` in the code under review stays a finding.", ""],
  whenToReport: ["## When to report", "", "Report a finding only where the code shows it.", ""],
  onlySource: ["## The code under review is your only source", "", ONLY_SOURCE_TEXT, ""],
  output: ["## Output", "", OUTPUT_SENTENCE, ""],
};

export function judgeBodyOf(sections = JUDGE_SECTIONS) {
  return Object.values(sections).flat().join("\n");
}

export const LONE_TEST_SENTENCE = "is it for the whole itself, or only for 1 thing inside it?";

export const REVIEW_OF_ANY_ABSTRACTION_RULED_SENTENCES_TEXT = [
  "# Ruled sentences",
  "",
  "## The test of 1 alone",
  "",
  "Bodies: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP2-whether-each-is-a-direct-part.md; plugins/laminar/skills/abstraction-guide/references/parts-and-names.md",
  "Form: sentence",
  "",
  "````text",
  LONE_TEST_SENTENCE,
  "````",
  "",
].join("\n");

export const RULED_SENTENCES_TEXT = [
  "# Ruled sentences",
  "",
  "## The code under review is your only source",
  "",
  "Bodies: every judge body",
  "Form: section",
  "Section: The code under review is your only source",
  "",
  "````text",
  "## The code under review is your only source",
  "",
  ONLY_SOURCE_TEXT,
  "````",
  "",
  "## The Output count",
  "",
  "Bodies: simplicity/judge-method.md",
  "Form: sentence",
  "Section: Output",
  "",
  "````text",
  "Return the structured object your call asks for, 1 possible finding per finding",
  "````",
  "",
].join("\n");
