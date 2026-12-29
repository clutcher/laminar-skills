import fs from "node:fs";
import path from "node:path";
import { ruledSentencesOf } from "../checks/ruledSentences.mjs";
import { BODY_FILE_GIVEN_BY_AGENT_NAME_MAP, check, listAgentNames, listListedAgentFiles, listListedAgentNames, MAINTAINER_CONFIG, PLUGIN_ROOT, readAgentFilesByName, readBodyOfAgent, readToolsOfAgent, REPO, SKILL } from "./fake-run-setup.mjs";

const RULED_SENTENCES = ruledSentencesOf(fs.readFileSync(path.join(REPO, MAINTAINER_CONFIG.bodyForm.ruledSentences), "utf8"));
const readRuledSentence = name => {
  const ruled = RULED_SENTENCES.find(row => row.name === name);
  if (!ruled) throw new Error(`${MAINTAINER_CONFIG.bodyForm.ruledSentences} holds no ruled sentence named ${name}`);
  return ruled.text;
};

const CHECKS_FOLDER = path.join(SKILL, "analyse-abstractions");
const REVIEW_SCRIPTS = path.join(SKILL, "scripts");
const AGENTS_OF_THE_REVIEW = JSON.parse(fs.readFileSync(`${REVIEW_SCRIPTS}/review/judges/agents-of-the-review.json`, "utf8"));
const { chooseChecksOfTheList } = await import(`${REVIEW_SCRIPTS}/cli/AskedChecks.mjs`);
const { readChecksOfTheFolder } = await import(`${REVIEW_SCRIPTS}/checks/CheckFolder.mjs`);
const { CHECKS_BY_FAILURE } = await import(`${SKILL}/analyse-abstractions/ChecksByFailure.mjs`);
const { TEXT_QUESTIONS } = await import(`${REVIEW_SCRIPTS}/document/abstractions/text/TextQuestions.mjs`);
const { LINES_OF_A_LIST_PAGE } = await import(`${REVIEW_SCRIPTS}/review/judges/messages/ListFile.mjs`);
const { MIN_LITERAL_PREFIX } = await import(`${REVIEW_SCRIPTS}/review/judges/io/IoRules.mjs`);
const { READ_AT_LINES_BELOW } = await import(`${REVIEW_SCRIPTS}/review/prepare/abstractions/walks/declarations/ProductionReadings.mjs`);
const { MAX_CALLED_BODY_LINES, MAX_CALLING_METHODS } = await import(`${REVIEW_SCRIPTS}/review/prepare/abstractions/slices/CodeSlice.mjs`);
const { FIRST_PAGE_BEST, FIRST_PAGE_ENTRY_BOUNDARY_TESTS: FIRST_PAGE_ENTRY_NAMED } = await import(`${REVIEW_SCRIPTS}/review/prepare/abstractions/walks/testing/TestReachWalk.mjs`);
const { MAX_MINIFIED_LINE } = await import(`${REVIEW_SCRIPTS}/code/inputs/repository/RepositoryFileKinds.mjs`);
const { WINDOW_LINES } = await import(`${REVIEW_SCRIPTS}/code/extract/abstractions/method/generic/measures/CodeWindows.mjs`);
const { MIN_SHARED_STEMS } = await import(`${REVIEW_SCRIPTS}/review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs`);
const { CHAIN_DEPTH } = await import(`${REVIEW_SCRIPTS}/review/prepare/abstractions/walks/CallChainsWalk.mjs`);

