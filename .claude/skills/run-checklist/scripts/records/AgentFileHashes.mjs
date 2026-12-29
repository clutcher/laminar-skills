import crypto from "node:crypto";
import { frontmatterLineCount, textWithoutFrontmatter } from "../text/MarkdownLines.mjs";

const FIELD_LINE_PATTERN = /^[^ \t#-][^:]*:/;
const INDENTED_OR_LIST_ITEM_PATTERN = /^[ \t-]/;

export function agentFileHashesOf(agentFileText, behaviourFields) {
  if (agentFileText === null) {
    return { bodyHash: null, behaviourHash: null };
  }

  return {
    bodyHash: sha256Of(textWithoutFrontmatter(agentFileText)),
    behaviourHash: sha256Of(behaviourLinesOf(agentFileText, behaviourFields)),
  };
}

export function sha256Of(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

function behaviourLinesOf(agentFileText, behaviourFields) {
  const lines = agentFileText.split("\n");
  const frontmatterEnd = frontmatterLineCount(lines);
  const frontmatterLines = frontmatterEnd === 0 ? [] : lines.slice(1, frontmatterEnd - 1);

  return behaviourFields
    .flatMap((field) => findFieldBlock(frontmatterLines, field))
    .map((line) => `${line}\n`)
    .join("");
}

function findFieldBlock(frontmatterLines, field) {
  const fieldIndex = frontmatterLines.findIndex((line) => line.startsWith(`${field}:`));

  if (fieldIndex === -1) {
    return [];
  }

  const fieldBlock = [frontmatterLines[fieldIndex]];

  for (const line of frontmatterLines.slice(fieldIndex + 1)) {
    if (FIELD_LINE_PATTERN.test(line)) {
      break;
    }

    if (INDENTED_OR_LIST_ITEM_PATTERN.test(line)) {
      fieldBlock.push(line);
    }
  }

  return fieldBlock;
}
