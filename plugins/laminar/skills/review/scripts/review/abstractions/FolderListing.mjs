export const FOLDER_LISTING_FILE = "folders.txt";

export const ListedWord = Object.freeze({ FOLDER: "folder", FILE: "file" });

const compareByPath = (left, right) => (left.path < right.path ? -1 : 1);

const createPathsOfTheWord = (word, paths) => [...new Set(paths)].map(path => ({ path, word }));

const formatLine = ({ word, path }) => `${word} ${path}`;

// The listing of the folders and files of a run, 1 line for each, so that a folder has a line a place can name.
export class FolderListing {
  constructor(folderPaths, filePaths) {
    const listedPaths = [...createPathsOfTheWord(ListedWord.FOLDER, folderPaths), ...createPathsOfTheWord(ListedWord.FILE, filePaths)].sort(compareByPath);
    this.lines = listedPaths.map(formatLine);
    this.lineNumberByLineMap = new Map(this.lines.map((line, index) => [line, index + 1]));
  }

  createPlace(word, path) {
    const line = this.lineNumberByLineMap.get(formatLine({ word, path }));
    return { source: FOLDER_LISTING_FILE, heading: path, fromLine: line, toLine: line };
  }

  createWord(word, path) {
    return { text: word, place: this.createPlace(word, path) };
  }
}
