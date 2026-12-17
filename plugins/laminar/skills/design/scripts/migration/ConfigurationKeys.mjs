import path from "node:path";
import { splitNameWords } from "../../../review/scripts/code/index.mjs";
import { isATableExtension, isADocumentFile } from "../model/SourceLanguages.mjs";
import { listDeclaredKeys } from "./DeclaredKeys.mjs";

const CONFIG_EXTENSIONS = new Set([".yml", ".yaml", ".properties", ".toml", ".ini", ".cfg", ".json", ".jsonc", ".json5", ".xml", ".env", ".conf"]);

const PATH_MARK = ".";

const KEBAB_MARK = "-";

const ENVIRONMENT_NAME = /(?<![\w$])[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+(?![\w$])/g;

const DECLARED_TYPE = /\b(?:class|record|interface|object)\s+([A-Za-z_$][\w$]*)/g;

const escapeTheText = text => text.replace(/[$.*+?^()[\]{}|\\-]/g, "\\$&");

const readExtension = file => path.posix.extname(file).toLowerCase();

export const isAConfigurationFile = file => CONFIG_EXTENSIONS.has(readExtension(file));

const readComparedKey = key => key.replace(/[-_]/g, "").toLowerCase();

export const isTheSameKey = (key, otherKey) => readComparedKey(key) === readComparedKey(otherKey);

const readLastPiece = key => key.slice(key.lastIndexOf(PATH_MARK) + 1);

const readCamelName = piece => splitNameWords(piece).map((word, at) => (at === 0 ? word : `${word[0].toUpperCase()}${word.slice(1)}`)).join("");

// A command line gives a key after -D in Java, after -P in Gradle and Maven, and after -- in Spring Boot.
const START_OF_A_KEY = "(?:(?<![\\w$.-])|(?<=(?<![\\w$-])(?:-D|-P|--)))";

const createDottedKeyPattern = key => new RegExp(`${START_OF_A_KEY}${key.split(/[-_]/).map(escapeTheText).join("[-_]?")}(?![\\w$-])`, "i");

const createLastPiecePattern = lastPiece => new RegExp(`(?<![\\w$.-])${escapeTheText(lastPiece)}(?![\\w$-])`);

const holdsTheEnvironmentForm = (line, key) => [...line.matchAll(ENVIRONMENT_NAME)].some(match => isTheSameKey(match[0], key.replaceAll(PATH_MARK, "")));

class ConfigurationKey {
  constructor(currentTree, key) {
    this.currentTree = currentTree;
    this.key = key;
    this.lastPiece = readLastPiece(key);
    this.camelName = readCamelName(this.lastPiece);
    this.snakeName = this.lastPiece.replaceAll(KEBAB_MARK, "_");
    this.dottedPattern = createDottedKeyPattern(key);
    this.textOfFileMap = new Map([...currentTree.readFileTexts(currentTree.listFilesThatCanHoldAKey())].filter(([, text]) => typeof text === "string"));
    this.lastPiecePattern = this.lastPiece.includes(KEBAB_MARK) && !this.isLastPieceOfAnotherKey() ? createLastPiecePattern(this.lastPiece) : null;
  }

  isLastPieceOfAnotherKey() {
    return [...this.textOfFileMap].some(([file, text]) => isAConfigurationFile(file) && text.includes(this.lastPiece)
      && listDeclaredKeys(file, text).some(({ key }) => isTheSameKey(readLastPiece(key), this.lastPiece) && !isTheSameKey(key, this.key)));
  }

  listDeclaringLines(file, text) {
    return text.includes(this.lastPiece) || text.includes(this.camelName) || text.includes(this.snakeName) ? listDeclaredKeys(file, text).filter(({ key }) => isTheSameKey(key, this.key)).map(({ lineNumber }) => lineNumber) : [];
  }

  listLinesThatHoldTheWholeKey(file, text) {
    const declaringLines = new Set(this.listDeclaringLines(file, text));
    return text.split("\n").flatMap((line, at) => (declaringLines.has(at + 1) || this.dottedPattern.test(line) || holdsTheEnvironmentForm(line, this.key) ? [at + 1] : []));
  }

  listLinesThatHoldTheKey(file, text) {
    const lastPieceLines = this.lastPiecePattern && (isAConfigurationFile(file) || isADocumentFile(file) || isATableExtension(file)) ? this.listLinesThatMatch(text, this.lastPiecePattern) : [];
    return [...new Set([...this.listLinesThatHoldTheWholeKey(file, text), ...lastPieceLines])];
  }

  isABindingFile(file, text) {
    if (!isATableExtension(file)) return false;

    const pieces = this.key.split(PATH_MARK);
    return pieces.slice(1).some((unused, at) => {
      const prefix = pieces.slice(0, at + 1).join(PATH_MARK);
      const boundNames = pieces.slice(at + 1).map(readCamelName);
      return new RegExp(`["'\`]${escapeTheText(prefix)}["'\`]`).test(text) && boundNames.every(name => new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(text));
    });
  }

  listLinesThatMatch(text, pattern) {
    return text.split("\n").flatMap((line, at) => (pattern.test(line) ? [at + 1] : []));
  }

  listBindingPlaces() {
    const fieldPattern = new RegExp(`(?<![\\w$])${this.camelName}(?![\\w$])`);
    const capitalName = `${this.camelName[0].toUpperCase()}${this.camelName.slice(1)}`;
    const readPattern = new RegExp(`\\.\\s*(?:${this.camelName}|(?:get|is|set|with)${capitalName})(?![\\w$])`);
    return [...this.textOfFileMap].filter(([file, text]) => this.isABindingFile(file, text)).flatMap(([bindingFile, bindingText]) => {
      const typeNames = [...bindingText.matchAll(DECLARED_TYPE)].map(match => match[1]);
      const readerPlaces = [...this.textOfFileMap]
        .filter(([file, text]) => file !== bindingFile && isATableExtension(file) && typeNames.some(typeName => new RegExp(`(?<![\\w$])${escapeTheText(typeName)}(?![\\w$])`).test(text)))
        .map(([file, text]) => ({ file, lineNumbers: this.listLinesThatMatch(text, readPattern) }));
      return [{ file: bindingFile, lineNumbers: this.listLinesThatMatch(bindingText, fieldPattern) }, ...readerPlaces];
    });
  }

  listPlaces() {
    const keyPlaces = [...this.textOfFileMap]
      .map(([file, text]) => ({ file, lineNumbers: this.listLinesThatHoldTheKey(file, text) }));
    return [...keyPlaces, ...this.listBindingPlaces()].filter(({ lineNumbers }) => lineNumbers.length);
  }

  listDeclaringFiles() {
    return [...this.textOfFileMap].filter(([file, text]) => isAConfigurationFile(file) && this.listLinesThatHoldTheKey(file, text).length).map(([file]) => file);
  }

  standsWholeInAFile() {
    return [...this.textOfFileMap].some(([file, text]) => !isADocumentFile(file) && this.listLinesThatHoldTheWholeKey(file, text).length > 0);
  }
}

export const listPlacesOfTheKey = (currentTree, key) => new ConfigurationKey(currentTree, key).listPlaces();

export const listFilesThatDeclareTheKey = (currentTree, key) => new ConfigurationKey(currentTree, key).listDeclaringFiles();

export const standsInTheTree = (currentTree, key) => new ConfigurationKey(currentTree, key).standsWholeInAFile();
