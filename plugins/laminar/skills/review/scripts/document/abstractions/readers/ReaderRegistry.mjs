import { ReadingBuilder, UnreadReason } from "../reading/Reading.mjs";
import { CODE_READER } from "./code/CodeReader.mjs";
import { HTTP_READER } from "./contracts/HttpReader.mjs";
import { JSON_READER } from "./contracts/JsonReader.mjs";
import { YAML_READER } from "./contracts/YamlReader.mjs";
import { MERMAID_READER } from "./diagrams/MermaidReader.mjs";
import { PLANTUML_READER } from "./diagrams/PlantUmlReader.mjs";
import { GRAPHQL_READER } from "./schemas/GraphQLReader.mjs";
import { SQL_READER } from "./schemas/SqlReader.mjs";
import { FormWord, isAPlantUmlStart } from "../../extract/StatedParts.mjs";

export const READERS = Object.freeze([MERMAID_READER, PLANTUML_READER, GRAPHQL_READER, SQL_READER, HTTP_READER, JSON_READER, YAML_READER, CODE_READER]);

const findFormWord = ({ formWord, lines }) => {
  if (formWord) return formWord;
  const firstTextLine = lines.find(line => line.trim() !== "");
  return firstTextLine !== undefined && isAPlantUmlStart(firstTextLine) ? FormWord.PLANTUML : "";
};

function createReasonOfNoReader(formWord) {
  if (formWord === FormWord.PICTURE) return UnreadReason.PICTURE;
  if (formWord === "") return UnreadReason.NO_FORM_WORD;
  return `no reader for ${formWord}`;
}

function createReadingOfAnUnreadBlock({ lines, firstLine }, reason) {
  const builder = new ReadingBuilder();
  if (lines.length > 0) builder.addUnreadLines({ fromLine: firstLine, toLine: firstLine + lines.length - 1, reason });
  return builder.createReading();
}

export function readBlock(block, readers = READERS) {
  if (block.isUnclosed) return createReadingOfAnUnreadBlock(block, UnreadReason.UNCLOSED_BLOCK);
  const formWord = findFormWord(block);
  const reader = readers.find(candidate => candidate.formWords.includes(formWord));
  if (reader === undefined) return createReadingOfAnUnreadBlock(block, createReasonOfNoReader(formWord));
  try {
    return reader.readBlock({ ...block, formWord });
  } catch (error) {
    return createReadingOfAnUnreadBlock(block, error.message);
  }
}
