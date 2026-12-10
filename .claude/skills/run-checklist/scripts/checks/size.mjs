import { DEFECT } from "../report/CheckReport.mjs";
import { linesOf, textWithoutFrontmatter } from "../text/MarkdownLines.mjs";

export const sizeCheck = {
  name: "size",
  classes: {
    "agent-body-too-large": DEFECT,
    "skill-file-too-long": DEFECT,
    "reference-file-too-long": DEFECT,
    "reference-file-without-contents": DEFECT,
    "skill-file-without-contents": DEFECT,
    "conventions-file-too-large": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const { scopes, limits, shipped } = config;
    const agentBodies = files.textFilesIn(scopes.agentBodies, shipped.notShipped);
    const skillFiles = files.textFilesIn(scopes.shortSkillFiles);
    const referenceFiles = files.textFilesIn(scopes.shortReferenceFiles);
    const conventionsFiles = files.textFilesIn(scopes.conventionsFiles);
    recorder.countFilesRead(agentBodies.length + skillFiles.length + referenceFiles.length);

    for (const file of agentBodies) {
      const bodyTokens = Math.round(Buffer.byteLength(textWithoutFrontmatter(file.text), "utf8") / limits.bytesPerToken);

      if (bodyTokens > limits.bodyTokens) {
        recorder.add(file.path, "agent-body-too-large", `the body holds about ${bodyTokens} tokens at ${limits.bytesPerToken} bytes per token, over ${limits.bodyTokens}`);
      }
    }

    for (const file of skillFiles) {
      const lines = linesOf(file.text);

      if (lines.length >= limits.codeStyleSkillLines) {
        recorder.add(file.path, "skill-file-too-long", `holds ${lines.length} lines; a skill file holds fewer than ${limits.codeStyleSkillLines}`);
      }

      if (lacksContentsLine(lines, limits.contentsLineWindow)) {
        recorder.add(file.path, "skill-file-without-contents", `holds sections and no Contents: line in its first ${limits.contentsLineWindow} lines`);
      }
    }

    for (const file of referenceFiles) {
      const lines = linesOf(file.text);

      if (lines.length > limits.codeStyleReferenceLines) {
        recorder.add(file.path, "reference-file-too-long", `holds ${lines.length} lines; a reference or conventions file holds ${limits.codeStyleReferenceLines} or fewer`);
      }

      if (lacksContentsLine(lines, limits.contentsLineWindow)) {
        recorder.add(file.path, "reference-file-without-contents", `holds sections and no Contents: line in its first ${limits.contentsLineWindow} lines`);
      }
    }

    for (const file of conventionsFiles) {
      if (file.text.length > limits.conventionsCharacters) {
        recorder.add(file.path, "conventions-file-too-large", `holds ${file.text.length} characters; the hook adds at most ${limits.conventionsCharacters}`);
      }
    }
  },
};

function lacksContentsLine(lines, contentsLineWindow) {
  const sectionCount = lines.filter((line) => line.startsWith("## ")).length;

  return sectionCount > 1 && !lines.slice(0, contentsLineWindow).some((line) => line.startsWith("Contents:"));
}
