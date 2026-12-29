import fs from "node:fs";

export const WORDS_HEADER = ["Word", "Identifier form", "Meaning", "Source", "Retires", "Allowed senses", "Status"];
export const PAIRS_HEADER = ["First", "Second", "Why they stay apart"];
export const BOOK_ROW_MEANING = "See the slice entry.";
export const OWN_SOURCE = "the review's own";
export const SCOPE_SCRIPTS = "scripts";
export const SCOPE_PROSE = "prose";
export const TAG_OUTSIDE_THE_BOOK_SENSE = "outside the book's sense";
export const TAG_IN_WHOLE_SCOPES = "in whole scopes";
export const NAME_TAG_BOOK_SENSE = "book sense";
export const NAME_TAG_JAVASCRIPT = "JavaScript";

const BOOK_SOURCE = /^book: (.+)$/;
const IN_FORCE = "in force";
const RULING_PENDING = /^ruling pending: (.+)$/;
const RENAME_RELEASE = /^(?:reword in the rename release|rename release)(?:: (.+))?$/;
const RETIRED = /^retired \d{4}-\d{2}-\d{2}: .+$/;
const COMPOUNDS_TAG = /^compounds (.+)$/;
const COMPOUND_SEPARATOR = " and ";
const WHOLE_TAG = /^whole (.+)$/;
const NONE = "—";
const LIST_SEPARATOR = "; ";
const TAGGED_ITEM = /^(.*?)\s*\[([^\]]+)\]$/;
const SENSE_QUALIFIED_ITEM = /^(.*?)\s*\(for [^)]+\)$/;
const IDENTIFIER_ITEM = /^`[^`]+`$/;
const KNOWN_TAGS = new Set([SCOPE_SCRIPTS, SCOPE_PROSE, TAG_OUTSIDE_THE_BOOK_SENSE, TAG_IN_WHOLE_SCOPES]);
const KNOWN_NAME_TAGS = new Set([NAME_TAG_BOOK_SENSE, NAME_TAG_JAVASCRIPT]);

export function readVocabulary(vocabularyFile) {
  const lines = fs.readFileSync(vocabularyFile, "utf8").split("\n");
  const wordsTable = tableAfterHeader(lines, WORDS_HEADER);
  const pairsTable = tableAfterHeader(lines, PAIRS_HEADER);
  const rows = wordsTable.map(rowOf);

  return {
    rows,
    pairs: pairsTable.map(({ cells, lineNumber }) => ({ first: cells[0], second: cells[1], lineNumber })),
    tableProblems: [
      ...(wordsTable.found ? [] : [{ lineNumber: 1, problem: `no table with the header | ${WORDS_HEADER.join(" | ")} |` }]),
      ...(pairsTable.found ? [] : [{ lineNumber: 1, problem: `no table with the header | ${PAIRS_HEADER.join(" | ")} |` }]),
      ...duplicateWordProblemsOf(rows),
      ...pairWidthProblemsOf(pairsTable),
    ],
  };
}

export function retiredItemsOf(rows) {
  return rows.flatMap((row) => row.retired.map((item) => ({ ...item, row })));
}

export function retiredScriptListsOf(rows) {
  const everyScriptItem = retiredItemsOf(rows).filter((item) => item.scopes.includes(SCOPE_SCRIPTS) && !item.senseQualified && !item.identifier);
  const scriptItems = everyScriptItem.filter((item) => !item.inWholeScopes);
  const singleWords = scriptItems.filter((item) => !item.phrase.includes(" "));

  const allowedNames = rows.flatMap((row) => row.allowedSenses.filter((sense) => sense.isName));
  const allowedNamesTagged = (nameTag) => [...new Set(allowedNames.filter((sense) => sense.nameTag === nameTag).map((sense) => sense.phrase))];

  return {
    bookSenseNames: allowedNamesTagged(NAME_TAG_BOOK_SENSE),
    javaScriptNames: allowedNamesTagged(NAME_TAG_JAVASCRIPT),
    everywhere: singleWords.filter((item) => !item.outsideTheBookSense).map((item) => item.phrase),
    outsideTheBookSense: singleWords.filter((item) => item.outsideTheBookSense).map((item) => item.phrase),
    wordPairs: scriptItems.filter((item) => item.phrase.includes(" ")).map((item) => item.phrase),
    inWholeScopes: everyScriptItem.filter((item) => item.inWholeScopes).map((item) => item.phrase),
  };
}

function tableAfterHeader(lines, header) {
  const headerLine = `| ${header.join(" | ")} |`;
  const headerIndex = lines.findIndex((line) => line.trim() === headerLine);
  const table = [];
  table.found = headerIndex !== -1;

  if (!table.found) {
    return table;
  }

  for (let index = headerIndex + 2; index < lines.length && lines[index].trim().startsWith("|"); index += 1) {
    table.push({ cells: cellsOf(lines[index]), lineNumber: index + 1 });
  }

  return table;
}

// A row of the words that stands after the pairs header is read as a pair and its word goes unchecked, so a pair of another width is a problem.
function pairWidthProblemsOf(pairsTable) {
  return pairsTable
    .filter(({ cells }) => cells.length !== PAIRS_HEADER.length)
    .map(({ cells, lineNumber }) => ({ lineNumber, problem: `a pair holds ${cells.length} cells, not ${PAIRS_HEADER.length}; a row of the words stands under ## Words` }));
}

