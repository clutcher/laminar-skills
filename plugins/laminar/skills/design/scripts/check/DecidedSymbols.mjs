import { KINDS, getFileOfTheInnerAbstraction, holdsADecidedReason, isAText, readList, readOldTypeName } from "../model/DesignModel.mjs";
import { isAReadExtension, isATestFile } from "../model/SourceLanguages.mjs";
import { readPackageFolder } from "../migration/CurrentTree.mjs";
import { DEFECT_CODES, createDefect, createRecheckDefect } from "./DesignDefect.mjs";

// A symbol in code form: a name in backticks, with an optional marker sign before it and empty parentheses after it.
const QUOTED_SYMBOL = /`@?([A-Za-z_$][\w$]*(?:[#.][A-Za-z_$][\w$]*)*)(?:\(\))?`/g;

// An upper-case constant name with 1 or more underscores, so a check code such as S1 or a word such as API is no symbol.
const CONSTANT_SYMBOL = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g;

const MEMBER_SYMBOL = /\b[A-Z][\w$]*#[A-Za-z_$][\w$]*/g;

const SYMBOL_PIECE_MARK = /[#.]/;

// The words that name a visibility, the longest first, so package-private is read as 1 word.
const VISIBILITY_WORD = /\b(package-private|public|protected|private|internal)\b/g;

// A visibility that a class of another folder cannot read through.
const FOLDER_VISIBILITIES = new Set(["private", "package-private"]);

const CHANGED_KINDS = new Set([KINDS.CREATED, KINDS.MOVED, KINDS.MODIFIED]);

const NESTED_TYPE_MARK = ".";

const readSimpleName = typeName => typeName.split(NESTED_TYPE_MARK).pop();

// The texts that record a decision or what a writer met: each object of the decided list, each object of decisions.findings with a decided reason, and each stop of decisions.stops, with the words that name its source.
const listDecidedTexts = (model, decidedList) => [
  ...readList(decidedList).filter(decided => isAText(decided.says)).map(decided => ({ says: decided.says, source: `the decided list on ${decided.displayName || `item ${decided.number}`}` })),
  ...readList(model.decisions.findings).filter(holdsADecidedReason).map(finding => ({ says: finding.says, source: `decisions.findings on item ${finding.number}` })),
  ...readList(model.decisions.stops).filter(stop => isAText(stop.says)).map(stop => ({ says: stop.says, source: `decisions.stops at ${stop.at}` })),
];

const listSymbolsOfTheText = says => {
  const unquoted = says.replace(QUOTED_SYMBOL, " ");
  return [...new Set([...[...says.matchAll(QUOTED_SYMBOL)].map(match => match[1]), ...(unquoted.match(CONSTANT_SYMBOL) || []), ...(unquoted.match(MEMBER_SYMBOL) || [])])];
};

// The field or the method a symbol names, by its name or the old name the model renames, in the class the symbol names where it names one.
const findMemberOfTheSymbol = (model, symbol) => {
  const pieces = symbol.split(SYMBOL_PIECE_MARK);
  const memberName = pieces.pop();
  const className = pieces.pop();
  const classes = className ? model.classes.filter(theClass => readSimpleName(theClass.name) === className || (isAText(theClass.oldName) && readSimpleName(readOldTypeName(theClass)) === className)) : model.classes;
  return classes.flatMap(theClass => [...readList(theClass.fields), ...readList(theClass.methods)]).find(member => member.name === memberName || member.oldName === memberName) || null;
};

const readVisibilityWords = says => [...new Set(says.match(VISIBILITY_WORD) || [])];

// The reason the model does not carry the visibility a text names for a member of the model, or an empty text: the member has no visibility, or the text names 1 visibility and the model another.
const findWhyTheVisibilityDiffers = (member, symbol, visibilityWords) => {
  if (!isAText(member.visibility)) return `names a visibility of ${symbol}, ${visibilityWords.join(" or ")}, and the model gives ${member.name} no \`visibility\`; give it the visibility the decision names, or answer why another one holds`;
  if (visibilityWords.length === 1 && visibilityWords[0] !== member.visibility) return `gives ${symbol} the visibility ${visibilityWords[0]}, and the model gives it ${member.visibility}; give the visibility the decision names, or answer why the model differs`;
  return "";
};

// Rule 1: a decided text that names a field or a method of the model in code form, as a name in backticks, an upper-case constant or Class#member, beside a visibility word, decides or reports its visibility, so the model gives the member that visibility. A recheck case, because the text may name 2 visibilities, the one before and the one after, or a visibility of another member.
export const findDecidedVisibilityDefects = (model, decidedList) => {
  const defects = [];
  const sentences = new Set();
  for (const decidedText of listDecidedTexts(model, decidedList)) {
    const visibilityWords = readVisibilityWords(decidedText.says);
    if (!visibilityWords.length) continue;

    for (const symbol of listSymbolsOfTheText(decidedText.says)) {
      const member = findMemberOfTheSymbol(model, symbol);
      const why = member ? findWhyTheVisibilityDiffers(member, symbol, visibilityWords) : "";
      const sentence = `${decidedText.source} ${why}`;
      if (why && !sentences.has(sentence)) defects.push(createRecheckDefect(DEFECT_CODES.DECIDED_VISIBILITY_NOT_IN_MODEL, symbol, sentence));
      sentences.add(sentence);
    }
  }
  return defects;
};

const escapeTheName = name => name.replace(/[$]/g, "\\$");

const createReadPattern = (className, fieldName) => new RegExp(`(?:^|[^\\w$])${escapeTheName(className)}\\.${escapeTheName(fieldName)}(?![\\w$])`);

// The type words whose fields every reader of the type reads, an enum constant and an interface constant, so their visibility is that of the type.
const TYPE_WORDS_OF_SHARED_FIELDS = new Set(["enum", "interface", "annotation"]);

// The file each moved file of the current tree goes to, so a file of the tree is placed by the folder the change gives it.
const buildNewFileOfOldFileMap = model => new Map(model.folders.flatMap(folder => readList(folder.innerAbstractions)
  .filter(innerAbstraction => isAText(innerAbstraction.oldPath))
  .map(innerAbstraction => [innerAbstraction.oldPath, getFileOfTheInnerAbstraction(folder, innerAbstraction)])));

const findOldFileOfTheClass = (model, theClass) => model.findInnerAbstractionOfTheFile(theClass.file)?.oldPath || theClass.file;

// The source files of the current tree that read the field as Class.field, by the names the tree gives them.
const listTreeReaders = (currentTree, theClass, field, ownOldFile) => {
  const className = readSimpleName(isAText(theClass.oldName) ? readOldTypeName(theClass) : theClass.name);
  const fieldName = isAText(field.oldName) ? field.oldName : field.name;
  const treePattern = createReadPattern(className, fieldName);
  return currentTree.listFilesThatHoldEveryWord([className, fieldName])
    .filter(file => file !== ownOldFile && isAReadExtension(file) && treePattern.test(currentTree.readFileText(file) || ""));
};

const listModelReaders = (model, theClass, field) => {
  const modelPattern = createReadPattern(readSimpleName(theClass.name), field.name);
  return model.classes
    .filter(reader => reader !== theClass && isAText(reader.file) && readList(reader.methods).some(method => isAText(method.body) && modelPattern.test(method.body)))
    .map(reader => reader.file);
};

// The readers that the change places in another package folder than the field, where no file of the current tree reads the field from another folder yet: a move that splits a field from its readers, or a new read across folders, needs a visibility the current tree never had to give.
const listReadersTheChangeSplitsOff = (model, currentTree, theClass, field, newFileOfOldFileMap) => {
  const ownFolder = readPackageFolder(theClass.file);
  const ownOldFile = findOldFileOfTheClass(model, theClass);
  const treeReaders = currentTree ? listTreeReaders(currentTree, theClass, field, ownOldFile) : [];
  if (treeReaders.some(file => readPackageFolder(file) !== readPackageFolder(ownOldFile))) return [];

  const readersAfterTheChange = [...treeReaders.map(file => newFileOfOldFileMap.get(file) || file), ...listModelReaders(model, theClass, field)];
  return [...new Set(readersAfterTheChange)].filter(file => readPackageFolder(file) !== ownFolder);
};

const describeTheSharedField = (model, theClass, field, readerFiles) => {
  const name = `${model.getClassDisplayName(theClass)}#${field.name}`;
  const given = isAText(field.visibility) ? `gives it the visibility ${field.visibility}, which a class of another folder cannot read through` : "gives it no `visibility`";
  return `${name} is read from another folder after the change, by ${readerFiles.join(", ")}, and the model ${given}; give the field the \`visibility\` its readers need, or place the readers or the field so they share a folder`;
};

const isAClassWithOwnFieldVisibility = (model, theClass) => isAText(theClass.file) && isAReadExtension(theClass.file) && !isATestFile(theClass.file) && !TYPE_WORDS_OF_SHARED_FIELDS.has(theClass.kindWord) && CHANGED_KINDS.has(model.getKindOfClass(theClass));

// Rule 2: a field of a class of a changed file outside a test file that the change makes a class of another folder read needs a visibility those readers can read through, because a writer otherwise chooses it and a recorded decision on it goes unchecked.
export const findSharedMemberDefects = (model, currentTree) => {
  const newFileOfOldFileMap = buildNewFileOfOldFileMap(model);
  const defects = [];
  model.classes.forEach((theClass, classAt) => {
    if (!isAClassWithOwnFieldVisibility(model, theClass)) return;

    readList(theClass.fields).forEach((field, fieldAt) => {
      if (!isAText(field.name) || (isAText(field.visibility) && !FOLDER_VISIBILITIES.has(field.visibility))) return;

      const readerFiles = listReadersTheChangeSplitsOff(model, currentTree, theClass, field, newFileOfOldFileMap);
      if (readerFiles.length) defects.push(createDefect(DEFECT_CODES.SHARED_MEMBER_WITHOUT_VISIBILITY, `classes[${classAt}].fields[${fieldAt}]`, describeTheSharedField(model, theClass, field, readerFiles)));
    });
  });
  return defects;
};
