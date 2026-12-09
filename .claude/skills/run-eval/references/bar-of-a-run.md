# The bar of a run and the price of the controls

Contents: 1. The bar of a full suite · 2. The bar of a whole review run · 3. The gate on new tokens · 4. The budget of each case · 5. The price of the controls

The skill `run-eval`, section 5, gives the bar of a suite in short. This file gives each bar with its reason, and the way to price the controls of a wording test before you propose it.

## 1. The bar of a full suite

A full suite is a smoke test. It passes where it lands within 3 cases of the last suite and raises no new forbidden line that a per-case A/B confirms. The reason: 3 suites on near-identical inputs varied by about 3 cases, so a suite cannot tell an effect on 1 case from noise.

The gate of a change to an agent body is the per-case A/B of the skill `test-agent-wording`, never a suite. In a batched release, the full suite of the release is the control of every body edit in it, read case by case with `suite-compare.mjs`, never by its total.

## 2. The bar of a whole review run

A full review of a change of about 50 files takes at most 20 minutes of wall time and at most 2M tokens. The agent count has no bar, because the scripts do the serial work of a run, so every second is wall time of an agent and the tokens measure the cost directly. The agent count shows only how the work was divided, and it is recorded for that.

The cost of a run grows with the count of scheduled checks. Growth at or below linear in that count passes. Growth above it names the step that grows faster, and that step is the result of the run.

A run outside the bar is reported as outside it, with the phase that ran over. Every write-up names the bar it judged the run against, because a bar moved after a run settles less than a bar written before it.

## 3. The gate on new tokens

Read the cost gate on new tokens: the cache writes, the uncached input and the output. This is the figure that the bill follows, because a cache read bills at about a tenth of an uncached input token. The bar on the total of all tokens stays, apart and looser.

A run that paid for its own prompt cache is read against `new_tokens_cold`, and a run that found the cache already written is read against `new_tokens_warm`.

## 4. The budget of each case

Each review case holds `budget.json`, with a ceiling for the wall time, the total tokens, the new tokens cold and warm, the output tokens, the agents and the dollars at list price, and a floor for the share of cache reads. `run-usage.mjs` computes the dollars per request from the model of that request, and `grade.mjs` reads each ceiling beside the grade.

`scripts/reset-budgets.mjs` sets the budgets again from the measured cost per case of 1 warm run, and its constants give the headroom: each ceiling is the measure times 1.5, rounded up, and the wall time gets 30 seconds more for the script steps. A warm run does not measure `new_tokens_cold`, so the script keeps the older value where it is at least the new warm ceiling.

The budgets are expectations, not bars fixed before a run, so a write-up that judges a run against them says so.

## 5. The price of the controls

The controls of a body change that ships alone are every expected and forbidden line of its judge type, at 6 calls per arm, with 2 arms, by the skill `test-agent-wording`, section 4. So the calls of the controls are the count of those lines times 12, and the targets add 24 calls per target line, at 12 calls per arm.

Count the lines of the judge type at the time of the proposal, with `node .claude/skills/run-eval/scripts/eval-integrity/check.mjs`, which lists which lines are live for each judge type, and never copy a count from an older write-up, by `.claude/rules/prose.md`, section 9.

Price the calls from the measured cost per judge call of the last run of the same judge type, read by `scripts/cost/per-agent.py` or `judge-cost-averages.mjs`. Where no run of that judge type is stored, take about 0.05 dollars per call at the default effort and about 0.07 dollars at effort high, and say that the price is rough, about 1.5 times either way.

Compare the price with the cost of the last full suite before you propose the A/B. The controls of a judge type with many lines, such as the class judge or the prevention judge, cost more than a full suite. State the estimate, and wait for the go of the person who runs the session where it is above the limits of `spending`, by `.claude/rules/session-work.md`, section 3.
