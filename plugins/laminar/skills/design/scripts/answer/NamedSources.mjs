import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readTreeFileOfTheClass } from "../check/LiteralTables.mjs";
import { isAText, readList } from "../model/DesignModel.mjs";

const SKILLS_FOLDER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export const CODE_STYLE_FOLDER = path.join(SKILLS_FOLDER, "code-style");

const RULE_FOLDERS = [path.join(CODE_STYLE_FOLDER, "references"), path.join(CODE_STYLE_FOLDER, "conventions"), path.join(SKILLS_FOLDER, "design/references")];

const RULE_FILE = /((?:[\w.-]+\/)*[\w-]+\.md)(?:,? sections? |\s*§\s*)?(\d+)?/g;

const TYPE_NAME = /\b[A-Z][\w$]*(?:\.[A-Z][\w$]*)*/g;

const SOURCE_FILE = /(?:[\w.@-]+\/)+[\w.-]+\.\w+/g;

const RULE_OF_THE_PROJECT = /rule of the project|zone order|zones?\b/i;

const isADocument = file => file.endsWith(".md");

const readFileName = file => file.split("/").pop();

const readSectionLines = (text, section) => {
  const lines = text.split("\n");
  const start = lines.findIndex(line => line.startsWith(`## ${section}.`));
  if (start < 0) return "";
  const length = lines.slice(start + 1).findIndex(line => line.startsWith("## "));
  return `:${start + 1}-${length < 0 ? lines.length : start + 1 + length}`;
};

const readFilesOfTheNameMap = currentTree => {
  const filesOfNameMap = new Map();
  for (const file of currentTree ? currentTree.listSourceFiles().filter(file => !isADocument(file)) : []) {
    const typeName = readFileName(file).replace(/\.[^.]*$/, "");
    filesOfNameMap.set(typeName, [...(filesOfNameMap.get(typeName) ?? []), file]);
  }
  return filesOfNameMap;
};

export class NamedSources {
  constructor(model, currentTree) {
    this.model = model;
    this.currentTree = currentTree;
    this.filesOfNameMap = readFilesOfTheNameMap(currentTree);
    this.projectRuleFiles = readList(model.decisions.conventions?.files).filter(isAText);
    this.zoneOrderFile = model.decisions.conventions?.zoneOrder;
  }

  holdsTheZoneOrderFile() {
    return isAText(this.zoneOrderFile) && Boolean(this.currentTree?.holdsTheFile(this.zoneOrderFile));
  }

  listCodeFiles(text) {
    const namedFiles = (text.match(SOURCE_FILE) || []).filter(file => !isADocument(file) && this.currentTree?.holdsTheFile(file));
    const filesOfTheTypes = (text.match(TYPE_NAME) || []).flatMap(typeName => this.listFilesOfTheType(typeName));
    return [...new Set([...namedFiles, ...filesOfTheTypes])];
  }

  listFilesOfTheType(typeName) {
    const theClass = this.model.findClass(typeName);
    if (theClass && isAText(theClass.file)) {
      const treeFile = readTreeFileOfTheClass(this.model, theClass);
      return this.currentTree?.holdsTheFile(treeFile) ? [treeFile] : [];
    }
    const files = this.filesOfNameMap.get(typeName.split(".")[0]) ?? [];
    return files.length === 1 ? files : [];
  }

  listRuleFiles(text) {
    const namedRules = [...text.matchAll(RULE_FILE)].flatMap(([, file, section]) => this.listFilesOfTheRule(file, section));
    const zoneRules = RULE_OF_THE_PROJECT.test(text) && this.holdsTheZoneOrderFile() ? [this.zoneOrderFile] : [];
    return [...new Set([...namedRules, ...zoneRules])];
  }

  listFilesOfTheRule(file, section) {
    const projectRules = this.projectRuleFiles.filter(ruleFile => ruleFile === file || readFileName(ruleFile) === readFileName(file))
      .map(ruleFile => `${ruleFile}${this.readLinesOfTheProjectRule(ruleFile, section)}`);
    const skillRules = RULE_FOLDERS.map(folder => path.join(folder, readFileName(file))).filter(rulePath => fs.existsSync(rulePath))
      .map(rulePath => `${rulePath}${section ? readSectionLines(fs.readFileSync(rulePath, "utf8"), section) : ""}`);
    return [...projectRules, ...skillRules];
  }

  readLinesOfTheProjectRule(ruleFile, section) {
    const text = section && this.currentTree?.holdsTheFile(ruleFile) ? this.currentTree.readFileText(ruleFile) : null;
    return isAText(text) ? readSectionLines(text, section) : "";
  }
}
