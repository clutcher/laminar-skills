import { mechanismVariantsOf } from "../glossary/GlossaryRulings.mjs";

const LEVEL_OF_DETAIL = /\blevels?\s+of\s+detail\b/i;
const LEVEL_TOKEN = /(?:([\w-]+)\s+)?([\w-]*levels?)\b/gi;
const IDENTIFIER_WORD = /[A-Z]?[a-z]+|[A-Z]+(?![a-z])/g;
const OPEN_OR_CLOSED_CONSTRUCT = /\b(open|closed)\s+constructs?\b/i;
const LEVEL_WORD_EDGE_MARKS = /^[*`_,()]+|[*`_,()]+$/g;

export class GlossaryDiscipline {
  #level;
  #levelContexts;
  #constructNoun;
  #allowedConstructQualifiers;
  #mechanismSearches;
  #retiredWordings;

  constructor({ glossaryRulings, wordSettings }) {
    this.#level = wordSettings.level;
    this.#levelContexts = [...glossaryRulings.levelTerms, ...wordSettings.level.allowedContexts];
    this.#constructNoun = new RegExp(`\\b(${[...wordSettings.construct.determiners, "\\d+"].join("|")})\\s+(?:(\\w+)\\s+)?constructs?\\b`, "gi");
    this.#allowedConstructQualifiers = wordSettings.construct.allowedQualifiers;
    this.#mechanismSearches = mechanismVariantsOf(glossaryRulings.mechanisms).map(({ variant, name }) => ({ variant, name, expression: new RegExp(`\\b${escapeForExpression(variant)}\\b`) }));
    this.#retiredWordings = glossaryRulings.retiredWordings;
  }

  hitsIn(prose, { fileCodeWords }) {
    const lowerProse = prose.toLowerCase();

    return [
      ...this.#retiredWordingHitsIn(lowerProse),
      ...this.#levelOfDetailHitsIn(prose),
      ...this.#levelHitsIn(prose, lowerProse, fileCodeWords),
      ...this.#constructHitsIn(prose, lowerProse),
      ...this.#mechanismHitsIn(lowerProse),
    ];
  }

  #retiredWordingHitsIn(lowerProse) {
    return this.#retiredWordings
      .filter(({ wording }) => lowerProse.includes(wording))
      .map(({ wording, owner }) => ({ className: "glossary-retired-wording", text: wording, from: lowerProse.indexOf(wording), message: `"${wording}" is retired by the glossary entry "${owner}"` }));
  }

  #levelOfDetailHitsIn(prose) {
    const match = prose.match(LEVEL_OF_DETAIL);

    return match ? [{ className: "level-of-detail", from: match.index, message: `"level of detail": write degree of detail` }] : [];
  }

  #levelHitsIn(prose, lowerProse, fileCodeWords) {
    const hits = [];

    for (const match of prose.matchAll(LEVEL_TOKEN)) {
      const wordBefore = (match[1] ?? "").toLowerCase().replace(LEVEL_WORD_EDGE_MARKS, "");
      const token = match[2].toLowerCase();
      const from = match.index + match[0].length - match[2].length;

      if (this.#level.detailAdjectives.includes(token)) {
        hits.push({ className: "bare-level", from, message: `"${token}": write higher or lower abstraction level` });
      } else if (!this.#isAllowedLevel(token, wordBefore, lowerProse, match, fileCodeWords)) {
        hits.push({ className: "bare-level", from, message: `"${`${wordBefore} ${token}`.trim()}": bare level; write abstraction level or scale` });
      }
    }

    return hits;
  }

  #isAllowedLevel(token, wordBefore, lowerProse, match, fileCodeWords) {
    if (token.includes("-") || this.#level.wordsBeforeAllowed.includes(wordBefore) || fileCodeWords.has(wordBefore) || this.#level.declarationPositions.includes(wordBefore)) {
      return true;
    }

    const window = this.#level.contextWindow;
    const context = lowerProse.slice(Math.max(0, match.index - window), match.index + match[0].length + window);

    return this.#levelContexts.some((allowedContext) => context.includes(allowedContext));
  }

  #constructHitsIn(prose, lowerProse) {
    return [...prose.matchAll(this.#constructNoun)]
      .filter((match) => !this.#isAllowedConstruct((match[2] ?? "").toLowerCase(), lowerProse))
      .map((match) => ({ className: "bare-construct", from: match.index + match[0].search(/constructs?$/i), message: `"${match[0].trim()}": bare construct; the noun is always open construct` }));
  }

  #isAllowedConstruct(qualifier, lowerProse) {
    if (this.#allowedConstructQualifiers.includes(qualifier)) {
      return true;
    }

    return qualifier === "" && OPEN_OR_CLOSED_CONSTRUCT.test(lowerProse);
  }

  #mechanismHitsIn(lowerProse) {
    return this.#mechanismSearches
      .map((search) => ({ ...search, match: lowerProse.match(search.expression) }))
      .filter(({ match }) => match)
      .map(({ variant, name, match }) => ({ className: "mechanism-spelling", from: match.index, message: `"${variant}": the cognitive failure is spelled "${name}"` }));
  }
}

export function codeWordsOf(codeSpanTexts) {
  return new Set(codeSpanTexts.flatMap((codeSpanText) => (codeSpanText.match(IDENTIFIER_WORD) ?? []).map((word) => word.toLowerCase())));
}

function escapeForExpression(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
