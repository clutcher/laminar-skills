import { BOOK_NOT_FOUND, DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { bodySectionsOf, rulesSectionOf, subsectionsOf } from "../text/AgentBody.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { frontmatterLineCount, linesOf } from "../text/MarkdownLines.mjs";
import { ManuscriptText } from "../text/ManuscriptText.mjs";
import { quotedSpansOf, withPlainQuoteMarks } from "../text/QuotedSpans.mjs";
import { getQuestionText } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionAgents.mjs";

const ANY_HEADING_TEXT = "* ";
const ANY_LENGTH_QUOTE = 1;
const CODE_SPAN = /`[^`]*`/g;
const DOUBLE_QUOTED_SPAN = /"[^"]*"/g;
const HEADING_LINE = /^#{1,6} /;
const QUESTION_MARK = "?";

export const bodyFormCheck = {
  name: "body-form",
  classes: {
    "judge-headings-out-of-form": DEFECT,
    "rules-subsections-out-of-order": DEFECT,
    "rules-entry-without-a-book-quote": DEFECT,
    "derived-entry-without-its-rule": DEFECT,
    "code-span-in-a-rules-entry": DEFECT,
    "question-file-out-of-form": DEFECT,
    "fix-in-a-question-file": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const rulesBodies = files.textFilesIn(config.scopes.rulesBodies, config.shipped.notShipped);
    const questionAgents = files.textFilesIn(config.scopes.questionAgents, config.shipped.notShipped);
    const frames = files.textFilesIn(config.scopes.questionAgentFrame);
    recorder.countFilesRead(rulesBodies.length + questionAgents.length + frames.length);

    for (const questionAgent of questionAgents) {
      reportTheFormOfTheQuestion(questionAgent, config.bodyForm.fixWordsOfAQuestionFile, recorder);
    }

    for (const frame of frames) {
      reportFixWords(frame.path, frame.text, frontmatterLineCount(linesOf(frame.text)), config.bodyForm.fixWordsOfAQuestionFile, recorder);
    }

    if (rulesBodies.length > 0) {
      reportTheFormOfTheRulesBodies(rulesBodies, config, recorder);
    }
  },
};

function reportTheFormOfTheRulesBodies(bodies, config, recorder) {
  if (!config.book.found) {
    recorder.skip(`${BOOK_NOT_FOUND}: ${config.book.reason}; the classes rules-entry-without-a-book-quote and derived-entry-without-its-rule did not run`);
  }

  const manuscript = config.book.found ? new ManuscriptText(config.book.manuscriptFolder) : null;

  for (const body of bodies) {
    const sections = bodySectionsOf(body.text);
    const rulesSection = rulesSectionOf(sections, config.bodyForm.rulesHeadingEnding);

    if (isInScope(body.path, config.scopes.judgeBodies)) {
      reportJudgeHeadings(body.path, sections, config.bodyForm.judgeHeadings, recorder);
    }

    reportSubsectionOrder(body.path, rulesSection, config.bodyForm, recorder);
    reportCodeSpans(body.path, rulesSection, config.bodyForm, recorder);

    if (manuscript) {
      reportEntriesWithoutTheirQuote(body.path, rulesSection, config.bodyForm, manuscript, recorder);
    }
  }
}

function reportTheFormOfTheQuestion(questionAgent, fixWords, recorder) {
  const questionText = getQuestionText(questionAgent.text);

  if (questionText === undefined) {
    recorder.add(placeOf(questionAgent.path, 1), "question-file-out-of-form", "the file holds no heading before its question");
    return;
  }

  const firstLineIndex = questionAgent.text.slice(0, -questionText.length).split("\n").length - 1;
  const lines = linesOf(questionText);

  if (!lines[0].endsWith(QUESTION_MARK)) {
    recorder.add(placeOf(questionAgent.path, firstLineIndex + 1), "question-file-out-of-form", "the first line of the question is no question");
  }

  lines.forEach((line, index) => {
    if (HEADING_LINE.test(line)) {
      recorder.add(placeOf(questionAgent.path, firstLineIndex + index + 1), "question-file-out-of-form", "the line is a heading; a question holds no heading");
    }
  });

  reportFixWords(questionAgent.path, questionAgent.text, firstLineIndex, fixWords, recorder);
}

function reportJudgeHeadings(bodyPath, sections, judgeHeadings, recorder) {
  const headings = sections.map((section) => section.heading);
  const isInForm = headings.length === judgeHeadings.length && judgeHeadings.every((expected, index) => headingMatches(headings[index], expected));

  if (!isInForm) {
    recorder.add(placeOf(bodyPath, sections[0]?.lineNumber ?? 1), "judge-headings-out-of-form", `the ## headings read "${headings.join(" | ")}"; a judge body holds "${judgeHeadings.join(" | ")}" in that order`);
  }
}

