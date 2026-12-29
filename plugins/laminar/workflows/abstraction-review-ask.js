export const meta = {
  name: 'abstraction-review-ask',
  description: 'Laminar review of any abstraction: load the calls of 1 stage from its stage files, or take them from the workflow that calls it, start 1 agent per call in parallel, with the agent, message and schema the call names and its model and effort unless the caller gives others, and return the answer of each call with its call hash',
  phases: [
    { title: 'Ask', detail: 'one agent per call of the stage files answers its message in the form of its schema; a call that returns nothing is asked 1 time more, and then stands in the return with the answer null' },
  ],
}

const ASK_ATTEMPTS = 2
const ASK_STALL_MS = 900000

const ROLE_OF_AN_AGENT = /:review-(.+)$/
const GROUPS_OF_ROLES = ['judge', 'screen']

// A value the caller gives for 1 role, or for the word of its group, moves the agents of that role off the value of their call.
function readSettingOf(call, given, setting) {
  const role = (ROLE_OF_AN_AGENT.exec(call.agentType) || [])[1] || ''
  const group = GROUPS_OF_ROLES.find(word => role.startsWith(`${word}-`)) || role
  return given[role] || given[group] || call[setting]
}

// A call that died stands in the return with no answer, so the script knows that it was asked. A call that the return leaves out was not asked to its end.
async function askTheCall(call) {
  const options = { agentType: call.agentType, model: readSettingOf(call, givenModels, 'model'), effort: readSettingOf(call, givenEffort, 'effort'), schema: call.schema, label: call.label, phase: 'Ask', stallMs: ASK_STALL_MS }
  for (let attempt = 1; attempt <= ASK_ATTEMPTS; attempt++) {
    const answer = await agent(call.message, options).catch(() => null)
    if (answer != null) return { callHash: call.callHash, answer }
  }
  log(`the call ${call.label} returned nothing in ${ASK_ATTEMPTS} attempts`)
  return { callHash: call.callHash, answer: null }
}

async function loadCalls(stageFiles) {
  const calls = []
  for (const stageFile of stageFiles) {
    let callsOfTheFile
    try {
      callsOfTheFile = await workflow({ scriptPath: stageFile })
    } catch (error) {
      return { stopped: `the call did not run: the stage file ${stageFile} could not be loaded (${error.message})` }
    }
    if (!Array.isArray(callsOfTheFile)) return { stopped: `the call did not run: the stage file ${stageFile} returns no list of calls` }
    calls.push(...callsOfTheFile)
  }
  return { calls }
}

const holdsSomething = list => Array.isArray(list) && list.length > 0

// A workflow that calls this one passes the calls it loaded, because a child workflow loads no file.
const { stageFiles, calls: givenCalls, models: givenModels = {}, effort: givenEffort = {} } = args ?? {}
if (!holdsSomething(stageFiles) && !holdsSomething(givenCalls)) return { stopped: 'the call did not run: it needs stageFiles, the paths of the stage files' }

const { stopped, calls } = holdsSomething(givenCalls) ? { calls: givenCalls } : await loadCalls(stageFiles)
if (stopped) return { stopped }

log(`${calls.length} call(s) to start`)
phase('Ask')

const answers = await parallel(calls.map(call => () => askTheCall(call)))

return { answers: answers.filter(Boolean) }
