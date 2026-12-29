import { AbstractionsFileStop } from "../abstractions/AbstractionsFileStop.mjs";
import { AskStop } from "../ask/AskStop.mjs";
import { ProjectNarrowingStop } from "../ask/ProjectNarrowingStop.mjs";
import { CheckDeclarationStop } from "../checks/CheckDeclarationStop.mjs";
import { DocumentExtractStop } from "../document/abstractions/DocumentExtractStop.mjs";
import { ConventionsPathsStop } from "../files/ConventionsPaths.mjs";
import { RenderStop } from "../report/RenderStop.mjs";
import { ResultsStop } from "../results/ResultsStop.mjs";
import { RunFileStop } from "../files/runFile.mjs";
import { SourceStop } from "../run-files/sources/SourceStop.mjs";
import { RunStop } from "./RunStop.mjs";

const STOP_CLASSES = Object.freeze([DocumentExtractStop, CheckDeclarationStop, AbstractionsFileStop, AskStop, ProjectNarrowingStop, ConventionsPathsStop, SourceStop, ResultsStop, RenderStop, RunFileStop, RunStop]);

export const isAStop = error => STOP_CLASSES.some(stopClass => error instanceof stopClass);
