import fs from "node:fs";
import path from "node:path";

export const REQUEST_SOURCE_FILE = "source/request.md";

const createTitleLines = title => {
  const oneLineTitle = String(title ?? "").replace(/\s+/g, " ").trim();
  return oneLineTitle === "" ? "" : `# ${oneLineTitle}\n\n`;
};

export function writeRequestTextAsSource(runFolder, text, title) {
  const sourcePath = path.join(runFolder, REQUEST_SOURCE_FILE);
  const body = text.replace(/\r\n/g, "\n");
  fs.mkdirSync(path.dirname(sourcePath), { recursive: true });
  fs.writeFileSync(sourcePath, `${createTitleLines(title)}${body.endsWith("\n") ? body : `${body}\n`}`);
  return sourcePath;
}
