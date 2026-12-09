const expressionsByPattern = new Map();

export function matchesAnyPattern(relativePath, patterns) {
  return patterns.some((pattern) => expressionOf(pattern).test(relativePath));
}

export function isInScope(relativePath, includedPatterns, excludedPatterns = []) {
  return matchesAnyPattern(relativePath, includedPatterns) && !matchesAnyPattern(relativePath, excludedPatterns);
}

function expressionOf(pattern) {
  if (!expressionsByPattern.has(pattern)) {
    expressionsByPattern.set(pattern, new RegExp(`^${patternSource(pattern)}$`));
  }

  return expressionsByPattern.get(pattern);
}

function patternSource(pattern) {
  return pattern
    .split(/(\*\*\/|\*\*|\*|\?)/)
    .map((piece) => wildcardSourcesByPiece[piece] ?? escapeForExpression(piece))
    .join("");
}

const wildcardSourcesByPiece = {
  "**/": "(?:.*/)?",
  "**": ".*",
  "*": "[^/]*",
  "?": "[^/]",
};

function escapeForExpression(text) {
  return text.replace(/[.+^${}()|[\]\\]/g, "\\$&");
}
