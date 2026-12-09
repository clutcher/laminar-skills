import { frontmatterLineCount, linesOf } from "./MarkdownLines.mjs";

const SECTION_HEADING = /^## (.+?)\s*$/;
const SUBSECTION_HEADING = /^### (.+?)\s*$/;
const ENTRY_LINE = /^- /;

export function bodySectionsOf(text) {
  const lines = linesOf(text);
  const proseStart = frontmatterLineCount(lines);
  const sections = [];

  lines.forEach((line, index) => {
    if (index < proseStart) {
      return;
    }

    const heading = line.match(SECTION_HEADING);

    if (heading) {
      sections.push({ heading: heading[1], lineNumber: index + 1, lines: [] });
    } else if (sections.length > 0) {
      sections.at(-1).lines.push({ lineNumber: index + 1, text: line });
    }
  });

  return sections;
}

export function rulesSectionOf(sections, rulesHeadingEnding) {
  return sections.find((section) => section.heading.endsWith(rulesHeadingEnding)) ?? null;
}

export function subsectionsOf(section) {
  const subsections = [];

  for (const line of section?.lines ?? []) {
    const heading = line.text.match(SUBSECTION_HEADING);

    if (heading) {
      subsections.push({ heading: heading[1], lineNumber: line.lineNumber, lines: [], entries: [] });
    } else if (subsections.length > 0) {
      subsections.at(-1).lines.push(line);

      if (ENTRY_LINE.test(line.text)) {
        subsections.at(-1).entries.push(line);
      }
    }
  }

  return subsections;
}

export function sectionTextOf(section) {
  return [`## ${section.heading}`, ...section.lines.map((line) => line.text)].join("\n").trim();
}
