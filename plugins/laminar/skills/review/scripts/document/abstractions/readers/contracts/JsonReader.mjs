import { BlockLines } from "../schemas/BlockLines.mjs";
import { addBodyFields } from "./BodyFields.mjs";
import { ContractBuilder } from "./ContractBuilder.mjs";
import { isAContract, readContract } from "./ContractReader.mjs";
import { FlowParser, NodeKind } from "./FlowParser.mjs";

const NO_ENDPOINT_ABOVE = "the block is no REST contract, and the text above it names no 1 endpoint that it belongs to";

function readBodyOfTheEndpoint(block, root, { endpoint, part }) {
  const contract = new ContractBuilder(block);
  const owner = contract.addOwner({ key: endpoint.name, relationKey: endpoint.name, name: { text: endpoint.name, fromLine: endpoint.line, toLine: endpoint.line }, reason: "endpoint of the body below it" });
  if (part === undefined) {
    addBodyFields(contract, owner, root, { isABodyField: true });
    return contract.createReading();
  }
  const partOfTheEndpoint = contract.addPart(owner, { name: part, isAPartOfTheForm: true, isNamedByAStandard: true, reason: "part of an endpoint that the text above the body names" });
  addBodyFields(contract, partOfTheEndpoint, root);
  return contract.createReading();
}

function readJsonBlock(block) {
  const root = new FlowParser(block.lines.join("\n")).parseWholeText();
  if (isAContract(root)) return readContract(block, root).createReading();
  if (block.ownerOfTheBody === undefined || root.kind === NodeKind.SCALAR) return new BlockLines(block).createReadingOfAnUnreadBlock(NO_ENDPOINT_ABOVE);
  return readBodyOfTheEndpoint(block, root, block.ownerOfTheBody);
}

export const JSON_READER = Object.freeze({
  formWords: Object.freeze(["json", "jsonc", "json5"]),
  readBlock: readJsonBlock,
});
