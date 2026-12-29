import { formatScaleWord } from "../groups/DocumentSection.mjs";
import { joinFilesystemPath } from "../../../files/paths.mjs";
import { GIVEN_INPUTS } from "./GivenInput.mjs";

const formatPlace = cited => `- ${cited.file}:${cited.line} · ${cited.text}`;

const formatToConfirmLine = question => (question.whatWouldConfirm ? [`To confirm: ${question.whatWouldConfirm}`] : []);

const formatQuestion = question => [
  `Question: ${question.number}`,
  `Abstraction: ${question.shownName} · ${formatScaleWord(question)}`,
  `Claim: ${question.summary ?? ""}`,
  `To consider: ${question.consider}`,
  ...formatToConfirmLine(question),
  "Places:",
  ...question.citedLines.filter(cited => cited.text).map(formatPlace),
].join("\n");

const formatDocumentLines = givenInput => (givenInput.word === GIVEN_INPUTS.FOLDER
  ? givenInput.documents.map(document => `Document: ${joinFilesystemPath(givenInput.target, document)}`)
  : []);

const formatInput = givenInput => [`Input: ${givenInput.word}`, `Root: ${givenInput.root}`, ...formatDocumentLines(givenInput)].join("\n");

export const buildQuestionFileText = (givenInput, questions) => `${[formatInput(givenInput), ...questions.map(formatQuestion)].join("\n\n")}\n`;
