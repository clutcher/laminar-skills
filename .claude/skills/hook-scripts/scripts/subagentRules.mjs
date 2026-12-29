#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const RULES_FILE = path.join(import.meta.dirname, "subagent-rules.md");

process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: "SubagentStart", additionalContext: fs.readFileSync(RULES_FILE, "utf8").trim() } })}\n`);
