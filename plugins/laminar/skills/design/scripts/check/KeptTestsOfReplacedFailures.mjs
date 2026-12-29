import { KINDS, getFileOfTheInnerAbstraction, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { isAReadExtension, isATestFile } from "../model/SourceLanguages.mjs";
import { TOKEN_KINDS, isTheName, readCodeTokens, readQuoteAt } from "./CodeText.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { buildFilesOfNameMap, findTestedFileOfTheTest, readStemOfTheFile } from "./TestsOfChangedClasses.mjs";
import { isABraceLanguage, listDeclaredMethodTokens, readClassTokens } from "./UnchangedCopies.mjs";

// The words that raise a failure: throw of Java, Kotlin, JavaScript and TypeScript, and raise of Python.
const FAILURE_WORDS = new Set(["throw", "raise"]);

const CREATING_WORD = "new";

// The places a format fills in a text: %s of a format call, {} or {0} of a logger or a message format, and ${...} of a template.
const PLACEHOLDERS = /%[a-z]|\{\d*\}|\$\{[^}]*\}/;

// A piece of a failure text of fewer words, such as "The feed ", names no failure of its own.
const WORDS_OF_A_FAILURE_TEXT = 2;

const NESTED_TYPE_MARK = ".";

const KINDS_THAT_KEEP_THE_CLASS = new Set([KINDS.MODIFIED, KINDS.MOVED]);

const isAName = token => Boolean(token) && token.kind === TOKEN_KINDS.NAME;

const readTextOfTheString = tokenText => {
  const quote = readQuoteAt(tokenText, 0);
  const end = tokenText.length > quote.length && tokenText.endsWith(quote) ? tokenText.length - quote.length : tokenText.length;
  return tokenText.slice(quote.length, end);
};

const listStringTexts = tokens => tokens.filter(token => token.kind === TOKEN_KINDS.TEXT).map(token => readTextOfTheString(token.text));

const countWords = piece => piece.split(/\s+/).filter(word => /[A-Za-z]/.test(word)).length;

const raisesAFailure = tokens => tokens.some(token => isAName(token) && FAILURE_WORDS.has(token.text));

// The types a body raises by name, as in throw new OrderRefusedException(...) or raise ValueError(...); a raise of a variable names no type.
const listRaisedTypes = tokens => tokens.flatMap((token, at) => {
  if (!isAName(token) || !FAILURE_WORDS.has(token.text)) return [];

  const typeToken = isTheName(tokens[at + 1], CREATING_WORD) ? tokens[at + 2] : tokens[at + 1];
  return isAName(typeToken) && /^[A-Z]/.test(typeToken.text) ? [typeToken.text] : [];
});

// The pieces of the texts of a body that raises a failure, cut at each place a format fills, with 2 or more words each, because the failure text can be built from them before the raise.
const listTextPieces = tokens => listStringTexts(tokens)
  .flatMap(text => text.split(PLACEHOLDERS))
  .map(piece => piece.trim())
  .filter(piece => countWords(piece) >= WORDS_OF_A_FAILURE_TEXT);

const holdsTheText = (tokens, piece) => listStringTexts(tokens).some(text => text.includes(piece));

const holdsTheType = (tokens, typeName) => tokens.some(token => isAName(token) && token.text === typeName);

const readClassTokensOfTheFile = (currentTree, file, className) => {
  const text = isABraceLanguage(file) ? currentTree.readFileText(file) : null;
  return isAText(text) ? readClassTokens(readCodeTokens(text, file), className) : null;
};

const listRemovedNames = theClass => new Set([...readList(theClass.removed), ...readList(theClass.replacedBy).map(replacement => replacement.removed)].filter(isAText));

const listReplacingNames = (theClass, removedName) => readList(theClass.replacedBy).filter(replacement => replacement.removed === removedName).map(replacement => replacement.by).filter(isAText);

// The bodies of a class after the change: the body the model gives each method it writes, and the current body of each method the model neither writes nor removes.
const listBodiesOfTheClassAfterTheChange = (model, theClass, currentTree) => {
  const writtenMethods = readList(theClass.methods).filter(method => !isMarkedUnchanged(method) && isAText(method.body));
  const writtenNames = new Set(writtenMethods.flatMap(method => [method.name, method.oldName]).filter(isAText));
  const removedNames = listRemovedNames(theClass);
  const classTokens = isAText(theClass.file) ? readClassTokensOfTheFile(currentTree, readTreeFileOfTheClass(model, theClass), theClass.name) : null;
  const currentBodies = (classTokens === null ? [] : listDeclaredMethodTokens(classTokens))
    .filter(declaration => !writtenNames.has(declaration.name) && !removedNames.has(declaration.name))
    .map(declaration => declaration.bodyTokens);
  return [...writtenMethods.map(method => readCodeTokens(method.body, theClass.file)), ...currentBodies];
};

