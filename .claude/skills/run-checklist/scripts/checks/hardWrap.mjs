import { DEFECT } from "../report/CheckReport.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { LineKind, lineKindsOf, linesOf } from "../text/MarkdownLines.mjs";

const WRAPPED_LINE_CLASSES_BY_PREVIOUS_KIND = {
  [LineKind.PROSE]: "hard-wrapped-paragraph",
  [LineKind.LIST_ITEM]: "wrapped-list-item",
};

const WRAP_MESSAGES_BY_CLASS = {
  "hard-wrapped-paragraph": "continues the paragraph of the line before it; write 1 line per paragraph",
  "wrapped-list-item": "continues the list item of the line before it; write 1 line per list item",
};

export const hardWrapCheck = {
  name: "hard-wrap",
  classes: { "hard-wrapped-paragraph": DEFECT, "wrapped-list-item": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const shippedFiles = files.textFilesIn([...config.shipped.prose, ...config.scopes.evalReadmes], config.shipped.notShipped);
    const maintainerFiles = files.textFilesWithIgnoredMaintainerFilesIn(config.scopes.hardWrapMaintainer, config.scopes.hardWrapMaintainerLeftOut);
    let fileCount = 0;

    for (const file of newMarkdownFilesIn(shippedFiles, maintainerFiles)) {
      fileCount += 1;

      const lineKinds = lineKindsOf(linesOf(file.text));

      lineKinds.forEach((kind, index) => {
        const wrapClass = WRAPPED_LINE_CLASSES_BY_PREVIOUS_KIND[kind];

        if (wrapClass && lineKinds[index + 1] === LineKind.PROSE) {
          recorder.add(placeOf(file.path, index + 2), wrapClass, WRAP_MESSAGES_BY_CLASS[wrapClass]);
        }
      });
    }

    recorder.countFilesRead(fileCount);
  },
};

function* newMarkdownFilesIn(...fileLists) {
  const seenPaths = new Set();

  for (const files of fileLists) {
    for (const file of files) {
      if (file.path.endsWith(".md") && !seenPaths.has(file.path)) {
        seenPaths.add(file.path);
        yield file;
      }
    }
  }
}
