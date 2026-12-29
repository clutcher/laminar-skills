import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

const repositoryRoot = path.resolve(here, "../../../../..");

export const EXTRACT_SCRIPTS_FOLDER = path.join(repositoryRoot, "plugins/laminar/skills/review/scripts/document/abstractions");

export const EVAL_DOCUMENTS_FOLDER = path.join(repositoryRoot, "plugins/laminar/evals/abstraction-review");

export const SAMPLE_SOURCE = "design.md";

export const EVAL_SOURCE = "document.md";

export const SAMPLE_LINES = Object.freeze([
  "---",
  'title: "Shop"',
  "---",
  "",
  "# Shop design",
  "",
  "<!-- a note for the writer -->",
  "",
  "## Services",
  "",
  "| Service | Owns |",
  "|---|---|",
  "| Order Service | orders |",
  "",
  "- **Place order:** creates the order.",
  "  - **Check cart:** checks each cart line.",
  "- **Cancel order:** cancels the order",
  "  and refunds the payment.",
  "",
  "> An order closes when every shipment is delivered.",
  "",
  "```mermaid",
  "flowchart LR",
  "```",
  "",
  "## Rules",
  "",
  "An order closes when every shipment is delivered.",
  "The Order Service sends the order closed event.",
]);

const holdsTheEvalDocument = entry => entry.isDirectory() && fs.existsSync(path.join(EVAL_DOCUMENTS_FOLDER, entry.name, EVAL_SOURCE));

export const listEvalCaseFolders = () =>
  fs.readdirSync(EVAL_DOCUMENTS_FOLDER, { withFileTypes: true }).filter(holdsTheEvalDocument).map(entry => entry.name).sort();

export const readEvalDocumentLines = caseFolder => fs.readFileSync(path.join(EVAL_DOCUMENTS_FOLDER, caseFolder, EVAL_SOURCE), "utf8").split("\n").slice(0, -1);

export const createPlace = (fromLine, toLine = fromLine, source = SAMPLE_SOURCE) => ({ source, fromLine, toLine });

export const createStatedText = (text, fromLine, toLine = fromLine, source = SAMPLE_SOURCE) => ({ text, place: createPlace(fromLine, toLine, source) });

export const createStatedTextOfTheLine = (text, fromLine, toLine = fromLine) => ({ text, fromLine, toLine });

export const createReadingAbstraction = (key, name, nameLine, overrides = {}) => ({ key, name: createStatedTextOfTheLine(name, nameLine), limits: [], ...overrides });

export const createReading = (abstractions, { origin = "list", relations = [], unread = [] } = {}) => ({ origin, abstractions, relations, unread });

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { createDocumentAbstractions } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractions.mjs"));

export function createAbstractionsOfTheReadings(lines, readings) {
  const outlineJson = new DocumentOutline(".", SAMPLE_SOURCE, [...lines]).createOutlineJson({ textGroups: [], blockReadings: [] });
  return createDocumentAbstractions(outlineJson, { readings, dropped: [] }, [...lines]);
}
