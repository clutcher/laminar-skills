#!/usr/bin/env node
// Maintainer tool. It validates a SARIF file the review workflow rendered against the official SARIF 2.1.0 schema.
// It never ships: the skill renders SARIF in code and needs no validator at review time.
//
//   node sarif-check.mjs <file.sarif> [<file.sarif> ...]
//   node sarif-check.mjs --schema <path>   validate against another copy of the schema
//
// The schema is the draft-04 file the OASIS committee publishes, under its own licence, so the repository does not track it.
// It is downloaded once into .workspace/cache/ of the main worktree, which git ignores, and read from there afterwards,
// so a run needs the network only the first time.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv-draft-04";
import { findMainWorktreeRoot, findRepositoryRoot } from "../settings/MaintainerSettings.mjs";

const SCHEMA_URL = "https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json";
const DEFAULT_SCHEMA = path.join(findMainWorktreeRoot(findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)))), ".workspace/cache/sarif-schema-2.1.0.json");

function parseArgs(argv) {
  const out = { schema: DEFAULT_SCHEMA, files: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--schema") out.schema = path.resolve(argv[++i]);
    else out.files.push(path.resolve(argv[i]));
  }
  return out;
}

async function schemaAt(file) {
  if (!fs.existsSync(file)) {
    const response = await fetch(SCHEMA_URL);
    if (!response.ok) { console.error(`could not download the schema: ${response.status} ${SCHEMA_URL}`); process.exit(2); }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const partFile = `${file}.${process.pid}`;
    fs.writeFileSync(partFile, await response.text());
    fs.renameSync(partFile, file);
    console.error(`downloaded the schema once into ${file}`);
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const args = parseArgs(process.argv.slice(2));
if (!args.files.length) { console.error("give at least 1 SARIF file to validate"); process.exit(2); }

const ajv = new Ajv({ allErrors: true, strict: false, validateFormats: false });
const validate = ajv.compile(await schemaAt(args.schema));

let failed = 0;
for (const file of args.files) {
  if (!fs.existsSync(file)) { console.log(`FAIL  ${file} — no such file`); failed++; continue; }
  let document;
  try { document = JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (error) { console.log(`FAIL  ${file} — not JSON: ${error.message}`); failed++; continue; }
  if (validate(document)) {
    const run = (document.runs || [])[0] || {};
    const driver = (run.tool || {}).driver || {};
    console.log(`PASS  ${file} — SARIF ${document.version}, driver ${driver.name} ${driver.version || "(no version)"}, ${(driver.rules || []).length} rule(s), ${(run.results || []).length} result(s)`);
  } else {
    console.log(`FAIL  ${file} — ${validate.errors.length} schema error(s)`);
    for (const error of validate.errors.slice(0, 10)) console.log(`      ${error.instancePath || "/"} ${error.message}`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
