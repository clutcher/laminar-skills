export const meta = {
  name: 'suite-verify-batch',
  description: 'Eval suite driver: run the verify workflow of the review on many merged run folders, the waves of 1 run one after the other and the runs side by side',
  phases: [{ title: 'Verify' }],
}

const CHILD_WORKFLOW = 'laminar:laminar-review-verify'
const LOADED_RETURN_FILE = 'merge-return.workflow.js'
const ATTEMPTS = 2

const isUsableReturn = returned => Boolean(returned) && typeof returned === 'object' && Object.keys(returned).length > 0 && !returned.stopped

const describeError = error => String(error && error.message ? error.message : error)

function describeFailure(returned) {
  if (!returned) return 'no return'
  if (returned.stopped) return `stopped: ${returned.stopped}`
  return 'empty return'
}

async function loadMerged(runFolder) {
  try {
    const merged = await workflow({ scriptPath: `${runFolder}/${LOADED_RETURN_FILE}` })
    return merged ? { merged } : { error: `${LOADED_RETURN_FILE} gave no object` }
  } catch (error) {
    return { error: `${LOADED_RETURN_FILE} could not be loaded: ${describeError(error)}` }
  }
}

async function callWave(runFolder, merged, wave, waveCount) {
  const argsForCall = { runFolder, merged, ...(waveCount > 1 ? { wave } : {}) }
  let lastError = ''
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const returned = await workflow(CHILD_WORKFLOW, argsForCall)
      if (isUsableReturn(returned)) return { result: returned }
      lastError = describeFailure(returned)
    } catch (error) {
      lastError = describeError(error)
    }
  }

  return { error: `wave ${wave}: ${lastError}` }
}

async function verifyRun(item) {
  const loaded = await loadMerged(item.runFolder)
  if (loaded.error) return { runFolder: item.runFolder, results: [], error: loaded.error }

  const waveCount = item.waves > 1 ? item.waves : 1
  const results = []
  for (let wave = 1; wave <= waveCount; wave++) {
    const called = await callWave(item.runFolder, loaded.merged, wave, waveCount)
    if (called.error) return { runFolder: item.runFolder, results, error: called.error }
    results.push(called.result)
  }

  return { runFolder: item.runFolder, results, error: null }
}

// Takes either items: [{runFolder, waves}] or the compact form root, cases: [name] and waves: {name: N} with 1 as its default.
function readItems(given) {
  if (!given) return []
  if (Array.isArray(given.items)) return given.items
  const waveCountsMap = given.waves || {}
  return (given.cases || []).map(name => ({ runFolder: `${given.root}/${name}`, waves: waveCountsMap[name] || 1 }))
}

const items = readItems(args)
let finished = 0
phase('Verify')
const runs = await parallel(items.map((item, index) => async () => {
  const verified = await verifyRun(item)
  finished += 1
  log(`run ${index + 1} finished (${finished}/${items.length})${verified.error ? `, failed: ${verified.error}` : ''}: ${item.runFolder}`)
  return verified
}))

return { runs }
