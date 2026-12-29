const FILE_NAMED_IN_A_TEXT = /[^\s"]*\/((?:given-files|code-under-review)\/[\w.-]+\.md)/g;

const ANY_FILE = "<file>";

const RUN_FOLDER_MARK = "<run>";

const CHANGED_LINES_LINE = /^Changed lines: /;

// The number of a place stands at the start of a line, alone or after a path. Each other number is code or a count.
const PLACE_NUMBER_AT_THE_START = /^(\s*)\d+(?:-\d+)?(?=:)/;

const PLACE_NUMBER_AFTER_A_PATH = /^((?:- )?(?:[^:`"'(){}]* · )?[\w@$./-]+\.\w+):\d+(?:-\d+)?(?=:|\s|$)/;

// The numbers of the changed lines move with the code above them, and their count stays, so more or fewer changed lines still differ.
const maskThePlaceNumbers = line => (CHANGED_LINES_LINE.test(line)
  ? line.replace(/\d+/g, "#")
  : line.replace(PLACE_NUMBER_AT_THE_START, "$1#").replace(PLACE_NUMBER_AFTER_A_PATH, "$1:#"));

const maskTheItemId = (line, id) => line.replace(new RegExp(`^### ${id}\\b`), "###").replace(new RegExp(`^${id}\\.`), ".");

const formatWithoutTheRun = (text, { runFolder, id }) => text
  .replace(FILE_NAMED_IN_A_TEXT, ANY_FILE)
  .replaceAll(runFolder, RUN_FOLDER_MARK)
  .split("\n")
  .map(line => maskThePlaceNumbers(maskTheItemId(line, id)))
  .join("\n");

// What the judge of an item reads in this run: the ids of its checks, its file and each file that this one names, without what only this run or a line above changes. null where a file is missing.
export function readTextThatTheJudgeReads(runFolder, item) {
  const texts = item.readTexts();
  return texts === undefined ? null : JSON.stringify([item.checkIds, ...texts.map(text => formatWithoutTheRun(text, { runFolder, id: item.id }))]);
}