const listedAgentFiles = listListedAgentFiles();
const listedAgentNames = listListedAgentNames();
const agentFilesOnDisk = [...readAgentFilesByName().values()].sort();
const namesOfTheReviewAgents = AGENTS_OF_THE_REVIEW.map(({ role }) => `review-${role}`);
const DESIGN_AGENT_NAMES = ["design-answer-check", "design-build", "design-forecaster", "design-writer", "design-self-check"];
const stepsOfTheQuestions = chooseChecksOfTheList(await readChecksOfTheFolder(CHECKS_FOLDER), CHECKS_BY_FAILURE, CHECKS_FOLDER).flatMap(({ steps }) => Object.values(steps));
const questionNames = [...new Set([...stepsOfTheQuestions, ...Object.values(TEXT_QUESTIONS)].map(({ ask }) => ask))];
const namesOfTheQuestionAgents = questionNames.map(question => `abstraction-review-${question.toLowerCase()}`);
const namesOfTheKnownAgents = [...namesOfTheReviewAgents, ...DESIGN_AGENT_NAMES, ...namesOfTheQuestionAgents];
const agentsNothingAsks = [...listedAgentNames].filter(name => !namesOfTheKnownAgents.includes(name));
const agentsNotListed = namesOfTheKnownAgents.filter(name => !listedAgentNames.has(name));
const JUDGE_COUNT = 20;
check(`the manifest's agents list names every agent file and no other, ${namesOfTheKnownAgents.length} in all, with the ${JUDGE_COUNT} judges, the 2 screens, the answer finder, the refuter and the verifier of the code review, the 5 agents of the skill design and the agent of each question that a step or a text question asks`,
  listedAgentFiles.length === namesOfTheKnownAgents.length && JSON.stringify(listedAgentFiles) === JSON.stringify(agentFilesOnDisk)
  && namesOfTheReviewAgents.length === JUDGE_COUNT + 5 && namesOfTheReviewAgents.filter(name => name.startsWith("review-judge-")).length === JUDGE_COUNT
  && agentsNothingAsks.length === 0 && agentsNotListed.length === 0,
  [...agentsNothingAsks.map(name => `nothing asks ${name}`), ...agentsNotListed.map(name => `${name} is not listed`)].join(", ") || `${listedAgentFiles.length} listed, ${agentFilesOnDisk.length} on disk`);

const readFrontmatter = (agentName, field) => (new RegExp(`^${field}: (\\S+)$`, "m").exec(readBodyOfAgent(agentName)) || [])[1];
const settingsAstray = AGENTS_OF_THE_REVIEW.flatMap(({ role, model, effort }) => Object.entries({ model, effort })
  .filter(([field, value]) => readFrontmatter(`review-${role}`, field) !== value)
  .map(([field, value]) => `${role} ${field} ${value} against ${readFrontmatter(`review-${role}`, field)}`));
check("every model and effort that the code review gives an agent is the model and the effort of the file of that agent",
  settingsAstray.length === 0, settingsAstray.join(", ") || `${AGENTS_OF_THE_REVIEW.length} role(s)`);


const THE_JUDGE_BODIES = listAgentNames().filter(name => name.startsWith("review-judge-"));
const THE_READ_STEP = readRuledSentence("The Read step");
const THE_CONFIDENCE_RULE = readRuledSentence("The confidence rule");
const THE_RETIRED_DIRECTION_RESTRAINT = "Never propose a split, an interface or a case for a change the code and the repository do not show.";
const sectionOfBody = (name, heading) => {
  const held = [];
  let inside = false;
  for (const line of readBodyOfAgent(name).split("\n")) {
    if (line.startsWith("## ")) {
      if (inside) break;
      inside = line.trim() === heading;
      if (inside) held.push(line);
      continue;
    }
    if (inside) held.push(line);
  }
  return held.join("\n").trim();
};
const THE_ONLY_SOURCE = readRuledSentence("The code under review is your only source");
const bodiesMissing = () => THE_JUDGE_BODIES.filter(name => !readBodyOfAgent(name).includes(THE_READ_STEP)
  || !sectionOfBody(name, "## When to report").includes(THE_CONFIDENCE_RULE)
  || readBodyOfAgent(name).includes(THE_RETIRED_DIRECTION_RESTRAINT)
  || sectionOfBody(name, "## The code under review is your only source") !== THE_ONLY_SOURCE);
