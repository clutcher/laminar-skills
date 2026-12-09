import { execFileSync } from "node:child_process";
import fs from "node:fs";

const WRITE_TOOL = "Write";

export function changedLineNumbersOf({ hookInput, absolutePath, relativePath, repositoryRoot }) {
  const currentText = fs.readFileSync(absolutePath, "utf8");

  if (hookInput.tool_name === WRITE_TOOL) {
    return findLinesChangedSince(committedTextOf(repositoryRoot, relativePath), currentText);
  }

  return linesHoldingTheNewText(currentText, newTextsOf(hookInput.tool_input));
}

function newTextsOf(toolInput) {
  const edits = Array.isArray(toolInput.edits) ? toolInput.edits : [toolInput];

  return edits.map((edit) => edit.new_string).filter((newText) => typeof newText === "string" && newText !== "");
}

function linesHoldingTheNewText(currentText, newTexts) {
  const changedLines = new Set();

  for (const newText of newTexts) {
    for (let from = currentText.indexOf(newText); from !== -1; from = currentText.indexOf(newText, from + newText.length)) {
      const firstLine = lineNumberAt(currentText, from);
      const lastLine = lineNumberAt(currentText, from + newText.length - 1);

      for (let lineNumber = firstLine; lineNumber <= lastLine; lineNumber += 1) {
        changedLines.add(lineNumber);
      }
    }
  }

  return changedLines;
}

export function findLinesChangedSince(committedText, currentText) {
  const currentLines = currentText.split("\n");

  if (committedText === null) {
    return new Set(currentLines.map((line, index) => index + 1));
  }

  const committedLineCounts = new Map();
  committedText.split("\n").forEach((line) => committedLineCounts.set(line, (committedLineCounts.get(line) ?? 0) + 1));

  const changedLines = new Set();

  currentLines.forEach((line, index) => {
    const count = committedLineCounts.get(line) ?? 0;

    if (count === 0) {
      changedLines.add(index + 1);
    } else {
      committedLineCounts.set(line, count - 1);
    }
  });

  return changedLines;
}

function committedTextOf(repositoryRoot, relativePath) {
  try {
    return execFileSync("git", ["show", `HEAD:${relativePath}`], { cwd: repositoryRoot, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

function lineNumberAt(text, offset) {
  return text.slice(0, offset).split("\n").length;
}