// The bodies that a replacement names: the bodies of the class it names, or of the class of the method it names.
const listBodiesOfTheReplacement = (model, replacingName, currentTree) => {
  const replacingClass = model.findClass(replacingName);
  return replacingClass ? listBodiesOfTheClassAfterTheChange(model, replacingClass, currentTree) : [];
};

const describeTheFailure = failure => (failure.typeName ? `the type ${failure.typeName}` : `the text "${failure.piece}"`);

const holdsTheFailure = (tokens, failure) => (failure.typeName ? holdsTheType(tokens, failure.typeName) : holdsTheText(tokens, failure.piece));

// The bodies the model writes outside the test files, where a failure can move, such as a check that moves into a new class.
const listWrittenBodiesOutsideTheTests = model => model.classes
  .filter(theClass => isAText(theClass.file) && !isATestFile(theClass.file))
  .flatMap(theClass => readList(theClass.methods).filter(method => !isMarkedUnchanged(method) && isAText(method.body)).map(method => readCodeTokens(method.body, theClass.file)));

// The failures a removed method raises in the current tree that no body of its class after the change, no body of the class its replacement names and no other body the model writes raises any more.
const listGoneFailures = (model, theClass, removedName, classTokens, currentTree) => {
  const removedBodies = listDeclaredMethodTokens(classTokens, removedName).map(declaration => declaration.bodyTokens).filter(raisesAFailure);
  if (!removedBodies.length) return [];

  const bodiesAfterTheChange = [
    ...listBodiesOfTheClassAfterTheChange(model, theClass, currentTree),
    ...listReplacingNames(theClass, removedName).flatMap(replacingName => listBodiesOfTheReplacement(model, replacingName, currentTree)),
    ...listWrittenBodiesOutsideTheTests(model),
  ];
  const failures = [
    ...new Set(removedBodies.flatMap(listRaisedTypes)),
  ].map(typeName => ({ typeName })).concat([...new Set(removedBodies.flatMap(listTextPieces))].map(piece => ({ piece })));
  return failures.filter(failure => !bodiesAfterTheChange.some(tokens => holdsTheFailure(tokens, failure)));
};

// The test files the change keeps: each test file of the current tree that no removed folder holds and that no inner abstraction of the model removes.
export const listKeptTestFiles = (model, currentTree) => {
  const removedFolderPaths = model.listRemovedFolderPaths();
  const removedFiles = new Set(model.folders.flatMap(folder => readList(folder.innerAbstractions).filter(innerAbstraction => innerAbstraction.kind === KINDS.REMOVED).map(innerAbstraction => getFileOfTheInnerAbstraction(folder, innerAbstraction))));
  return currentTree.listSourceFiles().filter(file => isAReadExtension(file)
    && isATestFile(file)
    && !removedFiles.has(file)
    && !removedFolderPaths.some(folderPath => file.startsWith(folderPath)));
};

// A test the model keeps: no object of tests.removed names it, and no class of its file in the model removes it or writes a new body for it.
export const isKeptByTheModel = (model, testFile, testName) => {
  if (readList(model.decisions.tests?.removed).some(removedTest => removedTest.file === testFile && removedTest.test === testName)) return false;

  const testClasses = model.classes.filter(theClass => theClass.file === testFile);
  return !testClasses.some(testClass => readList(testClass.removed).includes(testName)
    || readList(testClass.methods).some(method => method.name === testName && !isMarkedUnchanged(method) && isAText(method.body)));
};

// The tests of a file that expect the failure, by name where the file is in a language whose bodies stand in braces, else the file as 1 test with no name.
const listTestsThatExpect = (currentTree, testFile, failure) => {
  const text = currentTree.readFileText(testFile);
  if (!isAText(text)) return [];
  if (!isABraceLanguage(testFile)) return holdsTheFailure(readCodeTokens(text, testFile), failure) ? [null] : [];

  const classTokens = readClassTokens(readCodeTokens(text, testFile), readStemOfTheFile(testFile));
  return listDeclaredMethodTokens(classTokens).filter(declaration => holdsTheFailure(declaration.bodyTokens, failure)).map(declaration => declaration.name);
};

