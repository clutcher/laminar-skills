import { cutTheSlice, SliceBuilder } from "../slices/CodeSlice.mjs";
import { SourceRoots } from "../slices/SourceRoots.mjs";
import { ShapeFolderInnerAbstractions } from "./ShapeFolderInnerAbstractions.mjs";
import { numberLines } from "../../formats/SliceFormat.mjs";
import { readFileName, readFolderPath } from "../../../../files/paths.mjs";

const NO_REFERENCES = undefined;

const NO_DECLARATIONS = undefined;

const NO_DECISION_SEARCHES = undefined;

export class ShapeSlices {
  constructor(change, pathsAfterTheShape, applicationRoots, readFileLines) {
    const sourceRoots = new SourceRoots({
      applicationRoots,
      sourcePaths: pathsAfterTheShape,
      readFileLines,
      listFileNamesIn: folder => pathsAfterTheShape.filter(filePath => readFolderPath(filePath) === folder).map(readFileName),
    });
    this.moduleSlices = new SliceBuilder(change, readFileLines, applicationRoots, NO_REFERENCES, NO_DECLARATIONS, NO_DECISION_SEARCHES, sourceRoots);
    this.moduleSlices.folderInnerAbstractions = new ShapeFolderInnerAbstractions(change, pathsAfterTheShape);
  }

  buildModuleSlice(moduleAbstraction) {
    return this.moduleSlices.buildSlice(moduleAbstraction);
  }

  buildOwnLinesSlice(abstraction, renderedLines, typeHeadSections) {
    const { from, to } = abstraction.lines;
    return this.buildSliceOfTheLines(abstraction, numberLines(renderedLines.slice(from - 1, to), from), typeHeadSections);
  }

  buildSliceOfTheLines(abstraction, ownLines, typeHeadSections) {
    return addTheSections(cutTheSlice(abstraction, { ownLines }), typeHeadSections);
  }
}

export function addTheSections(slice, sections) {
  const added = sections.filter(section => section.lines.length);
  if (!added.length) return slice;
  const addedBytes = added.reduce((sum, section) => sum + section.lines.join("\n").length, 0);
  return { ...slice, sections: [...slice.sections, ...added], bytes: slice.bytes + addedBytes };
}
