import fs from "node:fs";
import vm from "node:vm";

const MAXIMUM_AGENTS = 1_000;

const MAXIMUM_ITEMS_OF_A_CALL = 4_096;

const MAXIMUM_BYTES_OF_A_SCRIPT = 524_288;

const EFFORTS = Object.freeze(["low", "medium", "high", "xhigh", "max"]);

const ISOLATIONS = Object.freeze(["worktree"]);

const META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;

const DETERMINISM_PRELUDE = `{
  const refuse = what => () => { throw new Error(what + " is not available in a workflow script"); };
  Math.random = refuse("Math.random()");
  globalThis.Date = new Proxy(Date, {
    apply: refuse("Date()"),
    construct: (target, given) => (given.length === 0 ? refuse("new Date()")() : Reflect.construct(target, given)),
    get: (target, key) => (key === "now" ? refuse("Date.now()") : Reflect.get(target, key)),
  });
}`;

const isAnObject = value => typeof value === "object" && value !== null && !Array.isArray(value);

const matchesAnObject = (value, { properties, required = [], additionalProperties }) =>
  isAnObject(value)
  && required.every(name => Object.hasOwn(value, name))
  && Object.entries(value).every(([name, held]) => (Object.hasOwn(properties, name) ? matchesTheSchema(held, properties[name]) : additionalProperties !== false));

const MATCH_BY_TYPE_MAP = new Map([
  ["string", value => typeof value === "string"],
  ["boolean", value => typeof value === "boolean"],
  ["integer", (value, { minimum }) => Number.isInteger(value) && (minimum === undefined || value >= minimum)],
  ["array", (value, { items }) => Array.isArray(value) && value.every(item => matchesTheSchema(item, items))],
  ["object", matchesAnObject],
]);

export function matchesTheSchema(value, schema) {
  if (schema.enum !== undefined && !schema.enum.includes(value)) return false;
  return MATCH_BY_TYPE_MAP.get(schema.type)(value, schema);
}

function stopOnASchemaThatTheToolRefuses({ type, properties, required = [] }) {
  if (type !== "object" || properties === undefined) throw new Error("the schema of agent() needs the type object with properties at its root");
  if (required.some(name => !Object.hasOwn(properties, name))) throw new Error("the schema of agent() requires a property that it does not declare");
}

function stopOnAnAgentCallThatTheToolRefuses(prompt, options, agentTypes, startedCount) {
  if (startedCount >= MAXIMUM_AGENTS) throw new Error(`1 workflow starts at most ${MAXIMUM_AGENTS} agents`);
  if (typeof prompt !== "string" || prompt === "") throw new Error("agent() takes a prompt that is a text");
  const { agentType, effort, isolation, schema } = options;
  if (agentType !== undefined && !agentTypes.has(agentType)) throw new Error(`agent() knows no agent type ${agentType}`);
  if (effort !== undefined && !EFFORTS.includes(effort)) throw new Error(`agent() knows no effort ${effort}`);
  if (isolation !== undefined && !ISOLATIONS.includes(isolation)) throw new Error(`agent() knows no isolation ${isolation}`);
  if (schema !== undefined) stopOnASchemaThatTheToolRefuses(schema);
}

function stopOnThunksThatTheToolRefuses(thunks) {
  if (!Array.isArray(thunks) || thunks.some(thunk => typeof thunk !== "function")) throw new Error("parallel() takes a list of functions");
  if (thunks.length > MAXIMUM_ITEMS_OF_A_CALL) throw new Error(`parallel() takes at most ${MAXIMUM_ITEMS_OF_A_CALL} items`);
}

function readWorkflowScript(scriptFile) {
  const source = fs.readFileSync(scriptFile, "utf8");
  if (Buffer.byteLength(source) > MAXIMUM_BYTES_OF_A_SCRIPT) throw new Error(`${scriptFile} is over the ${MAXIMUM_BYTES_OF_A_SCRIPT} bytes of a workflow script`);
  const metaBlock = META_BLOCK.exec(source)?.[0];
  if (metaBlock === undefined) throw new Error(`${scriptFile} does not begin with a meta block`);

  const meta = vm.runInNewContext(`${metaBlock.replace("export ", "")}\nmeta`);
  if (!meta.name || !meta.description) throw new Error(`${scriptFile} names no name and description in its meta block`);
  return new vm.Script(`(async () => {\n${source.slice(metaBlock.length)}\n})()`, { filename: scriptFile });
}

// A new context holds no file access, no Node API and no dynamic import, as the sandbox of the Workflow tool.
function runScript(scriptFile, globals) {
  const context = vm.createContext({ ...globals });
  vm.runInContext(DETERMINISM_PRELUDE, context);
  return readWorkflowScript(scriptFile).runInContext(context);
}

const refuseASecondLevel = async () => {
  throw new Error("workflow() inside a child workflow is not allowed, because nesting is 1 level only");
};

// A saved workflow is known by its name only where the caller gives its script, and it is a child workflow as a loaded script is.
export async function runFakeWorkflow(scriptFile, args, { agentTypes, answerTheCall, scriptBySavedNameMap = new Map() }) {
  const agentCalls = [];
  const loadedScripts = [];
  const notes = [];

  const agent = async (prompt, options = {}) => {
    stopOnAnAgentCallThatTheToolRefuses(prompt, options, agentTypes, agentCalls.length);
    agentCalls.push({ prompt, options });
    const answer = answerTheCall(prompt, options);
    if (answer === null || answer === undefined) return null;
    if (options.schema !== undefined && !matchesTheSchema(answer, options.schema)) return null;
    return answer;
  };
  const parallel = async thunks => {
    stopOnThunksThatTheToolRefuses(thunks);
    return Promise.all(thunks.map(thunk => new Promise(resolve => resolve(thunk())).catch(() => null)));
  };
  // An item whose stage stops goes on as null and skips its later stages, as in the tool.
  const pipeline = (items, ...stages) => Promise.all(items.map(async (item, index) => {
    let result = item;
    for (const stage of stages) {
      try { result = await stage(result, item, index); } catch { return null; }
    }
    return result;
  }));
  const hooks = { agent, parallel, pipeline, phase: () => {}, log: message => notes.push(message) };
  const workflow = async (reference, loadedArgs) => {
    const scriptPath = scriptBySavedNameMap.get(reference) ?? reference?.scriptPath;
    if (typeof scriptPath !== "string") throw new Error(`the fake run knows no saved workflow ${reference}`);
    loadedScripts.push(scriptPath);
    return runScript(scriptPath, { ...hooks, args: loadedArgs, workflow: refuseASecondLevel });
  };

  const returned = await runScript(scriptFile, { ...hooks, args, workflow });
  return { returned: JSON.parse(JSON.stringify(returned ?? null)), agentCalls, loadedScripts, notes };
}
