#!/usr/bin/env node
import { runReviewCommandLine } from "./cli/commands/ReviewCommandLine.mjs";
import { readStandardInputText } from "./cli/StandardInput.mjs";

process.exitCode = await runReviewCommandLine(process.argv.slice(2), process.cwd(), readStandardInputText, line => console.log(line), line => console.error(line));