const describeTheTest = (testFile, testName) => (testName ? `${testFile}#${testName}` : testFile);

const describeTheReplacement = (theClass, removedName) => {
  const replacingNames = listReplacingNames(theClass, removedName);
  return replacingNames.length ? `replaces ${removedName} by ${replacingNames.join(", ")}` : `removes ${removedName}`;
};

const describeTheKeptTest = (model, theClass, removedName, testFile, testName, failures) => `${describeTheTest(testFile, testName)} expects ${failures.map(describeTheFailure).join(" and ")}, which ${model.getClassDisplayName(theClass)}#${removedName} raises in the current tree, and the model ${describeTheReplacement(theClass, removedName)} and keeps the test, while no body of the model raises that failure any more; where ${model.getClassDisplayName(theClass)} stores the value that the failure refuses, keep a check in it that raises the failure, because an object refuses such a value also where an entry checks the request (code-style correctness.md, section 4); else move the test to the method that now refuses its input, or name it under \`tests.removed\` with the refusal that now stops its input before it reaches ${model.getClassDisplayName(theClass)}`;

const listChangedClassesWithRemovedNames = model => model.classes
  .map((theClass, at) => ({ theClass, at, removedNames: listRemovedNames(theClass) }))
  .filter(({ theClass, removedNames }) => removedNames.size > 0
    && isAText(theClass.file)
    && !theClass.name.includes(NESTED_TYPE_MARK)
    && !isATestFile(theClass.file)
    && KINDS_THAT_KEEP_THE_CLASS.has(model.getKindOfClass(theClass)));

// The failures each removed method no longer raises after the change, with the test files that can expect them: a text in any kept test file, a type only in a kept test file of the class, because a type such as a failure of the domain can stand in the tests of other classes for their own raise.
const listGoneFailuresWithTestFiles = (model, currentTree, keptTestFiles) => {
  let filesOfNameMap = null;
  return listChangedClassesWithRemovedNames(model).flatMap(({ theClass, at, removedNames }) => {
    const currentFile = readTreeFileOfTheClass(model, theClass);
    const classTokens = readClassTokensOfTheFile(currentTree, currentFile, theClass.name);
    if (classTokens === null) return [];

    return [...removedNames].flatMap(removedName => listGoneFailures(model, theClass, removedName, classTokens, currentTree).map(failure => {
      if (failure.piece) return { theClass, at, removedName, failure, testFiles: keptTestFiles };
      filesOfNameMap = filesOfNameMap || buildFilesOfNameMap(model, currentTree);
      return { theClass, at, removedName, failure, testFiles: keptTestFiles.filter(testFile => findTestedFileOfTheTest(testFile, filesOfNameMap) === currentFile) };
    }));
  });
};

// Each test that the model keeps and whose body expects a failure, a type or a text, that a method the model removes or replaces raised in the current tree, where no body of the model raises it any more, is a recheck case: the test fails once the method is gone, unless no input reaches the class that the test passes.
export const findKeptTestOfReplacedFailureDefects = (model, currentTree) => {
  if (!model.classes.some(theClass => listRemovedNames(theClass).size > 0)) return [];

  const keptTestFiles = listKeptTestFiles(model, currentTree);
  const failuresOfTestMap = new Map();
  for (const { theClass, at, removedName, failure, testFiles } of listGoneFailuresWithTestFiles(model, currentTree, keptTestFiles)) {
    for (const testFile of testFiles) {
      for (const testName of listTestsThatExpect(currentTree, testFile, failure)) {
        if (testName !== null && !isKeptByTheModel(model, testFile, testName)) continue;
        const key = JSON.stringify([at, removedName, testFile, testName]);
        if (!failuresOfTestMap.has(key)) failuresOfTestMap.set(key, { theClass, at, removedName, testFile, testName, failures: [] });
        failuresOfTestMap.get(key).failures.push(failure);
      }
    }
  }
  return [...failuresOfTestMap.values()].map(({ theClass, at, removedName, testFile, testName, failures }) => createRecheckDefect(
    DEFECT_CODES.KEPT_TEST_OF_REPLACED_FAILURE,
    `classes[${at}]`,
    describeTheKeptTest(model, theClass, removedName, testFile, testName, failures),
  ));
};
