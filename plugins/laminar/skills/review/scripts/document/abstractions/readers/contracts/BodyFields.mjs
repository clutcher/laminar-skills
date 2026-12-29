import { NodeKind } from "./FlowParser.mjs";
import { TYPE_OF_A_FIELD } from "./ContractBuilder.mjs";

const FIELD_REASON = "field of a body";

function addField(contract, owner, { key, value }, marks) {
  const field = contract.addPart(owner, { name: contract.createTextOfTheNode(key), reason: FIELD_REASON, ...marks });
  if (value === undefined) return;
  if (value.kind === NodeKind.SCALAR) contract.addLimit(field, contract.createTextOfTheNode(value), TYPE_OF_A_FIELD);
  else addBodyFields(contract, field, value);
}

export function addBodyFields(contract, owner, node, marks = {}) {
  contract.skipLinesOf(node);
  if (node.kind === NodeKind.MAPPING) {
    for (const entry of node.entries) addField(contract, owner, entry, marks);
    return;
  }
  for (const item of node.items) {
    if (item.kind === NodeKind.SCALAR) contract.addLimit(owner, contract.createTextOfTheNode(item), TYPE_OF_A_FIELD);
    else addBodyFields(contract, owner, item, marks);
  }
}