function reportFixWords(bodyPath, bodyText, proseStart, fixWords, recorder) {
  linesOf(bodyText).forEach((line, index) => {
    const fixWord = index < proseStart ? undefined : findFixWordOutsideQuotesAndCode(line, fixWords);

    if (fixWord) {
      recorder.add(placeOf(bodyPath, index + 1), "fix-in-a-question-file", `the words "${fixWord}" name a fix or a direction outside a book quote; a question asks for the failure and never for the fix`);
    }
  });
}

function findFixWordOutsideQuotesAndCode(line, fixWords) {
  const textOutsideQuotesAndCode = withPlainQuoteMarks(line).replace(CODE_SPAN, " ").replace(DOUBLE_QUOTED_SPAN, " ").toLowerCase();

  return fixWords.find((fixWord) => new RegExp(`\\b${escapeForExpression(fixWord.toLowerCase())}\\b`).test(textOutsideQuotesAndCode));
}

function escapeForExpression(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function headingMatches(heading, expected) {
  return expected.startsWith(ANY_HEADING_TEXT) ? Boolean(heading?.endsWith(expected.slice(1))) : heading === expected;
}

function reportSubsectionOrder(bodyPath, rulesSection, bodyForm, recorder) {
  if (!rulesSection) {
    recorder.add(bodyPath, "rules-subsections-out-of-order", `the body holds no ## heading that ends in "${bodyForm.rulesHeadingEnding}"`);
    return;
  }

  let lastPosition = -1;

  for (const subsection of subsectionsOf(rulesSection)) {
    const position = bodyForm.rulesSubsections.indexOf(subsection.heading);

    if (position <= lastPosition) {
      recorder.add(placeOf(bodyPath, subsection.lineNumber), "rules-subsections-out-of-order", `"### ${subsection.heading}" is not 1 of ${bodyForm.rulesSubsections.join(", ")}, in that order and each once`);
    }

    lastPosition = Math.max(lastPosition, position);
  }
}

function reportEntriesWithoutTheirQuote(bodyPath, rulesSection, bodyForm, manuscript, recorder) {
  for (const subsection of subsectionsOf(rulesSection)) {
    const quotesTheBook = bodyForm.subsectionsThatQuoteTheBook.includes(subsection.heading);
    const isDerived = subsection.heading === bodyForm.derivedSubsection;

    for (const entry of subsection.entries) {
      const holdsABookQuote = quotedSpansOf(entry.text, ANY_LENGTH_QUOTE).some((span) => manuscript.holdsOnOneLine(span));

      if (quotesTheBook && !holdsABookQuote) {
        recorder.add(placeOf(bodyPath, entry.lineNumber), "rules-entry-without-a-book-quote", `an entry under ${subsection.heading} holds no quote that the manuscript verifies`);
      }

      if (isDerived && !(holdsABookQuote && bodyForm.derivedLeads.some((lead) => entry.text.includes(lead)))) {
        recorder.add(placeOf(bodyPath, entry.lineNumber), "derived-entry-without-its-rule", `an entry under ${subsection.heading} names its book rule with "${bodyForm.derivedLeads[0]}" and a quote the manuscript verifies`);
      }
    }
  }
}

function reportCodeSpans(bodyPath, rulesSection, bodyForm, recorder) {
  const allowedSpans = new Set([...bodyForm.bookExamplesOutsideAQuote, ...bodyForm.labelsOfTheCodeUnderReview]);

  for (const line of (rulesSection?.lines ?? []).filter((rulesLine) => !rulesLine.text.startsWith("#"))) {
    for (const span of codeSpansOutsideABookQuote(line.text).filter((codeSpan) => !allowedSpans.has(codeSpan))) {
      recorder.add(placeOf(bodyPath, line.lineNumber), "code-span-in-a-rules-entry", `the code span \`${span}\` stands outside a book quote and is neither a book example nor a label of the code under review`);
    }
  }
}

function codeSpansOutsideABookQuote(line) {
  const spans = [];
  let insideQuote = false;
  let insideCode = false;
  let heldText = "";

  for (const character of line) {
    if (insideCode) {
      if (character === "`") {
        insideCode = false;

        if (!insideQuote) {
          spans.push(heldText);
        }

        heldText = "";
      } else {
        heldText += character;
      }
    } else if (character === "`") {
      insideCode = true;
    } else if (character === '"') {
      insideQuote = !insideQuote;
    }
  }

  return spans;
}
