const MAXIMUM_QUOTED_WORDS = 6;

export function cutToTheFirstWords(text) {
  const words = text.split(" ");
  return words.length <= MAXIMUM_QUOTED_WORDS ? text : `${words.slice(0, MAXIMUM_QUOTED_WORDS).join(" ")} …`;
}
