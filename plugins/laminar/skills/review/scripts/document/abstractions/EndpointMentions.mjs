import { listAnswerStatuses } from "./AnswerStatus.mjs";
import { listEndpointNames } from "../extract/EndpointName.mjs";
import { ReadingOrigin } from "./join/ThingJoin.mjs";
import { PartForm } from "../extract/StatedParts.mjs";
import { listCodeNames } from "../extract/text/TextBlocks.mjs";

const FORMS_THAT_NAME_AN_ENDPOINT_ANYWHERE = Object.freeze([PartForm.HEADING, PartForm.TABLE_ROW]);

const FORMS_OF_A_BLOCK = Object.freeze([PartForm.FENCED_BLOCK, PartForm.PICTURE]);

const URL_PATTERN = /https?:\/\/[^\s)>\]"'`|]+/;

const FORM_OF_A_HEADING = "heading";

const FORM_OF_A_MENTION = "endpoint";

const FORM_OF_A_URL = "url";

const URL_NOT_OPENED = "a URL is not opened";

const MESSAGE_NOUN_PATTERN = /\b(?:response|request)\b/gi;

const LABEL_OF_THE_ANSWER_PATTERN = /^\W*(answer|reply)(?:\s+(?:body|payload))?\W*$/i;

const REQUEST_PATTERN = /^request$/i;

const isABlock = ({ form }) => FORMS_OF_A_BLOCK.includes(form);

const createStatedText = (text, line) => ({ text, fromLine: line, toLine: line });

const listNumberedLines = (sourceLines, { place }) => sourceLines.slice(place.fromLine - 1, place.toLine).map((text, index) => ({ text, line: place.fromLine + index }));

function listEndpointsOfThePart(sourceLines, part) {
  const readNames = FORMS_THAT_NAME_AN_ENDPOINT_ANYWHERE.includes(part.form) ? listEndpointNames : text => listCodeNames(text).flatMap(listEndpointNames);
  return listNumberedLines(sourceLines, part).flatMap(({ text, line }) => readNames(text).map(name => ({ name, line })));
}

const createMention = ({ name, line }) => createStatedText(name, line);

function createReadingOfTheHeadings(sourceLines, statedParts) {
  const endpoints = statedParts.filter(({ form }) => form === PartForm.HEADING).flatMap(part => listEndpointsOfThePart(sourceLines, part));
  const abstractions = endpoints.map((endpoint, index) => ({ key: `endpoint-${index + 1}`, name: createMention(endpoint), limits: [], reason: "endpoint that a heading names" }));
  return { abstractions, relations: [], unread: [], form: FORM_OF_A_HEADING };
}

function createReadingOfTheMentions(sourceLines, statedParts) {
  const mentions = statedParts.filter(part => part.form !== PartForm.HEADING && !isABlock(part)).flatMap(part => listEndpointsOfThePart(sourceLines, part)).map(createMention);
  return { origin: ReadingOrigin.SENTENCE, abstractions: [], relations: [], unread: [], mentions, form: FORM_OF_A_MENTION };
}

function createReadingOfTheUrls(sourceLines, statedParts) {
  const lines = statedParts.filter(part => !isABlock(part)).flatMap(part => listNumberedLines(sourceLines, part)).filter(({ text }) => URL_PATTERN.test(text));
  const unread = lines.map(({ line }) => ({ fromLine: line, toLine: line, reason: URL_NOT_OPENED }));
  return { abstractions: [], relations: [], unread, form: FORM_OF_A_URL };
}

const holdsSomething = ({ abstractions, mentions = [], unread }) => abstractions.length + mentions.length + unread.length > 0;

export const createReadingsOfTheMentions = (sourceLines, statedParts) =>
  [createReadingOfTheHeadings, createReadingOfTheMentions, createReadingOfTheUrls].map(createReading => createReading(sourceLines, statedParts)).filter(holdsSomething);

function findOnlyEndpoint(endpoints) {
  const names = new Set(endpoints.map(({ name }) => name));
  return names.size === 1 ? endpoints.at(-1) : undefined;
}

function findOnlyStatus({ text, line }) {
  const statuses = listAnswerStatuses(text);
  return statuses.length === 1 ? createStatedText(statuses[0], line) : undefined;
}

const findNameOfTheMessage = text => LABEL_OF_THE_ANSWER_PATTERN.exec(text)?.[1] ?? text.match(MESSAGE_NOUN_PATTERN)?.at(-1);

function findPartOfTheEndpoint(sourceLines, partAbove) {
  const lines = listNumberedLines(sourceLines, partAbove).reverse();
  const lineOfTheStatus = lines.find(({ text }) => listAnswerStatuses(text).length > 0);
  if (lineOfTheStatus !== undefined) return findOnlyStatus(lineOfTheStatus);

  const messageNames = lines.map(({ text, line }) => ({ text: findNameOfTheMessage(text), line }));
  const nearestName = messageNames.find(({ text }) => text !== undefined);
  return nearestName === undefined || REQUEST_PATTERN.test(nearestName.text) ? undefined : createStatedText(nearestName.text, nearestName.line);
}

export function findOwnerOfTheBody(sourceLines, statedParts, bodyPart, readBlockOfThePart) {
  const partsAbove = statedParts.slice(0, statedParts.indexOf(bodyPart));
  const partAbove = partsAbove.at(-1);
  if (partAbove === undefined) return undefined;
  if (partAbove.form === PartForm.FENCED_BLOCK) return findOwnerInTheBlockAbove(readBlockOfThePart(partAbove));
  if (isABlock(partAbove)) return undefined;

  const headingIndex = partsAbove.findLastIndex(({ form }) => form === PartForm.HEADING);
  const partsUnderTheHeading = partsAbove.slice(Math.max(headingIndex, 0));
  const endpointsAbove = listEndpointsOfThePart(sourceLines, partAbove);
  const endpointsUnderTheHeading = partsUnderTheHeading.flatMap(part => (isABlock(part) ? listEndpointsOfTheReading(readBlockOfThePart(part)) : listEndpointsOfThePart(sourceLines, part)));
  const endpoint = findOnlyEndpoint(endpointsAbove.length > 0 ? endpointsAbove : endpointsUnderTheHeading);
  return endpoint === undefined ? undefined : { endpoint, part: findPartOfTheEndpoint(sourceLines, partAbove) };
}

const isAnEndpointOfARequest = ({ name, enclosingKey }) => enclosingKey === undefined && listEndpointNames(name.text).length > 0;

const listEndpointsOfTheReading = ({ abstractions }) => abstractions.filter(isAnEndpointOfARequest).map(({ name }) => ({ name: name.text, line: name.fromLine }));

function findOwnerInTheBlockAbove(reading) {
  const endpoint = findOnlyEndpoint(listEndpointsOfTheReading(reading));
  const holdsABody = reading.abstractions.some(({ isABodyField }) => isABodyField);
  return endpoint === undefined || holdsABody ? undefined : { endpoint };
}
