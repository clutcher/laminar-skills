import path from "node:path";
import { stripSourceExtension } from "../../../../../inputs/source/drivers/LanguageRegistry.mjs";

const INDEX_FILE_PATTERN = /\/(?:index|__init__|mod)$/;

export const buildOpenedPath = (root, specifier) => {
  const joinedPath = path.posix.normalize(path.posix.join(root || ".", specifier));
  return stripSourceExtension(joinedPath === "." ? "" : joinedPath).replace(/\/+$/, "");
};

export const opensTheFile = (opening, filePath) => {
  const pathWithoutExtension = stripSourceExtension(filePath);
  return pathWithoutExtension === opening.opens
    || pathWithoutExtension.replace(INDEX_FILE_PATTERN, "") === opening.opens
    || filePath.startsWith(`${opening.opens}/`);
};

export const buildOpeningOfLine = (filePath, at, text, opens, names = []) => ({ kind: "declared", path: filePath, line: at + 1, text: String(text).trim(), opens, names });
