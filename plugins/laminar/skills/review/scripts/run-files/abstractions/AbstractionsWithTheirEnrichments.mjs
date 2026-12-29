import path from "node:path";
import { ABSTRACTIONS_FILE } from "../../abstractions/Abstraction.mjs";
import { readAbstractionsFile, readAbstractionsFileOfTheRun } from "../../enrichments/file/AbstractionsFileReading.mjs";
import { AbstractionsAskedByFailure } from "./AbstractionsAskedByFailure.mjs";
import { readEnrichmentsBeside, readEnrichmentsOfTheRunFolder, stopOnEnrichmentsThatDoNotFitTheFile } from "../../enrichments/declarations/SourceEnrichments.mjs";
import { readSourceTextByPathMap } from "../sources/SourceTexts.mjs";
import { isARunOnCode } from "../RunFactsForm.mjs";
import { readRunFactsIfPresent } from "../RunFactsFile.mjs";

function fitTheEnrichmentsToTheFile(abstractionsFile, enrichments, addedDeclarations) {
  stopOnEnrichmentsThatDoNotFitTheFile(enrichments, abstractionsFile, addedDeclarations);
  return { ...abstractionsFile, enrichments };
}

export const asksTheCodeByFailure = runFacts => runFacts?.isAskedByFailure === true && isARunOnCode(runFacts);

export const readAbstractionsAskedByFailure = runFolder => {
  const abstractionsFile = readAbstractionsFileOfTheRun(path.join(runFolder, ABSTRACTIONS_FILE));
  return new AbstractionsAskedByFailure(abstractionsFile, readSourceTextByPathMap(runFolder, abstractionsFile));
};

const keepWhatIsAboutTheAsked = (enrichments, { abstractions, decisions }) => {
  const askedIds = new Set([...abstractions, ...decisions].map(({ id }) => id));
  return enrichments.createFileWithTheChanged(enrichment => (enrichment.target === undefined || enrichment.target.ids.every(id => askedIds.has(id)) ? enrichment : undefined));
};

export function readAbstractionsWithTheirEnrichments(runFolder, addedDeclarations) {
  const enrichments = readEnrichmentsOfTheRunFolder(runFolder, addedDeclarations);
  if (!asksTheCodeByFailure(readRunFactsIfPresent(runFolder))) return fitTheEnrichmentsToTheFile(readAbstractionsFileOfTheRun(path.join(runFolder, ABSTRACTIONS_FILE)), enrichments, addedDeclarations);

  const askedFile = readAbstractionsAskedByFailure(runFolder).createAbstractionsFile();
  return fitTheEnrichmentsToTheFile(askedFile, keepWhatIsAboutTheAsked(enrichments, askedFile), addedDeclarations);
}

export function readGivenAbstractionsWithTheirEnrichments(abstractionsPath) {
  return fitTheEnrichmentsToTheFile(readAbstractionsFile(abstractionsPath), readEnrichmentsBeside(abstractionsPath));
}