check("the 3 shared blocks are word for word the same in every judge body, and no judge body holds the retired direction restraint",
  THE_JUDGE_BODIES.length === 20 && bodiesMissing().length === 0,
  bodiesMissing().join(", ") || `${THE_JUDGE_BODIES.length} judge bodies carry the Read step, the confidence rule under When to report and the only-source block, and none the direction restraint`);

const THE_BOOK_EXAMPLES_OUTSIDE_A_QUOTE = [
  "in/", "app/", "out/", "domain/", "app/api/", "app/spi/", "app/domain/",
  "LoyaltyDiscount", "BulkDiscount", "ProductService", "ProductRecommendationService", "Helper", "Mapper", "Builder", "Repository",
  "orderMapper.map(request)", "OrderServiceCancelOrderTest", "shippingStreet", "shippingCity",
  "execute", "process", "map", "get", "should", "current",
  "validateOrder", "toCustomer", "validateCart", "chargePayment", "loopItemsCheckStockAndReserve",
];
const THE_LABELS_A_STANDARDS_ENTRY_NAMES = [
  "Test friction", "partial substitute", "substitute returns substitute", "setup grew", "private method reached",
  "createdSubfolders", "subfolder:", "(extended)", "no prediction possible",
  "moduleShape", "boundaryCrossings", "exposedDomainTypes", "appImportsInOut", "spiImplementedInsideApp", "innerAbstractionCount", "inner abstractions",
  "Shared by every method", "member group none",
];
const THE_INVENTED_EXAMPLES_AWAITING_THE_AUTHOR = [];
const codeSpansOutsideABookQuote = line => {
  const spans = [];
  let inQuote = false;
  let inCode = false;
  let held = "";
  for (const character of line) {
    if (inCode) {
      if (character === "`") { inCode = false; if (!inQuote) spans.push(held); held = ""; } else held += character;
      continue;
    }
    if (character === "`") inCode = true;
    else if (character === '"') inQuote = !inQuote;
  }
  return spans;
};
const rulesHeadingOf = name => readBodyOfAgent(name).split("\n").find(line => /^## .+ rules$/.test(line.trim()))?.trim();
const THE_FORM_BODIES = [...THE_JUDGE_BODIES, "review-verifier"];
const codeSpansOfRules = () => THE_FORM_BODIES.flatMap(name => sectionOfBody(name, rulesHeadingOf(name) || "")
  .split("\n").filter(line => !line.startsWith("#"))
  .flatMap(line => codeSpansOutsideABookQuote(line).map(span => ({ name, span }))));
const allowedOutsideAQuote = new Set([...THE_BOOK_EXAMPLES_OUTSIDE_A_QUOTE, ...THE_LABELS_A_STANDARDS_ENTRY_NAMES]);
const spansNotAllowed = codeSpansOfRules().filter(({ span }) => !allowedOutsideAQuote.has(span));
const spansNewlyInvented = spansNotAllowed.filter(({ span }) => !THE_INVENTED_EXAMPLES_AWAITING_THE_AUTHOR.includes(span));
check("no rules entry of a judge body or of the verifier holds a code span outside a book quote, except a book example or a label of the code under review",
  THE_FORM_BODIES.every(name => rulesHeadingOf(name)) && spansNewlyInvented.length === 0,
  spansNewlyInvented.map(({ name, span }) => `${name}: \`${span}\``).join(", ")
    || `${codeSpansOfRules().length} span(s) read; awaiting the author: ${spansNotAllowed.map(({ name, span }) => `${name.replace("review-judge-", "")} \`${span}\``).join(", ") || "none"}`);

const THE_REWRITTEN_BODIES = ["review-judge-simplicity-method"];
const THE_REWRITTEN_BODIES_AWAITING_THEIR_A_B = ["review-judge-simplicity-method"].filter(name => !BODY_FILE_GIVEN_BY_AGENT_NAME_MAP.has(name));
const isRewrittenAndApplied = name => THE_REWRITTEN_BODIES.includes(name) && !THE_REWRITTEN_BODIES_AWAITING_THEIR_A_B.includes(name);
const codeSpansOfALine = line => [...line.matchAll(/`([^`]*)`/g)].map(found => found[1]);
const codeSpansOfRewrittenRules = THE_REWRITTEN_BODIES.flatMap(name => sectionOfBody(name, rulesHeadingOf(name) || "")
  .split("\n").filter(line => !line.startsWith("#"))
  .flatMap(codeSpansOfALine)
  .filter(span => !THE_LABELS_A_STANDARDS_ENTRY_NAMES.includes(span))
  .map(span => ({ name, span })));
