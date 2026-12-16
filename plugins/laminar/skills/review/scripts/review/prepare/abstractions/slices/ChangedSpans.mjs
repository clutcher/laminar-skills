import { FILE_STATUS, holdsANonBlankLine } from "../../../../code/index.mjs";

export const hasChangesInSpan = (file, span) => file.status === FILE_STATUS.CREATED
  || file.hunks.some(hunk => holdsANonBlankLine(hunk.findAddedLinesWithin(span.from, span.to)) || holdsANonBlankLine(hunk.findRemovedLinesWithin(span.from, span.to)));
