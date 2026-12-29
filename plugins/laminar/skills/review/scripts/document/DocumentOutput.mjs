import path from "node:path";
import { writeJsonFile } from "../files/jsonFile.mjs";
import { ABSTRACTIONS_FILE_VERSION } from "../abstractions/Abstraction.mjs";
import { createAbstractionsFileFromJson } from "../enrichments/file/AbstractionsFileReading.mjs";
import { writeEachRuleAsAPlainDecisionOrUnderATitle } from "../abstractions/file/PlainDecisionOrTitle.mjs";
import { convertToIdSegment } from "../abstractions/AbstractionIds.mjs";
import { EnrichmentsFile } from "../enrichments/file/EnrichmentsFile.mjs";
import { DocumentOutline } from "./extract/DocumentOutline.mjs";
import { DOCUMENTS_FILE } from "./DocumentFiles.mjs";
import { listSectionsOfTheAbstractionsToJudge, listSectionsOfTheHeadingsToJudge } from "./DocumentSections.mjs";
import { DocumentForm } from "./DocumentSource.mjs";

const nameTheDocumentWithNoTitle = fileName => abstraction => (abstraction.enclosingAbstractionId === undefined && abstraction.name === ""
  ? { ...abstraction, name: fileName }
  : abstraction);

function listAbstractionsOfTheDocument(documentSource, document) {
  const segmentsOfTheDocument = documentSource.form === DocumentForm.FOLDER ? [convertToIdSegment(document.path)] : [];
  const outline = new DocumentOutline(documentSource.sourceRoot, document.path, document.lines, { segmentsOfTheDocument });
  const headingAbstractions = outline.listHeadingAbstractions();
  if (documentSource.form === DocumentForm.TEXT) return headingAbstractions;
  return headingAbstractions.map(nameTheDocumentWithNoTitle(path.posix.basename(document.path)));
}

const separateTheRuleOfTheHeading = ({ decision, ...abstraction }) => ({ abstraction, rule: decision === undefined ? undefined : { statements: [decision] } });

function createAbstractionsFileOfTheHeadings(documentSource) {
  const headings = documentSource.documents.flatMap(document => listAbstractionsOfTheDocument(documentSource, document));
  const { abstractions, decisions } = writeEachRuleAsAPlainDecisionOrUnderATitle(headings.map(separateTheRuleOfTheHeading), []);
  return createAbstractionsFileFromJson({
    version: ABSTRACTIONS_FILE_VERSION,
    sourceRoot: documentSource.sourceRoot,
    sources: documentSource.documents.map(document => ({ path: document.path, lineCount: document.lines.length })),
    abstractions,
    decisions,
    changes: [],
    relations: [],
  });
}

const countSectionsByDocument = (documents, sections) => documents.map(document => ({ path: document.path, sections: sections.filter(section => section.path === document.path).length }));

// The abstractions that the source states: those of a given file, or 1 for each heading of a document.
export function createAbstractionsOfTheDocuments(documentSource) {
  if (documentSource.form !== DocumentForm.ABSTRACTIONS) return { abstractionsFile: createAbstractionsFileOfTheHeadings(documentSource), enrichments: new EnrichmentsFile() };
  return { abstractionsFile: documentSource.abstractionsFile, enrichments: documentSource.enrichments };
}

function listSectionsToJudge({ form }, { abstractionsFile, enrichments }) {
  return form === DocumentForm.ABSTRACTIONS ? listSectionsOfTheAbstractionsToJudge(abstractionsFile, enrichments) : listSectionsOfTheHeadingsToJudge(abstractionsFile);
}

// Writes only what was read. The plan reads the documents again and makes the abstractions in memory.
export function writeDocumentsFile(runFolder, documentSource) {
  const { form, sourceRoot, documents, leftOut, folders, abstractionsPath } = documentSource;
  const sections = listSectionsToJudge(documentSource, createAbstractionsOfTheDocuments(documentSource));
  const documentsWithTheirSections = countSectionsByDocument(documents, sections);
  writeJsonFile(path.join(runFolder, DOCUMENTS_FILE), { form, sourceRoot, ...(abstractionsPath === undefined ? {} : { abstractionsPath }), documents: documentsWithTheirSections, leftOut, folders });
  return { documents: documentsWithTheirSections, sections: sections.length, leftOut: leftOut.length };
}
