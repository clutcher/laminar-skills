import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { ExtractStep } = await import(path.join(scripts, "code/extract/ExtractStep.mjs"));
const { ExtractOutput } = await import(path.join(scripts, "code/extract/ExtractOutput.mjs"));
const { CodeGraphWalks } = await import(path.join(scripts, "review/prepare/abstractions/CodeGraphWalks.mjs"));
const { REVIEW_ABSTRACTIONS_FILE } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { writeJsonFile } = await import(path.join(scripts, "files/jsonFile.mjs"));
const { walkFiles } = await import(path.join(scripts, "code/extract/walk/RepositoryWalk.mjs"));
const { AbstractionWalker } = await import(path.join(scripts, "code/extract/walk/AbstractionWalker.mjs"));
const { resolveTheWalkedReferences } = await import(path.join(scripts, "code/extract/walk/WalkedReferenceResolution.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { CodeGraph } = await import(path.join(scripts, "code/graph/CodeGraph.mjs"));
const { ReferencePlaces } = await import(path.join(scripts, "review/prepare/abstractions/references/ReferencePlaces.mjs"));

const walkerOfFiles = files => {
  const sources = Object.entries(files).filter(([given, lines]) => lines && findDriver(given)).map(([given, lines]) => SourceText.createForFile(given, lines, findDriver(given)));
  return new AbstractionWalker(new CodeGraph()).walk(walkFiles(sources));
};

export const graphOfFiles = files => walkerOfFiles(files).graph;

const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));

export const fileReadingOf = (filePath, lines) => ({ tags: readDeclarations(SourceText.createForFile(filePath, lines, findDriver(filePath))), readSpan: tag => tag.span });

export const resolvedGraphOfFiles = files => resolveTheWalkedReferences(walkerOfFiles(files).graph);

export const referencesNamedOfFiles = (files, graph = graphOfFiles(files)) => name => graph.findWalkedReferencesNamed(name)
  .map(reference => ({ path: reference.place.file, line: reference.place.startLine, kind: reference.kind, receiver: reference.receiver }));

export const referencePlacesOfFiles = (files, graph = graphOfFiles(files)) => new ReferencePlaces(graph, given => files[given] || null);

const asJson = written => JSON.parse(JSON.stringify(written));

export class WalkedExtract {
  constructor(change, options = {}) {
    this.step = new ExtractStep(change, options);
    this.options = options;
  }

  run() {
    this.extractedTree = this.step.run();
    this.output = new ExtractOutput(this.step, this.extractedTree);
    const codeGraph = asJson(this.output.buildCodeGraphFile());
    this.walks = new CodeGraphWalks(codeGraph, this.options).walkEveryAbstraction();
    return this.walks.tree;
  }

  get tree() { return this.walks.tree; }

  get relations() { return this.walks.relations; }

  get boundaryPaths() { return this.walks.boundaryPaths; }

  get ioReach() { return this.walks.ioReach; }

  get repositoryText() { return this.walks.repositoryText; }

  get callGraphs() { return this.step.callGraphs; }

  findCoreSearchStart(filePath) { return this.walks.findCoreSearchStart(filePath); }

  codeGraphOf() { return this.output.getOrBuildCodeGraph(); }

  writeTo(runFolder) {
    this.output.writeCodeGraphFile(runFolder);
    const written = this.walks.buildReviewAbstractions();
    writeJsonFile(path.join(runFolder, REVIEW_ABSTRACTIONS_FILE), written);
    return written;
  }
}

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    if (lines === null) { fs.rmSync(path.join(repository, given), { force: true }); continue; }
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositories = [];

export const removeScratchRepositories = () => {
  for (const repository of repositories) fs.rmSync(repository, { recursive: true, force: true });
};

export function scratchChange(base, change, diffArguments = ["-U3"]) {
  const repository = fs.mkdtempSync(path.join(os.tmpdir(), "laminar-scratch-change-"));
  repositories.push(repository);
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  const diff = git("diff", "--no-color", ...diffArguments, "main...change").toString();
  return { repository, diff };
}

export const extractedChange = (base, change) => {
  const { repository } = scratchChange(base, change);
  return new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])).run();
};

export const extractedPatchText = diff => {
  const patchFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "laminar-scratch-patch-")), "change.diff");
  repositories.push(path.dirname(patchFile));
  fs.writeFileSync(patchFile, diff);
  return new WalkedExtract(ChangeReader.createFromPatch(patchFile, null, [])).run();
};

export const extractedPatch = (base, change, diffArguments) => extractedPatchText(scratchChange(base, change, diffArguments).diff);

export const abstractionsOf = (tree, filePath) => tree.listEveryAbstraction().filter(abstraction => abstraction.path === filePath && abstraction.scale !== "MODULE" && abstraction.scale !== "APPLICATION");

export const asText = abstraction => `${abstraction.scale} ${abstraction.displayName} ${abstraction.changeKind} ${abstraction.lines ? `${abstraction.lines.from}-${abstraction.lines.to}` : "-"}`;