function cellsOf(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split(" | ").map((cell) => cell.trim());
}

function rowOf({ cells, lineNumber }) {
  const problems = [];

  if (cells.length !== WORDS_HEADER.length) {
    problems.push(`holds ${cells.length} cells, not ${WORDS_HEADER.length}`);
    return { words: [], lineNumber, problems, retired: [], allowedSenses: [], source: null, status: null };
  }

  const [wordCell, identifierCell, meaning, sourceCell, retiresCell, allowedCell, statusCell] = cells;
  const words = listOf(wordCell, ", ");
  const source = sourceOf(sourceCell, problems);
  const status = statusOf(statusCell, problems);

  if (words.length === 0) {
    problems.push("names no word");
  }

  if (identifierCell !== NONE && !listOf(identifierCell, ", ").every((name) => IDENTIFIER_ITEM.test(name))) {
    problems.push("the identifier form is neither — nor a list of names in backticks");
  }

  if (source?.kind === "book" && (meaning === "" || meaning === NONE)) {
    problems.push(`a row from the book gives its meaning as "${BOOK_ROW_MEANING}" or, where the slice entry holds no definition, in 1 sentence`);
  }

  if (source?.kind === "own" && (meaning === "" || meaning === NONE)) {
    problems.push("a row of the review's own states its meaning");
  }

  return { words, identifierForm: identifierCell, meaning, source, status, retired: retiredOf(retiresCell, problems), allowedSenses: allowedSensesOf(allowedCell, problems), lineNumber, problems };
}

function sourceOf(sourceCell, problems) {
  if (sourceCell === OWN_SOURCE) {
    return { kind: "own" };
  }

  const bookSource = sourceCell.match(BOOK_SOURCE);

  if (bookSource) {
    return { kind: "book", headings: listOf(bookSource[1], LIST_SEPARATOR) };
  }

  problems.push(`the source is neither "book: <slice heading>" nor "${OWN_SOURCE}"`);
  return null;
}

function statusOf(statusCell, problems) {
  if (statusCell === IN_FORCE) {
    return { inForce: true };
  }

  const pending = statusCell.match(RULING_PENDING);

  if (pending) {
    return { inForce: false, question: pending[1] };
  }

  if (RENAME_RELEASE.test(statusCell)) {
    return { inForce: false, awaitsTheRenameRelease: true };
  }

  if (RETIRED.test(statusCell)) {
    return { inForce: false, retired: true };
  }

  problems.push(`the status is neither "${IN_FORCE}", "ruling pending: <the question>", "rename release", "reword in the rename release" nor "retired <date>: <reason>"`);
  return null;
}

