import path from "node:path";
import { splitNameWords } from "../../../review/scripts/code/index.mjs";
import { isATestFileOfTheModel, isAText, readList, readOldTypeName } from "../model/DesignModel.mjs";
import { isADocumentFile, isATestFile } from "../model/SourceLanguages.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";

// The files that hold data by name, whatever the stack: the formats of JSON, YAML, properties, SQL, XML, CSV, Avro, GraphQL and Protocol Buffers, and any file under a folder named resources.
const RESOURCE_EXTENSIONS = new Set([".json", ".yml", ".yaml", ".properties", ".sql", ".xml", ".csv", ".avsc", ".graphql", ".proto"]);

const RESOURCE_FOLDER = "resources";

const NESTED_TYPE_MARK = ".";

const isAResourceFile = file => RESOURCE_EXTENSIONS.has(path.posix.extname(file)) || file.split("/").includes(RESOURCE_FOLDER);

const escapeTheName = name => name.replace(/[$]/g, "\\$");

// The name between 2 quotes of the same kind, as a key of JSON or a text of a test names a stored field; the closing quote may have a backslash before it, as in a text of Java that holds JSON.
const quotesTheName = (text, name) => new RegExp(`(["'])${escapeTheName(name)}\\\\?\\1`).test(text);

const readCurrentSimpleName = theClass => (isAText(theClass.oldName) ? readOldTypeName(theClass) : theClass.name).split(NESTED_TYPE_MARK).pop();

const listFilesThatQuoteTheName = (currentTree, theClass, oldName) => currentTree.listFilesThatHoldEveryWord([readCurrentSimpleName(theClass)])
  .filter(file => (isATestFile(file) || isAResourceFile(file)) && currentTree.readFileText(file) !== null && quotesTheName(currentTree.readFileText(file), oldName));

// The key forms of a name of 2 or more words, as a configuration key, a column or an environment variable writes it in every stack: kebab-case, snake_case and UPPER_SNAKE_CASE. A name of 1 word has no form that differs from the name, and a form equal to the name itself, such as that of a constant or a Python field, is a reference in code where no quotes stand around it.
export const listKeyForms = name => {
  const words = splitNameWords(name);
  if (words.length < 2) return [];

  return [words.join("-"), words.join("_"), words.join("_").toUpperCase()].filter(keyForm => keyForm !== name);
};

// A key form as a whole token: no letter, digit, - or _ stands before or after it, so a dot of a key path, the = of a properties line or the : of YAML bounds it, while a longer key that only holds it does not. The words of a name hold only letters and digits, so a key form needs no escape.
const createKeyFormPattern = keyForms => new RegExp(`(?<![A-Za-z0-9_-])(?:${keyForms.join("|")})(?![A-Za-z0-9_-])`);

const canHoldAKeyForm = file => isATestFile(file) || isAResourceFile(file) || isADocumentFile(file);

// A bound key names its key path and not its class, so the files are not narrowed to those that name the class.
const listFilesThatHoldAKeyForm = (currentTree, keyForms, quotingFiles) => {
  if (!keyForms.length) return [];

  const keyFormPattern = createKeyFormPattern(keyForms);
  return currentTree.listSourceFiles()
    .filter(file => canHoldAKeyForm(file) && !quotingFiles.includes(file) && currentTree.readFileText(file) !== null && keyFormPattern.test(currentTree.readFileText(file)));
};

const describeTheQuotingFiles = (theClass, quotingFiles) => `which stands quoted in ${quotingFiles.join(", ")}, where the file also names ${readCurrentSimpleName(theClass)}`;

const describeTheKeyFormFiles = (keyForms, keyFormFiles) => `which stands as a key, ${keyForms.join(", ")}, in ${keyFormFiles.join(", ")}`;

const describeTheField = (model, theClass, field, quotingFiles, keyForms, keyFormFiles) => {
  const places = [quotingFiles.length ? describeTheQuotingFiles(theClass, quotingFiles) : null, keyFormFiles.length ? describeTheKeyFormFiles(keyForms, keyFormFiles) : null].filter(Boolean);
  return `${model.getClassDisplayName(theClass)}.${field.name} renames ${field.oldName}, ${places.join(", and ")}, so ${field.oldName} is a stored name, and the rename changes what data already stored or sent under ${field.oldName} reads; follow the project's conventions on renames of stored names`;
};

// A field or record component that the change renames, in a production class, whose old name stands quoted in a test file or a resource file of the current tree that also names its class, or, for a name of 2 or more words, stands in a key form in a test file, a resource file or a document: a stored name, such as a key of JSON or of a configuration, a column, an environment variable or a field of a message. A recheck case, because whether such a rename needs a step that keeps old data readable is a convention of the project.
export const findStoredNameDefects = (model, currentTree) => {
  const defects = [];
  for (const theClass of model.classes) {
    if (!model.isChangedClass(theClass) || !isAText(theClass.file) || isATestFileOfTheModel(model, theClass.file)) continue;

    readList(theClass.fields).forEach((field, at) => {
      if (!isAText(field.oldName) || field.oldName === field.name) return;

      const quotingFiles = listFilesThatQuoteTheName(currentTree, theClass, field.oldName);
      const keyForms = listKeyForms(field.oldName);
      const keyFormFiles = listFilesThatHoldAKeyForm(currentTree, keyForms, quotingFiles);
      if (quotingFiles.length || keyFormFiles.length) defects.push(createRecheckDefect(DEFECT_CODES.RENAMED_FIELD_HAS_STORED_NAME, `${model.getClassPath(theClass)}.fields[${at}].oldName`, describeTheField(model, theClass, field, quotingFiles, keyForms, keyFormFiles)));
    });
  }
  return defects;
};
