import { ANY_NUMBER_OF_TIMES } from "../EnrichmentItems.mjs";

const ROLE_OF_A_STATED_TEXT = "text";

export const WORDS_OF_STATED_TEXTS = Object.freeze({
  [ROLE_OF_A_STATED_TEXT]: {
    times: ANY_NUMBER_OF_TIMES,
    has: ["place", "text"],
    items: {
      column: { mayBeMissing: true, has: ["name"] },
      textWithTheHeaders: { mayBeMissing: true, has: ["text"] },
      saysNothingOfTheName: { mayBeMissing: true },
    },
  },
});

export function createItemOfTheStatedText({ text, place, cell: { columnName, textWithTheHeaders } = {}, saysNothingOfTheName }) {
  const items = [
    ...(columnName === undefined ? [] : [{ role: "column", name: columnName }]),
    ...(textWithTheHeaders === undefined ? [] : [{ role: "textWithTheHeaders", text: textWithTheHeaders }]),
    ...(saysNothingOfTheName ? [{ role: "saysNothingOfTheName" }] : []),
  ];
  return { role: ROLE_OF_A_STATED_TEXT, place, text, ...(items.length === 0 ? {} : { items }) };
}

function readStatedTextOfTheItem({ text, place, items }) {
  const column = items.findByRole("column");
  const headedText = items.findByRole("textWithTheHeaders");
  const cell = {
    ...(column === undefined ? {} : { columnName: column.name }),
    ...(headedText === undefined ? {} : { textWithTheHeaders: headedText.text }),
  };
  return {
    text,
    place,
    ...(Object.keys(cell).length === 0 ? {} : { cell }),
    ...(items.findByRole("saysNothingOfTheName") === undefined ? {} : { saysNothingOfTheName: true }),
  };
}

export const listStatedTextsOfTheItems = items => items.listByRole(ROLE_OF_A_STATED_TEXT).map(readStatedTextOfTheItem);
