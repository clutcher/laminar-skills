const ENTRY_HEADING = /^### /;
const SECTION_HEADING = /^#{1,4} /;
export const TERMS_WITHOUT_DEFINITION_HEADING = "## Terms of the book with no published definition yet";
const TERM_LINE = /^- (.+)$/;
const HEADING_SEPARATOR = " -- ";
const ACRONYM = /^[A-Z][A-Z0-9]+$/;
const ALSO_FORM = /^also:\s*/;
const ALTERNATE_SEPARATOR = " / ";

export function glossaryEntriesOf(text, headwordOverrides = {}) {
  const lines = text.split("\n");
  const entries = [];
  let current = null;
  let inTermList = false;

  for (const line of lines) {
    if (inTermList && TERM_LINE.test(line)) {
      entries.push({ lines: [`### ${line.match(TERM_LINE)[1]}`], listLine: line });
    } else if (ENTRY_HEADING.test(line)) {
      inTermList = false;
      current = { lines: [line] };
      entries.push(current);
    } else if (SECTION_HEADING.test(line)) {
      current = null;
      inTermList = line === TERMS_WITHOUT_DEFINITION_HEADING;
    } else if (current) {
      current.lines.push(line);
    }
  }

  return entries.map((entry) => entryOf(entry.lines, headwordOverrides, entry.listLine));
}

function entryOf(lines, headwordOverrides, listLine) {
  const heading = lines[0];
  const term = termOf(heading);

  return {
    heading: listLine ?? heading,
    term,
    headwords: headwordOverrides[term] ?? headwordsOf(term),
    text: withoutTrailingBlankLines(lines).join("\n"),
  };
}

export function termOf(heading) {
  const parts = heading.replace(ENTRY_HEADING, "").split(HEADING_SEPARATOR);

  if (parts.length < 2) {
    return parts[0].trim();
  }

  const [term, ...qualifiers] = parts.slice(0, -1);

  return [...qualifiers.reverse(), term].map((part) => part.trim()).join(" ");
}

function headwordsOf(term) {
  const parenthetical = term.match(/^(.*?)\s*\(([^)]*)\)\s*$/);

  if (!parenthetical) {
    return alternatesOf(term);
  }

  const [, base, inside] = parenthetical;

  if (ALSO_FORM.test(inside)) {
    return [...alternatesOf(base), ...alternatesOf(inside.replace(ALSO_FORM, ""))];
  }

  return ACRONYM.test(inside) ? [...alternatesOf(base), inside] : alternatesOf(base);
}

function alternatesOf(text) {
  return text.split(ALTERNATE_SEPARATOR).map((alternate) => alternate.trim()).filter(Boolean);
}

function withoutTrailingBlankLines(lines) {
  const kept = [...lines];

  while (kept.length > 1 && kept.at(-1).trim() === "") {
    kept.pop();
  }

  return kept;
}
