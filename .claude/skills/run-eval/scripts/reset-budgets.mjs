#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const EVALS_FOLDER = path.join(findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url))), "plugins/laminar/evals/review");
const HEADROOM = 1.5;
const WALL_SECONDS_FOR_SCRIPT_STEPS = 30;
const CACHE_READ_SHARE_FLOOR_FACTOR = 0.8;
const SIGNIFICANT_FIGURES = 2;

const withoutFloatNoise = value => Number(value.toFixed(9));

const roundUpToSignificantFigures = value => {
  if (value <= 0) return 0;
  const step = 10 ** (Math.floor(Math.log10(value)) - (SIGNIFICANT_FIGURES - 1));
  return Math.max(1, Math.ceil(withoutFloatNoise(value / step)) * step);
};

const tokenCeilingOf = measured => roundUpToSignificantFigures(Math.ceil(withoutFloatNoise(measured * HEADROOM)));

const dollarCeilingOf = measuredDollars => Math.ceil(withoutFloatNoise(measuredDollars * HEADROOM * 100)) / 100;

const cacheReadShareFloorOf = (cacheRead, total) => (total ? Math.floor(withoutFloatNoise((cacheRead / total) * CACHE_READ_SHARE_FLOOR_FACTOR * 100)) / 100 : 0);

function measuredBudgetOf(measured) {
  const total = measured.input + measured.cw + measured.cr + measured.out;
  const newWarm = measured.input + measured.cw + measured.out;
  return {
    wall_seconds: Math.ceil(withoutFloatNoise(measured.wall * HEADROOM + WALL_SECONDS_FOR_SCRIPT_STEPS)),
    total_tokens: tokenCeilingOf(total),
    new_tokens_warm: tokenCeilingOf(newWarm),
    output_tokens: tokenCeilingOf(measured.out),
    cache_read_share: cacheReadShareFloorOf(measured.cr, total),
    agents: Math.ceil(withoutFloatNoise(measured.agents * HEADROOM)),
    dollars: dollarCeilingOf(measured.usd),
  };
}

function resetBudget(existing, measured) {
  const fresh = measuredBudgetOf(measured);
  const coldHeld = existing.new_tokens_cold;
  const newTokensCold = coldHeld !== undefined && coldHeld >= fresh.new_tokens_warm ? coldHeld : fresh.new_tokens_warm;
  const merged = { ...fresh, new_tokens_cold: newTokensCold };
  const orderedKeys = [...Object.keys(existing).filter(key => key !== "dollars"), "dollars"];
  return Object.fromEntries(orderedKeys.filter(key => merged[key] !== undefined).map(key => [key, merged[key]]));
}

const [measuredFile, label] = process.argv.slice(2);
if (!measuredFile || !label) { console.error("usage: node reset-budgets.mjs <measured per-case json> <label>"); process.exit(2); }

const measuredPerCase = JSON.parse(fs.readFileSync(path.resolve(measuredFile), "utf8"));
const caseNames = fs.readdirSync(EVALS_FOLDER).filter(name => fs.existsSync(path.join(EVALS_FOLDER, name, "budget.json"))).sort();
const unmeasured = caseNames.filter(name => !measuredPerCase[name]);
if (unmeasured.length) { console.error(`no measurement for: ${unmeasured.join(", ")}`); process.exit(1); }

for (const name of caseNames) {
  const budgetFile = path.join(EVALS_FOLDER, name, "budget.json");
  const existing = JSON.parse(fs.readFileSync(budgetFile, "utf8"));
  fs.writeFileSync(budgetFile, `${JSON.stringify(resetBudget(existing, measuredPerCase[name]), null, 2)}\n`);
}
console.log(`${label}: reset ${caseNames.length} budget(s) from ${path.resolve(measuredFile)}`);
