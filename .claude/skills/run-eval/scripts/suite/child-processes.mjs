import { spawn } from "node:child_process";

const OUTPUT_TAIL_CHARACTERS = 300;

export const collapsed = given => String(given || "").replace(/\s+/g, " ").trim();

export const getOutputTail = output => collapsed(output).slice(-OUTPUT_TAIL_CHARACTERS);

export function runNode(args, cacheFolder) {
  return new Promise(resolve => {
    const childProcess = spawn("node", args, { env: { ...process.env, XDG_CACHE_HOME: cacheFolder } });
    let stdout = "";
    let stderr = "";
    childProcess.stdout.on("data", chunk => { stdout += chunk; });
    childProcess.stderr.on("data", chunk => { stderr += chunk; });
    childProcess.on("error", error => resolve({ status: -1, stdout, stderr: `${stderr}${error.message}` }));
    childProcess.on("close", status => resolve({ status, stdout, stderr }));
  });
}

export async function runWithJobLimit(tasks, jobs) {
  const results = new Array(tasks.length);
  let next = 0;
  const runTasksInTurn = async () => {
    while (next < tasks.length) {
      const taken = next++;
      results[taken] = await tasks[taken]();
    }
  };
  const workers = Array.from({ length: Math.min(jobs, tasks.length) }, runTasksInTurn);
  await Promise.all(workers);
  return results;
}