const codeInAppliedRewrites = codeSpansOfRewrittenRules.filter(({ name }) => isRewrittenAndApplied(name));
const codeCountOf = name => codeSpansOfRewrittenRules.filter(held => held.name === name).length;
check("no rules entry of a rewritten judge body holds a code span, not even inside a book quote, except a label of the code under review",
  THE_REWRITTEN_BODIES.every(name => rulesHeadingOf(name)) && codeInAppliedRewrites.length === 0,
  codeInAppliedRewrites.map(({ name, span }) => `${name}: \`${span}\``).join(", ")
    || `${THE_REWRITTEN_BODIES.filter(isRewrittenAndApplied).length} rewritten body(ies) applied and clean; awaiting their A/B: ${THE_REWRITTEN_BODIES_AWAITING_THEIR_A_B.map(name => `${name.replace("review-judge-", "")} (${codeCountOf(name)} code span(s) in the body read now)`).join(", ") || "none"}`);

const WORDS_HEADING = "### Words";
const subsectionsOfRules = name => sectionOfBody(name, rulesHeadingOf(name) || "").split("\n").filter(line => line.startsWith("### "));
const wordEntriesOf = name => {
  const lines = sectionOfBody(name, rulesHeadingOf(name) || "").split("\n");
  const from = lines.indexOf(WORDS_HEADING);
  if (from < 0) return [];
  const rest = lines.slice(from + 1);
  const to = rest.findIndex(line => line.startsWith("### "));
  return (to < 0 ? rest : rest.slice(0, to)).filter(line => line.startsWith("- "));
};
const wordOfEntry = entry => entry.slice(2, entry.indexOf(":"));
const readsOnlyBookQuotes = entry => /^"[^"]+"\.?( "[^"]+"\.?)*$/.test(entry.slice(entry.indexOf(":") + 1).trim());
const wordEntries = THE_FORM_BODIES.flatMap(name => wordEntriesOf(name).map(entry => ({ name, entry, word: wordOfEntry(entry) })));
const wordGroupOf = ({ name, word }) => `${word} in the ${isRewrittenAndApplied(name) ? "rewritten" : "other"} bodies`;
const wordsReadDifferently = [...new Set(wordEntries.map(wordGroupOf))]
  .filter(group => new Set(wordEntries.filter(held => wordGroupOf(held) === group).map(held => held.entry)).size > 1);
const bodiesWithWordsNotFirst = THE_FORM_BODIES.filter(name => subsectionsOfRules(name).includes(WORDS_HEADING) && subsectionsOfRules(name)[0] !== WORDS_HEADING);
const wordEntriesNotQuotes = wordEntries.filter(({ entry }) => !readsOnlyBookQuotes(entry));
check("a word defined in more than 1 body reads the same in each, every Words entry holds only book sentences, and Words is the first subsection of its rules",
  wordsReadDifferently.length === 0 && bodiesWithWordsNotFirst.length === 0 && wordEntriesNotQuotes.length === 0,
  [...wordsReadDifferently.map(word => `read differently: ${word}`), ...bodiesWithWordsNotFirst.map(name => `Words not first: ${name}`), ...wordEntriesNotQuotes.map(({ name, word }) => `not only quotes: ${name} ${word}`)].join(", ")
    || `${wordEntries.length} word entries in ${new Set(wordEntries.map(({ name }) => name)).size} body(ies)`);

