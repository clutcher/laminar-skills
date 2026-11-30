const OPENERS = new Set(["<", "(", "[", "{"]);

// A bracket or a comma inside a string, such as @Pattern(regexp = "[)]") or a default "a,b", belongs to the string.
const QUOTES = new Set(["\"", "'"]);

const CLOSERS = new Set([">", ")", "]", "}"]);

// The > of -> and => closes no type argument.
const isTheEndOfAnArrow = (character, piece) => character === ">" && /[-=]$/.test(piece);

// The pieces of a parameter list or a record header, split only at a comma outside angle brackets and parentheses, so Map<K, V> stays 1 piece.
export const splitAtTopLevelCommas = text => {
  const pieces = [];
  let piece = "";
  let depth = 0;
  let quote = null;
  for (const character of text) {
    if (quote !== null) {
      piece += character;
      if (character === quote && !piece.endsWith(`\\${quote}`)) quote = null;
      continue;
    }
    if (QUOTES.has(character)) {
      quote = character;
      piece += character;
      continue;
    }
    if (OPENERS.has(character)) depth += 1;
    else if (CLOSERS.has(character) && !isTheEndOfAnArrow(character, piece)) depth = Math.max(0, depth - 1);
    if (character === "," && depth === 0) {
      pieces.push(piece);
      piece = "";
      continue;
    }
    piece += character;
  }
  pieces.push(piece);
  return pieces;
};
