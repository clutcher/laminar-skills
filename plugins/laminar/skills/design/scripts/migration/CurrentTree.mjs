import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { isAText, readTypeNames } from "../model/DesignModel.mjs";
import { isAReadExtension } from "../model/SourceLanguages.mjs";
import { splitAtTopLevelCommas } from "../model/TypeArguments.mjs";

// Folders that hold installed packages or build output in the common stacks (npm, Maven, Gradle, most bundlers), never the source a rename changes.
const FOLDERS_OF_NO_SOURCE = new Set(["node_modules", "target", "build", "dist"]);

// The hidden files and folders that set the configuration of an application or run it in the common hosts: environment files, CI pipelines and deployment folders.
const HIDDEN_CONFIGURATION_NAME = /^\.(?:env|github|gitlab|circleci|azure|devcontainer|docker|helm|config|mvn|travis|drone)/;

const LARGEST_SOURCE_BYTES = 1024 * 1024;

const LARGEST_GIT_OUTPUT_BYTES = 1024 * 1024 * 1024;

const NO_TEXT_MARK = "\0";

// A line that brings a name of another file into scope: import in Java, Kotlin, Scala, Swift, JavaScript, TypeScript and Python, from in Python, use in Rust and PHP.
const IMPORT_LINE = /^\s*(?:import|from|use)\s/;

