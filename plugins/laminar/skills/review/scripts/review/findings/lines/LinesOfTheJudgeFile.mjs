import { FILE_LIST_SECTIONS, readListedText, findPlaceOfSliceLine, restoreListedFileFromTheSourceRoot } from "../../prepare/formats/SliceFormat.mjs";

const THE_SLICE_FENCE = "```";

const SECTION_HEAD_PATTERN = /^--- (\S+)/;

const PATH_LINE_PATTERN = /^path: (\S.*)$/;

const findNamedPath = line => {
  const named = PATH_LINE_PATTERN.exec(line);
  return named ? named[1].trim() : "";
};

const readPlaceByLineMap = (judgeFileLines, abstractionPath, sourceRoot) => {
  const placeByLineMap = new Map();
  let isInTheSlice = false;
  let fileOfTheSlice = abstractionPath;
  let sectionName = "";
  judgeFileLines.forEach((line, at) => {
    if (line.startsWith(THE_SLICE_FENCE)) { isInTheSlice = !isInTheSlice; return; }
    if (!isInTheSlice) { fileOfTheSlice = findNamedPath(line) || fileOfTheSlice; return; }
    const head = SECTION_HEAD_PATTERN.exec(line);
    if (head) { sectionName = head[1]; return; }
    if (FILE_LIST_SECTIONS.has(sectionName)) { if (line.trim()) placeByLineMap.set(at + 1, { file: restoreListedFileFromTheSourceRoot(sectionName, readListedText(line), sourceRoot), line: 0 }); return; }
    const place = findPlaceOfSliceLine(fileOfTheSlice, line);
    if (place) placeByLineMap.set(at + 1, { file: place.file, line: place.line });
  });
  return placeByLineMap;
};

// A judge may name a line by its number in the file that it was given. The place of the code on that line repairs it.
export class LinesOfTheJudgeFile {
  constructor(readTheJudgeFile, abstractionPath, sourceRoot) {
    this.readPlaces = () => readPlaceByLineMap(readTheJudgeFile().split(/\r?\n/), abstractionPath, sourceRoot);
  }

  findPlace(line) {
    this.placeByLineMap ??= this.readPlaces();
    return this.placeByLineMap.get(Number(line)) || null;
  }
}

export const NO_LINES_OF_A_JUDGE_FILE = new LinesOfTheJudgeFile(() => "");
