import { phraseExpression } from "../text/WordForms.mjs";

export function firstUseOf(entry, sources) {
  const expressions = entry.headwords.map((headword) => phraseExpression(headword, "i"));

  for (const source of sources) {
    const lineIndex = source.text.split("\n").findIndex((line) => expressions.some((expression) => expression.test(line)));

    if (lineIndex !== -1) {
      return { path: source.path, line: lineIndex + 1 };
    }
  }

  return null;
}