const MODULE_IMPORT = /^\s*(?:[\w$,\s*{}]*\}\s*from|export\s.*\sfrom)\s*["']|\b(?:require|import)\s*\(\s*["'`]/;

const FOLDER_IMPORT = /^\s*import\s+(?:static\s+)?([\w$.]+)\.\*\s*;?\s*$/;

const TREE_LINE = /^\S+ (\S+) \S+ +(\S+)\t([\s\S]*)$/;

const BLOB = "blob";

export class CurrentTreeStop extends Error {}

const isAWordIn = (text, word) => new RegExp(`(^|[^\\w$])${word.replace(/[$]/g, "\\$")}([^\\w$]|$)`).test(text);

const isAnImport = line => IMPORT_LINE.test(line) || MODULE_IMPORT.test(line);

const LARGEST_TYPE_PARAMETER_DEPTH = 3;

const createTypeParameterContentPattern = depth => {
  const flat = "=>|[^<>;]";
  if (depth === 0) return `(?:${flat})*`;
  return `(?:${flat}|<${createTypeParameterContentPattern(depth - 1)}>)*`;
};

const TYPE_PARAMETERS = `<${createTypeParameterContentPattern(LARGEST_TYPE_PARAMETER_DEPTH)}>`;

// The start of each parameter list of a method by its name, up to its opening parenthesis: a call or a declaration, name(a, b) or name<T>(a, b), in every language the scripts read; and a JavaScript or TypeScript function assigned to the name, as a const or a class property, name = (a: A): R =>, name = async (a) =>, name = function (a), or name = a =>. The groups tell the form: 1 direct, 2 function, 3 arrow, 4 the single parameter of an arrow with no parentheses.
const createParameterListStartsPattern = escapedName => {
  const nameStart = `(?:^|[^\\w$])${escapedName}`;
  const assignedStart = `${nameStart}\\s*(?::[^=;(){}]*)?=\\s*(?:async\\s+)?`;
  const direct = `${nameStart}\\s*(?:${TYPE_PARAMETERS}\\s*)?\\(`;
  const functionForm = `${assignedStart}function\\s*\\*?\\s*(?:[\\w$]+\\s*)?(?:${TYPE_PARAMETERS}\\s*)?\\(`;
  const arrow = `${assignedStart}(?:${TYPE_PARAMETERS}\\s*)?\\(`;
  const single = `${assignedStart}([\\w$]+)\\s*=>`;
  return new RegExp(`(${direct})|(${functionForm})|(${arrow})|${single}`, "gd");
};

const QUOTES = new Set(["\"", "'", "`"]);

// The index after the string that starts at the quote; a quote of 1 line ends at its line, because a stray apostrophe in a comment must not swallow the code after it.
const findEndOfTheString = (text, quoteAt) => {
  const quote = text[quoteAt];
  for (let at = quoteAt + 1; at < text.length; at += 1) {
    if (text[at] === "\\") at += 1;
    else if (text[at] === quote) return at + 1;
    else if (text[at] === "\n" && quote !== "`") return at;
  }
  return text.length;
};

// The index of the parenthesis that closes the one at openAt, with parentheses of annotations and decorators counted and strings skipped, such as @Value("${a.b}") or @Pattern(regexp = "[)]"); -1 where a statement ends first or the text ends.
const findClosingParenthesis = (text, openAt) => {
  let depth = 0;
  let at = openAt;
  while (at < text.length) {
    const character = text[at];
    if (QUOTES.has(character)) {
      at = findEndOfTheString(text, at);
      continue;
    }
    if (character === ";") return -1;
    if (character === "(") depth += 1;
    else if (character === ")") {
      depth -= 1;
      if (depth === 0) return at;
    }
    at += 1;
  }
  return -1;
};

const ARROW_AFTER_THE_PARAMETERS = /^\s*(?::[^;{}]*?)?=>/;

// The words before a method name that declare it and name no type it returns: the modifiers and the declaring words of the common stacks.
const DECLARING_WORDS = new Set(["public", "private", "protected", "internal", "static", "final", "abstract", "override", "open", "suspend", "default", "synchronized", "native", "export", "declare", "readonly", "async", "fun", "function", "def", "const", "let", "var", "val", "get", "set", "operator", "inline", "infix", "tailrec", "external", "sealed", "virtual", "extern"]);

// The words before a method name that make its line a statement that calls it, not its declaration.
const CALLING_WORDS = new Set(["return", "new", "await", "throw", "yield", "else", "case", "do", "typeof", "instanceof", "in", "of", "not", "and", "or", "is", "as"]);

// The last name before the method name on its line, such as Money, List<Money> or Money[] in Java.
const LAST_NAME_BEFORE = /(?:^|\s)([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:<[^()]*>)?(?:\[\])*\??)$/;

// The return type after the parameter list: ": Money" in TypeScript and Kotlin, "-> Money" in Python.
const RETURN_TYPE_AFTER = /^\s*(?::|->)\s*([\s\S]+?)\s*:?\s*$/;

const END_OF_THE_DECLARATION = /[{;=\n]/;

const readTextAfterTheParameters = (text, parameterListEnd) => {
  const afterStart = text[parameterListEnd] === ")" ? parameterListEnd + 1 : parameterListEnd;
  const afterText = text.slice(afterStart);
  const end = afterText.search(END_OF_THE_DECLARATION);
  return end < 0 ? afterText : afterText.slice(0, end);
};

// The return type that the declaration of a method states, read from the start of its line to its opening brace; null where the line is a call, or a declaration that states no return type, such as an expression body in Kotlin.
const readDeclaredReturnType = (text, nameStart, parameterListEnd) => {
  const lineStart = text.lastIndexOf("\n", nameStart - 1) + 1;
  const textBefore = text.slice(lineStart, nameStart).trimEnd();
  const lastNameBefore = textBefore === "" ? "" : LAST_NAME_BEFORE.exec(textBefore)?.[1];
  if (lastNameBefore === undefined || CALLING_WORDS.has(lastNameBefore)) return null;
  if (lastNameBefore !== "" && !DECLARING_WORDS.has(lastNameBefore)) return lastNameBefore;

  return RETURN_TYPE_AFTER.exec(readTextAfterTheParameters(text, parameterListEnd))?.[1] ?? null;
};

const splitTheParameterTexts = parameterText => splitAtTopLevelCommas(parameterText).map(text => text.trim()).filter(Boolean);

const holdsTheParameters = (parameterText, parameters) => splitTheParameterTexts(parameterText).length === parameters.length && parameters.every(parameter => isAWordIn(parameterText, parameter.name));

// A file writes a nested type Rental.Period as Period after its import, so a dotted name is compared by its last piece, which both forms hold.
const readComparedTypeNames = typeText => readTypeNames(typeText).map(typeName => typeName.split(".").pop());

const holdsTheTypeNames = (text, typeText) => readComparedTypeNames(typeText).every(typeName => isAWordIn(text, typeName));

// A parameter of the model with no type is compared by nothing, so only the count and the stated types decide.
const holdsTheParameterTypes = (parameterText, parameters) => {
  const parameterTexts = splitTheParameterTexts(parameterText);
  return parameterTexts.length === parameters.length && parameters.every((parameter, at) => holdsTheTypeNames(parameterTexts[at], parameter.type));
};

const RECEIVER_OF_A_PYTHON_METHOD = /^\s*(?:self|cls)\s*(?:,|$)/;

const readParametersACallerPasses = (file, parameterText) => (/\.pyi?$/.test(file) ? parameterText.replace(RECEIVER_OF_A_PYTHON_METHOD, "") : parameterText);

const readNameOfTheFile = file => path.posix.basename(file).replace(/\.[^.]*$/, "");

const readFileWithoutExtension = file => file.replace(/\.[^./]*$/, "");

// The source sets of the Maven and Gradle layout, which every JVM language shares: a class of src/test/java and 1 of src/main/java in the same folders share a package.
const SOURCE_SET = /(^|\/)src\/[\w-]+\/(java|kotlin|scala|groovy)\//;

export const readPackageFolder = file => path.posix.dirname(file).replace(SOURCE_SET, "$1src/*/$2/");

// The path an import names before the class name, as com.example.billing in Java or ../billing in a script.
const QUALIFIED_IMPORT = /([\w$./@-]+?)[./]([A-Za-z_$][\w$]*)\b/g;

// An import line names the class of classFile where its relative path resolves to that file, or its qualifier ends in the folders of that file.
const importsTheClassOfTheFile = (line, importingFile, className, classFile) => {
  const classFolderNames = path.posix.dirname(classFile).split("/");
  for (const match of line.matchAll(QUALIFIED_IMPORT)) {
    if (match[2] !== className) continue;
    const qualifier = match[1].replace(/^["'`]/, "");
    if (qualifier.startsWith(".")) {
      if (path.posix.join(path.posix.dirname(importingFile), qualifier, className) === readFileWithoutExtension(classFile)) return true;
      continue;
    }
    const qualifierNames = qualifier.split(/[./]/).filter(Boolean);
    if (qualifierNames.length && qualifierNames.every((name, at) => classFolderNames[classFolderNames.length - qualifierNames.length + at] === name)) return true;
  }
  return false;
};

const importsTheFolder = (line, folder) => {
  const importedNames = FOLDER_IMPORT.exec(line)?.[1].split(".") ?? [];
  const folderNames = folder.split("/");
  return importedNames.length > 0 && importedNames.every((name, at) => folderNames[folderNames.length - importedNames.length + at] === name);
};

const isASourcePath = file => !file.split("/").some(isNoSourceName);

const isAHiddenCodeFile = file => isAReadExtension(file) && !isASourcePath(file) && !file.split("/").some(name => FOLDERS_OF_NO_SOURCE.has(name));

const readSourceText = text => (text !== null && !text.includes(NO_TEXT_MARK) ? text : null);

const runGit = (repositoryRoot, words, input = undefined) => {
  const run = spawnSync("git", ["-C", repositoryRoot, ...words], { input, maxBuffer: LARGEST_GIT_OUTPUT_BYTES });
  if (run.status !== 0) throw new CurrentTreeStop(`current tree: git ${words[0]} failed in ${repositoryRoot}: ${String(run.stderr || run.error?.message || "").trim()}`);
  return run.stdout;
};

const listWorkingTreeFiles = (repositoryRoot, folder, isSkipped) => fs.readdirSync(path.join(repositoryRoot, folder), { withFileTypes: true }).flatMap(entry => {
  const entryFile = folder ? `${folder}/${entry.name}` : entry.name;
  if (isSkipped(entry.name)) return [];
  if (entry.isDirectory()) return fs.existsSync(path.join(repositoryRoot, entryFile, ".git")) ? [] : listWorkingTreeFiles(repositoryRoot, entryFile, isSkipped);
  return entry.isFile() ? [entryFile] : [];
});

const isNoSourceName = name => name.startsWith(".") || FOLDERS_OF_NO_SOURCE.has(name);

const isNoConfigurationName = name => isNoSourceName(name) && !HIDDEN_CONFIGURATION_NAME.test(name);

class WorkingTreeSource {
  constructor(repositoryRoot) {
    this.repositoryRoot = repositoryRoot;
    this.label = repositoryRoot;
  }

  listSourceFiles() {
    return listWorkingTreeFiles(this.repositoryRoot, "", isNoSourceName);
  }

  listHiddenCodeFiles() {
    return [];
  }

  listFilesThatCanHoldAKey() {
    return listWorkingTreeFiles(this.repositoryRoot, "", isNoConfigurationName);
  }

  holdsTheFile(file) {
    const filePath = path.join(this.repositoryRoot, file);
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  }

  holdsThePath(treePath) {
    return fs.existsSync(path.join(this.repositoryRoot, treePath));
  }

  listFilesUnder(folder) {
    const folderPath = path.join(this.repositoryRoot, folder);
    if (!fs.existsSync(folderPath) || !fs.statSync(folderPath).isDirectory()) return [];
    return listWorkingTreeFiles(this.repositoryRoot, folder.replace(/\/+$/, ""), () => false);
  }

  readFileText(file) {
    if (!this.holdsTheFile(file) || fs.statSync(path.join(this.repositoryRoot, file)).size > LARGEST_SOURCE_BYTES) return null;
    return fs.readFileSync(path.join(this.repositoryRoot, file), "utf8");
  }

  readFileTexts(files) {
    return new Map(files.map(file => [file, this.readFileText(file)]));
  }
}

const readTreeBlobs = (repositoryRoot, commit) => runGit(repositoryRoot, ["ls-tree", "-r", "-l", "-z", commit]).toString("utf8").split("\0").filter(Boolean).flatMap(line => {
  const blob = TREE_LINE.exec(line);
  return blob && blob[1] === BLOB ? [{ file: blob[3], size: Number(blob[2]) }] : [];
});

// Reads every given file of the commit in 1 git call, because a search for a word reads the whole tree.
const readBlobTexts = (repositoryRoot, commit, files) => {
  const textOfFileMap = new Map();
  if (!files.length) return textOfFileMap;

  const output = runGit(repositoryRoot, ["cat-file", "--batch"], files.map(file => `${commit}:${file}\n`).join(""));
  let at = 0;
  for (const file of files) {
    const headEnd = output.indexOf(10, at);
    const head = output.subarray(at, headEnd).toString("utf8").split(" ");
    if (head[1] !== BLOB) {
      textOfFileMap.set(file, null);
      at = headEnd + 1;
      continue;
    }
    const size = Number(head[2]);
    textOfFileMap.set(file, output.subarray(headEnd + 1, headEnd + 1 + size).toString("utf8"));
    at = headEnd + 1 + size + 1;
  }
  return textOfFileMap;
};

class CommitSource {
  constructor(repositoryRoot, commit) {
    this.repositoryRoot = repositoryRoot;
    this.commit = runGit(repositoryRoot, ["rev-parse", "--verify", `${commit}^{commit}`]).toString("utf8").trim();
    this.label = `${repositoryRoot} at the commit ${this.commit}`;
    this.sizeOfFileMap = new Map(readTreeBlobs(repositoryRoot, this.commit).map(({ file, size }) => [file, size]));
  }

  listSourceFiles() {
    return [...this.sizeOfFileMap.keys()].filter(isASourcePath);
  }

  listHiddenCodeFiles() {
    return [...this.sizeOfFileMap.keys()].filter(isAHiddenCodeFile);
  }

  listFilesThatCanHoldAKey() {
    return [...this.sizeOfFileMap.keys()].filter(file => !file.split("/").some(isNoConfigurationName));
  }

  holdsTheFile(file) {
    return this.sizeOfFileMap.has(path.posix.normalize(file));
  }

  holdsThePath(treePath) {
    const normalized = path.posix.normalize(treePath).replace(/\/+$/, "");
    return this.holdsTheFile(normalized) || this.listFilesUnder(normalized).length > 0;
  }

  listFilesUnder(folder) {
    const folderPrefix = `${path.posix.normalize(folder).replace(/\/+$/, "")}/`;
    return [...this.sizeOfFileMap.keys()].filter(file => file.startsWith(folderPrefix));
  }

  readFileTexts(files) {
    const readable = files.filter(file => (this.sizeOfFileMap.get(path.posix.normalize(file)) ?? Infinity) <= LARGEST_SOURCE_BYTES);
    const textOfFileMap = readBlobTexts(this.repositoryRoot, this.commit, readable.map(file => path.posix.normalize(file)));
    return new Map(files.map(file => [file, textOfFileMap.get(path.posix.normalize(file)) ?? null]));
  }

  readFileText(file) {
    return this.readFileTexts([file]).get(file);
  }
}

class CurrentTree {
  constructor(source) {
    this.source = source;
    this.files = source.listSourceFiles();
    this.textOfFileMap = new Map();
    this.isEveryFileRead = false;
  }

  describe() {
    return this.source.label;
  }

  listSourceFiles() {
    return [...this.files];
  }

  listFilesThatCanHoldAKey() {
    return this.source.listFilesThatCanHoldAKey();
  }

  holdsTheFile(file) {
    return this.source.holdsTheFile(file);
  }

  holdsThePath(treePath) {
    return this.source.holdsThePath(treePath);
  }

  listFilesUnder(folder) {
    return this.source.listFilesUnder(folder);
  }

  readFileText(file) {
    if (!this.textOfFileMap.has(file)) this.textOfFileMap.set(file, readSourceText(this.source.readFileText(file)));
    return this.textOfFileMap.get(file);
  }

  readFileTexts(files) {
    const unreadFiles = files.filter(file => !this.textOfFileMap.has(file));
    for (const [file, text] of this.source.readFileTexts(unreadFiles)) this.textOfFileMap.set(file, readSourceText(text));
    return new Map(files.map(file => [file, this.textOfFileMap.get(file)]));
  }

  readEveryFileText() {
    if (this.isEveryFileRead) return;

    const unreadFiles = this.files.filter(file => !this.textOfFileMap.has(file));
    for (const [file, text] of this.source.readFileTexts(unreadFiles)) this.textOfFileMap.set(file, readSourceText(text));
    this.isEveryFileRead = true;
  }

  holdsTheWord(file, word) {
    const text = this.readFileText(file);
    return text !== null && isAWordIn(text, word);
  }

  listFilesThatHoldEveryWord(words) {
    this.readEveryFileText();
    return this.files.filter(file => words.every(word => this.holdsTheWord(file, word)));
  }

  // Each call or declaration of the method in the file, with its parameter text and the return type its declaration states.
  listSignatureTextsOf(file, methodName) {
    const text = this.readFileText(file);
    if (text === null) return [];
    const parameterListStarts = createParameterListStartsPattern(methodName.replace(/[$]/g, "\\$"));
    return [...text.matchAll(parameterListStarts)].flatMap(match => {
      const nameStart = text.startsWith(methodName, match.index) ? match.index : match.index + 1;
      if (match[4] !== undefined) return [{ parameterText: match[4], returnTypeText: readDeclaredReturnType(text, nameStart, match.indices[4][1]) }];

      const openAt = match.index + match[0].length - 1;
      const closeAt = findClosingParenthesis(text, openAt);
      if (closeAt < 0) return [];
      if (match[3] !== undefined && !ARROW_AFTER_THE_PARAMETERS.test(text.slice(closeAt + 1))) return [];

      return [{ parameterText: text.slice(openAt + 1, closeAt), returnTypeText: readDeclaredReturnType(text, nameStart, closeAt) }];
    });
  }

  listParameterTextsOf(file, methodName) {
    return this.listSignatureTextsOf(file, methodName).map(signatureText => signatureText.parameterText);
  }

  // A method with no result, or one whose declarations in the file state no return type the script reads, is compared by its parameters alone.
  holdsTheSignature(file, method) {
    return this.holdsTheSignatureBy(file, method, holdsTheParameters);
  }

  // The signature by the types alone, for a rename, whose parameters may take new names with no change of the signature.
  holdsTheTypesOfTheSignature(file, method) {
    return this.holdsTheSignatureBy(file, method, holdsTheParameterTypes);
  }

  holdsTheSignatureBy(file, method, holdsTheParametersOfTheText) {
    const parameters = Array.isArray(method.parameters) ? method.parameters : [];
    const signatureTexts = this.listSignatureTextsOf(file, method.name).filter(signatureText => holdsTheParametersOfTheText(readParametersACallerPasses(file, signatureText.parameterText), parameters));
    if (!signatureTexts.length) return false;

    const declaredReturnTypes = signatureTexts.map(signatureText => signatureText.returnTypeText).filter(isAText);
    if (!readComparedTypeNames(method.returns).length || !declaredReturnTypes.length) return true;
    return declaredReturnTypes.some(declaredReturnType => holdsTheTypeNames(declaredReturnType, method.returns));
  }

  // The file calls the name with an opening parenthesis after it, as a call of a constructor does: new Hive( in Java and TypeScript, Hive( in Kotlin and Python.
  holdsACallOf(file, name) {
    const text = this.readFileText(file);
    return text !== null && new RegExp(`(^|[^\\w$])${name.replace(/[$]/g, "\\$")}\\s*\\(`).test(text);
  }

  // A line of the file holds the type of the field beside its name, as the declaration of a field or of a record component does; where none does, the model retypes the field.
  holdsTheTypeBesideTheName(file, field) {
    const text = this.readFileText(file);
    return text !== null && text.split("\n").some(line => line.includes(field.type) && isAWordIn(line, field.name));
  }

  // The files that hold every word and refer to the class of classFile; where another file of the tree declares a class of the same name, only a file of the same folder or one whose import names the qualified class counts.
  listFilesThatReferToTheClass(words, className, classFile) {
    return this.keepTheFilesThatReferToTheClass(this.listFilesThatHoldEveryWord(words), className, classFile);
  }

  listFilesThatImportTheClass(className, classFile) {
    const filesOfTheFolderImport = isAText(classFile) ? this.listFilesThatImportTheFolder(path.posix.dirname(classFile)).filter(file => this.holdsTheWord(file, className)) : [];
    return [...new Set([...this.keepTheFilesThatReferToTheClass(this.listFilesThatImport(className), className, classFile), ...filesOfTheFolderImport])];
  }

  holdsTheWordOutsideImports(file, word) {
    const text = this.readFileText(file);
    return text !== null && text.split("\n").some(line => !isAnImport(line) && isAWordIn(line, word));
  }

  keepTheFilesThatReferToTheClass(files, className, classFile) {
    const sameNameFiles = this.files.filter(file => readNameOfTheFile(file) === className);
    if (!isAText(classFile) || sameNameFiles.filter(file => file !== classFile).length === 0) return files;

    const classPackage = readPackageFolder(classFile);
    return files.filter(file => {
      if (readPackageFolder(file) === classPackage) return true;
      const text = this.readFileText(file);
      return text !== null && text.split("\n").some(line => isAnImport(line) && importsTheClassOfTheFile(line, file, className, classFile));
    });
  }

  listFilesThatImport(word) {
    return this.listFilesWithALine(line => isAnImport(line) && isAWordIn(line, word));
  }

  listFilesThatImportTheFolder(folder) {
    return this.listFilesWithALine(line => importsTheFolder(line, folder));
  }

  listFilesWithALine(isTheLine) {
    this.readEveryFileText();
    const textOfFileMap = this.readFileTexts([...this.files, ...this.source.listHiddenCodeFiles()]);
    return [...textOfFileMap].filter(([, text]) => text !== null && text.split("\n").some(isTheLine)).map(([file]) => file);
  }
}

// The tree before the change: the working folder, or, where a base commit is given, that commit, so the files a writer already changed are never read as the current tree.
export const readCurrentTree = (repositoryRoot, baseCommit = null) => new CurrentTree(baseCommit ? new CommitSource(repositoryRoot, baseCommit) : new WorkingTreeSource(repositoryRoot));