const THE_AGENT_THAT_SEARCHES = "review-answer-finder";
check("no agent of the review runs a command, the answer finder alone searches, and every other agent only reads",
  listAgentNames().filter(name => name.startsWith("review-")).every(name => readToolsOfAgent(name).join(",") === (name === THE_AGENT_THAT_SEARCHES ? "Read,Grep,Glob" : "Read")),
  listAgentNames().filter(name => name.startsWith("review-")).map(name => `${name} [${readToolsOfAgent(name).join(" ")}]`).join(", "));

const DECISION_BODY = readBodyOfAgent("review-judge-simplicity-decision");
const TEST_PLAN_BODY = readBodyOfAgent("review-judge-correctness-test-plan");
const TEST_METHOD_BODY = readBodyOfAgent("review-judge-correctness-simplicity-test-method");
const pagingWords = lines => `A page is ${lines} lines: Read with \`offset\` 1 and \`limit\` ${lines}, then \`offset\` ${lines + 1} and \`limit\` ${lines}`;
const STATED_CONSTANTS = [
  ["the page size in the decision body", DECISION_BODY.includes(pagingWords(LINES_OF_A_LIST_PAGE))],
  ["the page size in the test plan body", TEST_PLAN_BODY.includes(pagingWords(LINES_OF_A_LIST_PAGE)) && TEST_PLAN_BODY.includes(`in the same pages of ${LINES_OF_A_LIST_PAGE} lines`)],
  ["the first page mix", TEST_PLAN_BODY.includes(`the best ${FIRST_PAGE_BEST} tests, then the best ${FIRST_PAGE_ENTRY_NAMED} of the tests left`)],
  ["the longest line of a minified file", [DECISION_BODY, TEST_PLAN_BODY].every(body => body.includes(`longest line is longer than ${MAX_MINIFIED_LINE} characters`))],
  ["the page size in the test method body", TEST_METHOD_BODY.includes(pagingWords(LINES_OF_A_LIST_PAGE))],
  ["the lines below a reading line", TEST_METHOD_BODY.includes(`the next ${READ_AT_LINES_BELOW} lines of the same file`)],
  ["the methods and lines of a called body", TEST_METHOD_BODY.includes(`up to ${MAX_CALLING_METHODS} methods of that class that the test method calls, at most ${MAX_CALLED_BODY_LINES} lines a method`) && TEST_METHOD_BODY.includes(`where they fit in the same ${MAX_CALLED_BODY_LINES} lines`)],
  ["the shared word stems", DECISION_BODY.includes(`at least ${MIN_SHARED_STEMS} word stems`)],
  ["the lines of a window", DECISION_BODY.includes(`whose ${WINDOW_LINES} lines have the same shape`)],
  ["the depth of a chain walk", readBodyOfAgent("review-judge-design-over-extraction").includes(`${CHAIN_DEPTH} steps at most`)],
  ["the literal start of a rule", readBodyOfAgent("review-screen-io").includes(`It starts with at least ${MIN_LITERAL_PREFIX} characters of that name before any \`*\` or \`?\``)],
];
check("every constant a body states is the constant the script uses",
  STATED_CONSTANTS.every(([, holds]) => holds),
  STATED_CONSTANTS.filter(([, holds]) => !holds).map(([name]) => name).join(", ")
    || `page ${LINES_OF_A_LIST_PAGE} lines, first page ${FIRST_PAGE_BEST} and ${FIRST_PAGE_ENTRY_NAMED}, minified past ${MAX_MINIFIED_LINE} characters, ${MIN_SHARED_STEMS} stems, ${WINDOW_LINES} lines a window, ${READ_AT_LINES_BELOW} lines below a reading line`);

