import { endsAPartOfTheSequence, holdsTextOfTheWriter, isASequenceMessage } from "./SequenceLines.mjs";

const STATEMENT_SEPARATOR = ";";

const COMMENT_PATTERN = /^%%/;

const CHARACTER_CODE_AT_THE_END = /[#&]\w+$/;

const isInsideQuotes = textBefore => textBefore.split("\"").length % 2 === 0;

const startsAStatementAfterAText = text => text === "" || isASequenceMessage(text) || endsAPartOfTheSequence(text);

function isTheEndOfTheStatement(statement, textAfter) {
  if (CHARACTER_CODE_AT_THE_END.test(statement) || isInsideQuotes(statement)) return false;
  if (!holdsTextOfTheWriter(statement.trim())) return true;
  const [nextPiece] = textAfter.split(STATEMENT_SEPARATOR);
  return startsAStatementAfterAText(nextPiece.trim());
}

export function splitIntoSequenceStatements({ text, number }) {
  if (COMMENT_PATTERN.test(text)) return [{ text, number }];

  const statements = [];
  let start = 0;
  for (let index = text.indexOf(STATEMENT_SEPARATOR); index !== -1; index = text.indexOf(STATEMENT_SEPARATOR, index + 1)) {
    if (!isTheEndOfTheStatement(text.slice(start, index), text.slice(index + 1))) continue;
    statements.push(text.slice(start, index));
    start = index + 1;
  }
  return [...statements, text.slice(start)].map(statement => ({ text: statement.trim(), number }));
}
