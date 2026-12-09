import { TERMS_WITHOUT_DEFINITION_HEADING } from "./GlossaryEntries.mjs";

const HEADING = /^###\s+(.+?)(?:\s+--\s+.+?)?\s*$/;
const OTHER_SECTION_HEADING = /^(?:#{1,2}|#{4}) /;
const TERM_LINE = /^- (.+)$/;
const RETIRED_LINE = /^\*\*Retired:\*\*\s*(.*)$/;
const OWNER_OF_RETIRED_LINE_OUTSIDE_AN_ENTRY = "outside the slice";
const CANONICAL = /^\*\*Canonical definition:\*\*\s*(.*)$/;
const INVARIANTS = /^\*\*Invariants:\*\*\s*(.*)$/;
const RETIRED_MARKER = /\bRETIRED\b|\bretired\b/g;
const RULING_STOP = /->|\s--\s|\bto\s+["“]|\bagainst\b|\bnow\s+reads\b|\bstays?\s+correct\b|,\s+which\s|,\s+since\s|\s+because\s|\bshipped\b|\bsettled\s+that\b/;
const SENTENCE_END = /[.;]\s+(?=[A-Z(\[])/;
const PARENTHETICAL = /\([^()]*\)/g;
const QUOTED = /["“]([^"“”]{3,70})["”]/g;
const PHRASE_RETIRED = /["“]([^"“”]{3,70})["”]\s+(?:is|was|are|were)\s+retired/gi;
const RULING_WINDOW = 300;
const MINIMUM_RETIRED_LENGTH = 8;
const SIX_FAILURES_TERM = "six failures";

export function glossaryRulingsOf(glossaryText) {
  const termNames = [];
  const retiredOwnersByWording = new Map();
  let mechanisms = [];
  let currentTerm = null;
  let inTermList = false;

  for (const line of glossaryText.split("\n")) {
    const heading = line.match(HEADING);
    const listedTerm = inTermList ? line.match(TERM_LINE) : null;

    if (listedTerm) {
      termNames.push(listedTerm[1].trim());
      continue;
    }

    if (heading) {
      currentTerm = heading[1].trim();
      termNames.push(currentTerm);
      continue;
    }

    if (OTHER_SECTION_HEADING.test(line)) {
      currentTerm = null;
      inTermList = line === TERMS_WITHOUT_DEFINITION_HEADING;
      continue;
    }

    const retired = line.match(RETIRED_LINE);

    if (retired) {
      for (const quoted of retired[1].matchAll(QUOTED)) {
        addRetired(retiredOwnersByWording, quoted[1].trim().toLowerCase(), currentTerm ?? OWNER_OF_RETIRED_LINE_OUTSIDE_AN_ENTRY);
      }

      continue;
    }

    if (currentTerm === null) {
      continue;
    }

    const canonical = line.match(CANONICAL);
    const invariants = line.match(INVARIANTS);

    if (canonical) {
      const body = canonical[1].trim();

      if (body.toUpperCase().startsWith("RETIRED")) {
        namesOfTerm(currentTerm).forEach((name) => addRetired(retiredOwnersByWording, name.toLowerCase(), currentTerm));
      }

      if (currentTerm.startsWith(SIX_FAILURES_TERM)) {
        mechanisms = body.split(",").map((piece) => piece.trim().replace(/\.$/, "").toLowerCase()).filter(Boolean);
      }

      harvestRetired(body, currentTerm, retiredOwnersByWording);
    } else if (invariants) {
      harvestRetired(invariants[1], currentTerm, retiredOwnersByWording);
    }
  }

  return {
    mechanisms,
    retiredWordings: [...retiredOwnersByWording].map(([wording, owner]) => ({ wording, owner })),
    levelTerms: termNames.filter(isLevelTerm).flatMap(namesOfTerm).map((name) => name.toLowerCase()),
  };
}

export function isLevelTerm(term) {
  return term.toLowerCase().includes("level");
}

export function mechanismVariantsOf(mechanisms) {
  const namesByVariant = new Map();

  for (const name of mechanisms) {
    namesByVariant.set(name.replaceAll(" ", "-"), name);

    if (name.includes(" ")) {
      const lastSpace = name.lastIndexOf(" ");
      namesByVariant.set(`${name.slice(0, lastSpace).replaceAll(" ", "-")} ${name.slice(lastSpace + 1)}`, name);
      namesByVariant.set(`${name}s`, name);
    }
  }

  mechanisms.forEach((name) => namesByVariant.delete(name));

  return [...namesByVariant].map(([variant, name]) => ({ variant, name }));
}

function namesOfTerm(term) {
  const base = term.replace(/\s*\((?:also:\s*)?([^)]*)\)/g, (whole, inside) => (whole.startsWith(" (also:") ? ` / ${inside}` : ""));

  return base.split(" / ").map((name) => name.trim()).filter((name) => name && !name.endsWith("discipline)") && !name.includes("("));
}

function harvestRetired(text, term, retiredOwnersByWording) {
  for (const match of text.matchAll(PHRASE_RETIRED)) {
    const phrase = match[1].trim().toLowerCase();

    if (phrase.split(/\s+/).length > 1) {
      addRetired(retiredOwnersByWording, phrase, term);
    }
  }

  for (const marker of text.matchAll(RETIRED_MARKER)) {
    for (const phrase of quotedPhrasesOf(rulingWindowOf(text, marker.index + marker[0].length))) {
      addRetired(retiredOwnersByWording, phrase, term);
    }
  }
}

function rulingWindowOf(text, start) {
  let window = text.slice(start, start + RULING_WINDOW);
  const sentenceEnd = window.search(SENTENCE_END);

  if (sentenceEnd !== -1) {
    window = window.slice(0, sentenceEnd);
  }

  const stop = window.search(RULING_STOP);

  if (stop !== -1) {
    window = window.slice(0, stop);
  }

  return window.replace(PARENTHETICAL, " ");
}

function quotedPhrasesOf(window) {
  return [...window.matchAll(QUOTED)]
    .map((quoted) => quoted[1].trim().replace(/[.,;]+$/, "").toLowerCase())
    .filter((phrase) => phrase.split(/\s+/).length >= 2 && phrase.length >= MINIMUM_RETIRED_LENGTH)
    .filter((phrase) => /^[\p{L}\p{N}]/u.test(phrase) && !phrase.includes("[") && !phrase.includes("`"))
    .filter((phrase) => !/\bx\b|\by\b/.test(phrase));
}

function addRetired(retiredOwnersByWording, wording, term) {
  if (!retiredOwnersByWording.has(wording)) {
    retiredOwnersByWording.set(wording, term);
  }
}