const labelsQuotedBy = agent => [...new Set([...readBodyOfAgent(agent).matchAll(/`([^`]+)`/g)].map(found => found[1]).filter(span => /^[A-Z][A-Za-z ]*:$/.test(span) || span.startsWith("· ")))];
const FRICTION_LABELS = ["Test friction", "setup grew", "partial substitute", "substitute returns substitute", "private method reached"];
// The scripts that write what an agent reads: the message of a judge or a screen with the file it names, and the files of the second look.
const FOLDERS_OF_THE_MESSAGES = ["review/judges", "review/findings/second-look", "review/prepare/abstractions", "review/prepare/formats", "code/extract/abstractions"];
const writtenByTheScripts = FOLDERS_OF_THE_MESSAGES.map(folder => path.join(REVIEW_SCRIPTS, folder))
  .flatMap(folder => fs.readdirSync(folder, { recursive: true }).filter(file => file.endsWith(".mjs")).map(file => fs.readFileSync(path.join(folder, file), "utf8")))
  .join("\n");
const LABELS_BY_AGENT = [
  ["review-judge-design-scoped-parameters", ["Carried into", "Carried", "Read after carrying", "Operations of", "called by the operations above"]],
  ["review-judge-design-over-extraction", ["chain group", "Repository root", "Methods", "Stops", "Method", "start",
    "callers outside the group", "Called at", "Called at: none", "Stop", "Changed lines"]],
  ["review-judge-design-scoped-parameters", ["parameter type", "Type", "Members", "Added by the change", "none",
    "Operations of", "Operation", "parameter", "reads", "passed on", "not followed", "no body", "Same members", "Filled together", "Place", "Changed lines"]],
  ["review-judge-design-leaked-details", ["core operation", "Repository root", "Path", "Core", "imported by", "imports none of them",
    "no calls outside the process", "Operation", "implemented by", "Own output taken back", "Own output taken back: none", "Neighbors", "Neighbor", "Changed lines"]],
  ["review-judge-design-entry-boundary", ["entry boundary", "Repository root", "Kind", "GraphQL field", "REST endpoint", "Application", "Fields", "Endpoints",
    "Entry boundary", "created", "boundary changed", "the internals of the abstraction changed", "Same name on other types", "none", "Fill", "Fill: none found", "Served by", "Caller application",
    "query places", "call places", "read places", "Query", "Call", "Read", "decision", "Stopped", "query place limit", "call place limit", "read place limit", "Changed lines",
    "Condition call", "Declared above", "Declared in the file"]],
  ["review-judge-correctness-validate-at-the-boundary", ["Repository root", "Mode: patch", "Kind", "inner", "entry", "Entry methods", "Sinks", "Sinks: none", "Under review",
    "first", "Entry", "lines to the call", "signature and call lines", "Calls below the entry", "Calls below the entry: none", "Passed to", "called at line", "call", "on", "code", "Changed lines"]],
  ["review-judge-performance-io-paths", ["Repository root", "Mode: patch", "End method", "Reaching calls", "Loops", "End calls", "End calls:", "Reaching calls:",
    "line", "code", "down", "up", "loop", "first hop", "depth", "changed method", "changed call", "Example path", "Changed lines"]],
  ["review-screen-io", ["Repository root", "Mode: patch", "End calls",
    "I/O summary", "left over", "Groups:", "end calls", "also on", "Dependency files", "lines", "dependency lines", "repeated", "unresolved"]],
  ["review-judge-correctness-test-plan", ["Application", "Application: none found", "Language family", "Boundary group", "modules",
    "Repository root", "Mode: patch", "Change file", "Change file: none", "Tests file", "Tests file: none", "Names file",
    "Stops", "Stops: none", "minified skipped", "time limit", "step", "not searched", "names under",
    "path", "Branches on changed lines", "lines", "Methods", "Walked up from", "Supertypes", "Implementations", "Top classes", "Top classes: none",
    "Tests", "Tests: none", "Tests: unknown", "Slice", "Tests in the change", "Reaching tests outside the change",
    "Names from the change file", "Names from the tests file", "names: none", "exact file name", "stems", "steps", "for",
    "by name", "by supertype", "by implementation", "by file name", "no chain"]],
  ["review-judge-simplicity-decision", ["Place list", "Language family", "minified skipped", "Name stems of", "Literal", "Window of", "Identifier", "listed above",
    "Stopped: line limit", "same module", "no module found", "Repository root", "Mode: patch", "Module", "also"]],
  ["review-judge-correctness-simplicity-test-method", ["Declarations", "Declarations: none", "Stopped: limit", "Repository root", "Mode: patch",
    "Read at", "Read at: none", "Value", "Lines: none", "same module", "no module found", "interactionAssertion", "calledBodies"]],
  ["review-judge-simplicity-method", ["Test friction", "partial substitute", "substitute returns substitute", "Functions inside call arguments", "Functions inside a function", "depth", "inner", "outer"]],
  ["review-judge-simplicity-class", ["Declaration:", "Declaration: none", "nestedUsedBare", "(extended)", "file", ...FRICTION_LABELS]],
  ["review-judge-simplicity-module", ["Path from the source root", "moduleRoot", "root", "found as", "this folder", "the root", "inside the root", "root: none", "createdSubfolders", "subfolder: ", "fileList", "otherInnerAbstractions", "file list: from the change only", "imported by:", "Stopped: limit", "innerAbstractionCount", "inner abstractions", "files", "folders"]],
  ["review-judge-simplicity-module", ["moduleShape", "this folder", "the shape root", "the app", "an api folder", "an spi folder", "the api and spi folders", "an in folder", "an out folder", "the in and out folders", "hidden behind the boundary", "outside the shape",
    "boundaryCrossings", "reaches", "hidden in", "published by", "exposedDomainTypes", "named in", "used by", "used by no other module",
    "appImportsInOut", "imports", "from the in folder", "from the out folder", "from in or out code", "spiImplementedInsideApp", "implemented by", "inside the app"]],
  ["review-judge-design-leaked-details", ["in or out operation", "Repository root", "Path", "Side", "Operation", "Decision lines", "in", "Changed lines"]],
  ["review-judge-design-leaked-details", ["rebuilt value", "Repository root", "Path", "Value type", "Rebuilt by", "takes", "Calls outside the value", "Calls outside the value: none",
    "Called at", "Called at: none", "Other inner abstractions", "Other inner abstraction", "Changed lines"]],
  ["review-judge-simplicity-comment", ["Comments", "below", "size"]],
  ["review-judge-design-missing-boundary", ["member groups", "Repository root", "Path", "Class", "created", "Field", "line", "type", "not read", "Method", "exposed", "private",
    "reads", "writes", "takes", "returns", "calls types", "calls", "called by", "none", "member group", "member group none", "Shared by every method", "Member group", "methods", "fields", "types",
    "calls into", "at", "Test friction", "private method reached", "Slice", "---", "Changed lines"]],
  ["review-judge-design-type-per-variant", ["variant types", "Repository root", "Path", "Name pattern", "Type", "created", "boundary changed", "unchanged",
    "variant word", "Members", "at", "none", "Named together", "Named together: none", "Changed lines"]],
  ["review-refuter", labelsQuotedBy("review-refuter")],
  ["review-verifier", labelsQuotedBy("review-verifier")],
  ["review-screen-presence", ["abstractionId", "changedLines", "slice", "coreOperation", "inOutOperation"].map(key => `"${key}":`)],
];
// A script joins a label and its value where it writes them, so each of the 2 is looked for alone.
const isWrittenByAScript = label => label.split(": ").every(words => writtenByTheScripts.includes(words.replace(/[":]/g, "")));
const unquotedKey = label => label.replace(/^"(.*)":$/, "$1");
const labelsAstray = LABELS_BY_AGENT.flatMap(([agent, labels]) => labels
  .filter(label => !readBodyOfAgent(agent).includes(`\`${unquotedKey(label)}\``) || !isWrittenByAScript(label))
  .map(label => `${agent} ${unquotedKey(label)}`));
check("every label a body quotes stands word for word in the scripts that write what an agent reads",
  labelsAstray.length === 0,
  labelsAstray.join(", ") || `${LABELS_BY_AGENT.reduce((total, [, labels]) => total + labels.length, 0)} label(s) over ${LABELS_BY_AGENT.length} agent(s)`);
