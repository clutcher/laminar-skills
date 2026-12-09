export function lineNumbersHolding(text, searchedText, { ignoreCase = false } = {}) {
  const comparableText = ignoreCase ? text.toLowerCase() : text;
  const comparableSearchedText = ignoreCase ? searchedText.toLowerCase() : searchedText;

  if (!comparableText.includes(comparableSearchedText)) {
    return [];
  }

  return comparableText
    .split("\n")
    .map((line, index) => (line.includes(comparableSearchedText) ? index + 1 : null))
    .filter((lineNumber) => lineNumber !== null);
}

// A boundary is any character other than a letter or a digit, so a separator inside the word, such as - . / or _, stays part of the word
// and the same character beside the word is a boundary.
export function lineNumbersHoldingWholeWord(text, searchedWord) {
  const escapedWord = searchedWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const wholeWordPattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapedWord}(?![\\p{L}\\p{N}])`, "iu");

  return text
    .split("\n")
    .map((line, index) => (wholeWordPattern.test(line) ? index + 1 : null))
    .filter((lineNumber) => lineNumber !== null);
}

export function placeOf(relativePath, lineNumber) {
  return `${relativePath}:${lineNumber}`;
}
