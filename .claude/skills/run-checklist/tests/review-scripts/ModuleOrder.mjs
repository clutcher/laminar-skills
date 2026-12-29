const NO_LINE = -1;

const FOLDER_OF_THE_REVIEW_MODULES = "review/";

const readModuleOfTheFile = file => file.split("/").slice(0, file.startsWith(FOLDER_OF_THE_REVIEW_MODULES) ? 2 : 1).join("/");

export class ModuleOrder {
  constructor(modulesFromTheBottom) {
    this.modulesFromTheBottom = modulesFromTheBottom;
  }

  listModulesOutsideTheOrder(files) {
    return [...new Set(files.map(readModuleOfTheFile))].filter(module => this.findLineOfTheModule(module) === NO_LINE);
  }

  listImportsAgainstTheOrder(imports) {
    return imports.filter(({ fromFile, toFile }) => this.isAgainstTheOrder(readModuleOfTheFile(fromFile), readModuleOfTheFile(toFile)));
  }

  isAgainstTheOrder(fromModule, toModule) {
    if (fromModule === toModule) return false;
    const lineBelow = this.findLineOfTheModule(toModule);
    return lineBelow === NO_LINE || lineBelow >= this.findLineOfTheModule(fromModule);
  }

  findLineOfTheModule(module) {
    return this.modulesFromTheBottom.findIndex(modulesOfTheLine => modulesOfTheLine.includes(module));
  }
}

export const ORDER_OF_THE_REVIEW_SCRIPTS = new ModuleOrder([
  ["files", "collections"],
  ["abstractions", "code"],
  ["enrichments", "review/abstractions"],
  ["checks"],
  ["ask"],
  ["document"],
  ["run-files"],
  ["results", "review/prepare"],
  ["report", "review/judges"],
  ["review/findings"],
  ["review/render", "analyse-abstractions"],
  ["cli"],
  ["runReview.mjs"],
]);