function retiredOf(retiresCell, problems) {
  return listOf(retiresCell, LIST_SEPARATOR).map((itemText) => {
    if (IDENTIFIER_ITEM.test(itemText)) {
      return { phrase: itemText.slice(1, -1), identifier: true, senseQualified: false, scopes: [SCOPE_SCRIPTS], outsideTheBookSense: false, inWholeScopes: false, compounds: [], wholeCompound: null };
    }

    const tagged = itemText.match(TAGGED_ITEM);
    const tags = tagged ? tagged[2].split(",").map((tag) => tag.trim()) : [SCOPE_SCRIPTS, SCOPE_PROSE];
    const untagged = tagged ? tagged[1] : itemText;
    const senseQualified = untagged.match(SENSE_QUALIFIED_ITEM);
    const compoundsTag = tags.map((tag) => tag.match(COMPOUNDS_TAG)).find(Boolean);
    const wholeTag = tags.map((tag) => tag.match(WHOLE_TAG)).find(Boolean);
    const unknownTags = tags.filter((tag) => !KNOWN_TAGS.has(tag) && !COMPOUNDS_TAG.test(tag) && !WHOLE_TAG.test(tag));

    if (unknownTags.length > 0) {
      problems.push(`the retired item "${itemText}" holds the unknown tag ${unknownTags.join(", ")}`);
    }

    const scopes = tags.filter((tag) => tag === SCOPE_SCRIPTS || tag === SCOPE_PROSE);

    return {
      phrase: (senseQualified ? senseQualified[1] : untagged).trim(),
      identifier: false,
      senseQualified: Boolean(senseQualified),
      scopes: scopes.length > 0 ? scopes : [SCOPE_SCRIPTS, SCOPE_PROSE],
      outsideTheBookSense: tags.includes(TAG_OUTSIDE_THE_BOOK_SENSE),
      inWholeScopes: tags.includes(TAG_IN_WHOLE_SCOPES),
      compounds: compoundsTag ? compoundsTag[1].split(COMPOUND_SEPARATOR).map((compound) => compound.trim()) : [],
      wholeCompound: wholeTag ? wholeTag[1].trim() : null,
    };
  });
}

function allowedSensesOf(allowedCell, problems) {
  return listOf(allowedCell, LIST_SEPARATOR).map((itemText) => {
    const tagged = itemText.match(TAGGED_ITEM);
    const text = tagged ? tagged[1] : itemText;
    const isName = IDENTIFIER_ITEM.test(text);
    const nameTag = tagged ? tagged[2].trim() : null;

    if (nameTag && (!isName || !KNOWN_NAME_TAGS.has(nameTag))) {
      problems.push(`the allowed sense "${itemText}" holds a tag other than [${NAME_TAG_BOOK_SENSE}] or [${NAME_TAG_JAVASCRIPT}] on a name in backticks`);
    }

    return { phrase: isName ? text.slice(1, -1) : text, isName, nameTag };
  });
}

function duplicateWordProblemsOf(rows) {
  const firstLinesByWord = new Map();
  const problems = [];

  for (const row of rows) {
    for (const word of row.words) {
      const key = word.toLowerCase();

      if (firstLinesByWord.has(key)) {
        problems.push({ lineNumber: row.lineNumber, problem: `the word "${word}" already has the row on line ${firstLinesByWord.get(key)}` });
      } else {
        firstLinesByWord.set(key, row.lineNumber);
      }
    }
  }

  return problems;
}

function listOf(cell, separator) {
  return cell === NONE || cell === "" ? [] : cell.split(separator).map((item) => item.trim()).filter(Boolean);
}
