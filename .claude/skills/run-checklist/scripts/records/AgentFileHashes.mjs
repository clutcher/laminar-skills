import crypto from "node:crypto";
import { frontmatterLineCount, textWithoutFrontmatter } from "../text/MarkdownLines.mjs";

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
    .map((field) => frontmatterLines.find((line) => line.startsWith(`${field}:`)))
    .filter((line) => line !== undefined)
    .map((line) => `${line}\n`)
    .join("");
}
