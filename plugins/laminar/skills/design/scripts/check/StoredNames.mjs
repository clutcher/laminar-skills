import path from "node:path";
import { isATestFileOfTheModel, isAText, readList, readOldTypeName } from "../model/DesignModel.mjs";
import { isATestFile } from "../model/SourceLanguages.mjs";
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

const listFilesThatStoreTheName = (model, currentTree, theClass, oldName) => currentTree.listFilesThatHoldEveryWord([readCurrentSimpleName(theClass)])
  .filter(file => (isATestFile(file) || isAResourceFile(file)) && currentTree.readFileText(file) !== null && quotesTheName(currentTree.readFileText(file), oldName));

const describeTheField = (model, theClass, field, files) => `${model.getClassDisplayName(theClass)}.${field.name} renames ${field.oldName}, which stands quoted in ${files.join(", ")}, where the file also names ${readCurrentSimpleName(theClass)}, so it may be a stored or wire name; keep the stored name by a mapping of the field to ${field.oldName}, or decide a data migration in the model`;

// A field or record component that the change renames, in a production class, whose old name stands quoted in a test file or a resource file of the current tree that also names its class: a stored name, such as a key of JSON, a column or a field of a message. A recheck case, because only the designer knows whether the name is stored.
export const findStoredNameDefects = (model, currentTree) => {
  const defects = [];
  for (const theClass of model.classes) {
    if (!model.isChangedClass(theClass) || !isAText(theClass.file) || isATestFileOfTheModel(model, theClass.file)) continue;

    readList(theClass.fields).forEach((field, at) => {
      if (!isAText(field.oldName) || field.oldName === field.name) return;

      const files = listFilesThatStoreTheName(model, currentTree, theClass, field.oldName);
      if (files.length) defects.push(createRecheckDefect(DEFECT_CODES.RENAMED_FIELD_HAS_STORED_NAME, `${model.getClassPath(theClass)}.fields[${at}].oldName`, describeTheField(model, theClass, field, files)));
    });
  }
  return defects;
};
