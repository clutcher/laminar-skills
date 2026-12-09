import { DEFECT } from "../report/CheckReport.mjs";
import { placeOf } from "../text/LineSearch.mjs";

const NUMBERED_CITATION_PATTERNS = [
  /\b(?:chapter|ch\.?)\s?\d+(?:[:.]\d+)?\b/gi,
  /\bS\d+\.\d+\b/g,
];

export const citationsCheck = {
  name: "citations",
  classes: { "numbered-book-citation": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const proseFiles = files.textFilesIn(config.shipped.prose, config.shipped.notShipped);
    recorder.countFilesRead(proseFiles.length);

    for (const file of proseFiles) {
      file.text.split("\n").forEach((line, index) => {
        for (const citation of numberedCitationsOf(line)) {
          recorder.add(placeOf(file.path, index + 1), "numbered-book-citation", `"${citation}" names the book by a number; name the chapter or the section by its title`);
        }
      });
    }
  },
};

function numberedCitationsOf(line) {
  return NUMBERED_CITATION_PATTERNS.flatMap((pattern) => [...line.matchAll(pattern)].map((match) => match[0]));
}
