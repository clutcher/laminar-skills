import fs from "node:fs";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EnrichmentsFile } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/file/EnrichmentsFile.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

const repositoryRoot = path.resolve(here, "../../../../..");

const GARDEN_SHOP_DOCUMENT_PATH = path.join(repositoryRoot, "plugins/laminar/evals/abstraction-review/arch-spine-of-a-garden-shop/document.md");

const GARDEN_SHOP_ABSTRACTIONS_PATH = path.join(here, "fixtures/garden-shop-delivery-and-events.abstractions.json");

export const ABSTRACTIONS_SCRIPTS_FOLDER = path.join(repositoryRoot, "plugins/laminar/skills/review/scripts/abstractions");

export const REVIEW_DOCUMENT_SCRIPTS_FOLDER = path.join(repositoryRoot, "plugins/laminar/skills/review/scripts/document");

export const ABSTRACTIONS_FILE_STEP_PATH = path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/abstractions-file/AbstractionsFileStep.mjs");

export const GARDEN_SHOP_FOLDER = path.dirname(GARDEN_SHOP_DOCUMENT_PATH);

export const DOCUMENT_SOURCE = "document.md";

export const readGardenShopAbstractionsJson = () => JSON.parse(fs.readFileSync(GARDEN_SHOP_ABSTRACTIONS_PATH, "utf8"));

export const readGardenShopSourceTextByPathMap = () => new Map([[DOCUMENT_SOURCE, fs.readFileSync(GARDEN_SHOP_DOCUMENT_PATH, "utf8").split("\n")]]);

export const listRecords = abstractionsFile => new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions();

export const createPlace = (fromLine, toLine = fromLine, heading = "Delivery Service") => ({ source: DOCUMENT_SOURCE, heading, fromLine, toLine });

export const createStatedText = (text, place = createPlace(57)) => ({ text, place });

export const MARKS_OF_A_HEADING = Object.freeze({ naming: { namesTheSubject: true }, body: { availability: "must be opened" } });

export const createAbstraction = overrides => ({
  id: "design:/get-delivery-slots",
  name: "Get delivery slots",
  namePlace: createPlace(57),
  limits: [],
  places: [createPlace(57)],
  ...overrides,
});

export function createRelation(overrides) {
  const { place = createPlace(68, 68, "Events"), text = "the Order Service sends this event when the payment of an order is captured", around, ...relation } = overrides ?? {};
  return {
    kind: "calls",
    fromId: "design:/order-service",
    toId: "design:/order-shipped",
    statement: { text, place },
    ...(around === undefined ? {} : { surroundingBlocks: around }),
    ...relation,
  };
}

export const createChange = (abstractionId, kind, statement, overrides) => ({
  abstractionId,
  kind,
  ...(statement === undefined ? {} : { statements: [statement] }),
  ...overrides,
});

export function withTheEnrichments(abstractionsFile, ...enrichments) {
  const enrichmentsFile = new EnrichmentsFile();
  enrichments.forEach(enrichment => enrichmentsFile.addEnrichment(enrichment));
  return { ...abstractionsFile, enrichments: enrichmentsFile };
}

const leaveOutTheDecision = ({ decision, decisionLabel, ...abstraction }) => abstraction;

const createDecisionUnderTheTitle = ({ id, decision, decisionLabel }) => ({ titleAbstractionId: id, ...(decisionLabel === undefined ? {} : { label: decisionLabel }), statements: [decision] });

export const createAbstractionsFile = (abstractions, relations = [], changes = []) => ({
  version: 5,
  sourceRoot: ".",
  sources: [{ path: DOCUMENT_SOURCE, lineCount: 127 }],
  abstractions: abstractions.map(leaveOutTheDecision),
  decisions: abstractions.filter(abstraction => abstraction.decision !== undefined).map(createDecisionUnderTheTitle),
  changes,
  relations,
});
