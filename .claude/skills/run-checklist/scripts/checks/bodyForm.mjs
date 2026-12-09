import { BOOK_NOT_FOUND, DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { bodySectionsOf, rulesSectionOf, subsectionsOf } from "../text/AgentBody.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { ManuscriptText } from "../text/ManuscriptText.mjs";
import { quotedSpansOf } from "../text/QuotedSpans.mjs";

const ANY_HEADING_TEXT = "* ";
const ANY_LENGTH_QUOTE = 1;

export const bodyFormCheck = {
  name: "body-form",
  classes: {
    "judge-headings-out-of-form": DEFECT,
    "rules-subsections-out-of-order": DEFECT,
    "rules-entry-without-a-book-quote": DEFECT,
    "derived-entry-without-its-rule": DEFECT,
    "code-span-in-a-rules-entry": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const bodies = files.textFilesIn(config.scopes.rulesBodies, config.shipped.notShipped);

    if (bodies.length === 0) {
      return;
    }

    if (!config.book.found) {
      recorder.skip(`${BOOK_NOT_FOUND}: ${config.book.reason}; the classes rules-entry-without-a-book-quote and derived-entry-without-its-rule did not run`);
    }

    const manuscript = config.book.found ? new ManuscriptText(config.book.manuscriptFolder) : null;
    recorder.countFilesRead(bodies.length);

    for (const body of bodies) {
      const sections = bodySectionsOf(body.text);
      const rulesSection = rulesSectionOf(sections, config.bodyForm.rulesHeadingEnding);

      if (isInScope(body.path, config.scopes.judgeBodies)) {
        reportJudgeHeadings(body.path, sections, config.bodyForm, recorder);
      }

      reportSubsectionOrder(body.path, rulesSection, config.bodyForm, recorder);
      reportCodeSpans(body.path, rulesSection, config.bodyForm, recorder);

      if (manuscript) {
        reportEntriesWithoutTheirQuote(body.path, rulesSection, config.bodyForm, manuscript, recorder);
      }
    }
  },
};

function reportJudgeHeadings(bodyPath, sections, bodyForm, recorder) {
  const headings = sections.map((section) => section.heading);
  const isInForm = headings.length === bodyForm.judgeHeadings.length && bodyForm.judgeHeadings.every((expected, index) => headingMatches(headings[index], expected));

  if (!isInForm) {
    recorder.add(placeOf(bodyPath, sections[0]?.lineNumber ?? 1), "judge-headings-out-of-form", `the ## headings read "${headings.join(" | ")}"; a judge body holds "${bodyForm.judgeHeadings.join(" | ")}" in that order`);
  }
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
