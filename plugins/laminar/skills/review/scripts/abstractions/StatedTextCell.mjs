export function createStatedTextWithItsCell({ columnName, textWithTheHeaders, ...statedText }) {
  const cell = {
    ...(columnName === undefined ? {} : { columnName }),
    ...(textWithTheHeaders === undefined ? {} : { textWithTheHeaders }),
  };
  return Object.keys(cell).length === 0 ? statedText : { ...statedText, cell };
}
