import { BlockLines } from "../schemas/BlockLines.mjs";
import { isAContract, readContract } from "./ContractReader.mjs";
import { YamlParser } from "./YamlParser.mjs";

function readYamlBlock(block) {
  const { root, reasonByLineIndexMap } = new YamlParser(block.lines).parseDocument();
  if (!isAContract(root)) return new BlockLines(block).createReadingOfAnUnreadBlock("the block is no REST contract");

  const contract = readContract(block, root);
  for (const [index, reason] of reasonByLineIndexMap) contract.listLinesAsUnread(index, index, reason);
  return contract.createReading();
}

export const YAML_READER = Object.freeze({
  formWords: Object.freeze(["yaml", "yml", "openapi", "swagger"]),
  readBlock: readYamlBlock,
});
