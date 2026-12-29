import path from "node:path";
import { MARKS_OF_CODE_AND_BOLD_PATTERN } from "../../../../abstractions/NameMarks.mjs";
import { ABSTRACTION_KINDS, CHANGE_KINDS, CHANGE_MODES, PUBLIC_CHANGE_KINDS, Scale } from "../../../../code/index.mjs";
import { listSectionsOfTheAbstractionsToJudge, listSectionsOfTheHeadingsToJudge } from "../../../../document/DocumentSections.mjs";
import { DocumentForm } from "../../../../document/DocumentSource.mjs";
import { numberLines } from "../../formats/SliceFormat.mjs";
import { RANK_OF_A_DOCUMENT_ITEM } from "../../../abstractions/ReviewedAbstractions.mjs";
import { cutTheSlice, SliceBuilder } from "../slices/CodeSlice.mjs";
import { ShapeFolderInnerAbstractions } from "../shape/ShapeFolderInnerAbstractions.mjs";

const NAME_OF_A_TEXT_WITH_NO_NAME = "the text of the request";

const REASON_A_FOLDER_HAS_NO_ROOT = "the folder holds documents";

const LEAST_INNER_ABSTRACTIONS_OF_A_JUDGED_FOLDER = 2;


const VISIBILITY_OF_A_DOCUMENT_ITEM = "EXPOSED";

const LEADING_NUMBER_PATTERN = /^(?:\d+(?:\.\d+)*[.)]|\d+(?:\.\d+)+)\s+/;


const NO_SOURCE_ROOT = Object.freeze({ findSourceRootOf: () => "" });

const A_CHANGE_THAT_READS_NO_REPOSITORY = Object.freeze({ mode: CHANGE_MODES.SHAPE, repository: null, files: [] });

export const readAsName = heading => heading.replace(MARKS_OF_CODE_AND_BOLD_PATTERN, "").replace(LEADING_NUMBER_PATTERN, "").trim();

const createAbstraction = fields => ({
  changeKind: CHANGE_KINDS.CREATED,
  publicChangeKind: PUBLIC_CHANGE_KINDS.CREATED,
  visibility: VISIBILITY_OF_A_DOCUMENT_ITEM,
  boundaryRank: RANK_OF_A_DOCUMENT_ITEM,
  isTest: false,
  enclosingTypeName: null,
  usedIn: "",
  lines: null,
  referenceLines: [],
  measures: {},
  facts: {},
  comments: [],
  module: null,
  openConstructs: null,
  sameDecisionAt: [],
  occurrences: [],
  innerAbstractions: [],
  ...fields,
});

const listPathsOfTheFolders = folders => folders.flatMap(folder => folder.innerAbstractions).filter(innerAbstraction => !innerAbstraction.endsWith("/"));

export class DocumentSectionAbstractions {
  constructor(abstractionsFile, enrichments, documents, readFileLines) {
    this.abstractionsFile = abstractionsFile;
    this.enrichments = enrichments;
    this.documents = documents;
    this.readFileLines = readFileLines;
    this.folderSlices = new SliceBuilder(A_CHANGE_THAT_READS_NO_REPOSITORY, readFileLines, [], undefined, undefined, undefined, NO_SOURCE_ROOT);
    this.folderSlices.folderInnerAbstractions = new ShapeFolderInnerAbstractions(A_CHANGE_THAT_READS_NO_REPOSITORY, listPathsOfTheFolders(documents.folders));
  }

  buildReviewAbstractions() {
    const sections = this.listSections().map(section => this.buildTheSection(section));
    const folders = this.documents.folders
      .filter(folder => folder.innerAbstractions.length >= LEAST_INNER_ABSTRACTIONS_OF_A_JUDGED_FOLDER)
      .map(folder => this.buildTheFolder(folder));
    const abstractions = [...sections, ...folders].map((abstraction, index) => ({ ...abstraction, id: `A${index + 1}` }));
    const documentPaths = this.documents.documents.map(document => document.path);
    return {
      mode: CHANGE_MODES.DOCUMENT,
      modeReason: this.describeTheSource(documentPaths),
      target: this.documents.sourceRoot,
      documents: documentPaths,
      excluded: [],
      counts: this.countTheAbstractions(abstractions),
      notParsed: [],
      leftOutFiles: [],
      abstractions,
      abstractionsOfTheChange: abstractions.filter(abstraction => abstraction.lines).map(abstraction => ({ path: abstraction.path, ...abstraction.lines, scale: abstraction.scale, displayName: abstraction.displayName })),
      changedLines: Object.fromEntries(documentPaths.map(documentPath => [documentPath, { lines: [[1, this.readFileLines(documentPath).length]], removedAfter: [], added: true }])),
      dependencies: { identity: "", files: [] },
      chainGroups: [],
      parameterRelations: [],
      coreOperations: [],
      entryBoundaries: [],
      boundaryPaths: [],
      publicChangeKinds: { kindBase: null, renames: [], applications: [], folders: folders.map(folder => ({ path: folder.path, kind: folder.publicChangeKind })), files: [] },
      methodsWithNoBody: [],
      constantsWithNoValue: [],
      constantsNotRead: [],
    };
  }

  listSections() {
    return this.documents.form === DocumentForm.ABSTRACTIONS
      ? listSectionsOfTheAbstractionsToJudge(this.abstractionsFile, this.enrichments)
      : listSectionsOfTheHeadingsToJudge(this.abstractionsFile);
  }

  describeTheSource(documentPaths) {
    return `the ${this.documents.form} ${documentPaths.join(", ")}`;
  }

  countTheAbstractions(abstractions) {
    const byScale = Object.fromEntries(Scale.ALL.map(scale => [scale.name, abstractions.filter(abstraction => abstraction.scale === scale.name).length]));
    return { files: this.documents.documents.length, hunks: 0, abstractions: abstractions.length, byScale };
  }

  buildTheSection({ path: documentPath, name, from, to, spans }) {
    const abstraction = createAbstraction({
      scale: Scale.CLASS.name,
      kind: ABSTRACTION_KINDS.DOCUMENT_SECTION,
      name: readAsName(name),
      displayName: readAsName(name) || NAME_OF_A_TEXT_WITH_NO_NAME,
      path: documentPath,
      lines: { from, to },
    });
    return { ...abstraction, slice: cutTheSlice(abstraction, { ownLines: this.numberTheLinesOfTheSpans(documentPath, spans) }) };
  }

  numberTheLinesOfTheSpans(documentPath, spans) {
    let shownPath = documentPath;
    return spans.flatMap(span => {
      const numbered = numberLines(this.readFileLines(span.source).slice(span.from - 1, span.to), span.from);
      if (span.source === shownPath) return numbered;
      shownPath = span.source;
      return [`in ${span.source}:`, ...numbered];
    });
  }

  buildTheFolder({ path: folderPath }) {
    const displayName = folderPath || path.basename(this.documents.sourceRoot);
    const abstraction = createAbstraction({
      scale: Scale.MODULE.name,
      name: displayName,
      displayName,
      path: folderPath,
      module: { root: "", isRoot: false, reason: REASON_A_FOLDER_HAS_NO_ROOT },
    });
    return { ...abstraction, slice: this.folderSlices.buildSlice(abstraction) };
  }
}
