import { MessageChannel, receiveMessageOnPort, Worker } from "node:worker_threads";

const LONGEST_WAIT_MS = 300_000;

let worker;

function startTheWorker() {
  const started = new Worker(new URL("./command-line-worker.mjs", import.meta.url));
  started.unref();
  return started;
}

// Runs 1 command of the review as a user types it and waits for its end, so a test needs no await for a review that it only looks at. cacheFolder takes the place of the cache of the user.
export function runReviewCommandAndWait(words, workingFolder, { cacheFolder, standardInputText = "" }) {
  worker ??= startTheWorker();
  const doneFlag = new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT));
  const { port1: ownPort, port2: answerPort } = new MessageChannel();
  worker.postMessage({ words, workingFolder, standardInputText, cacheFolder, doneFlag, answerPort }, [answerPort]);

  if (Atomics.wait(doneFlag, 0, 0, LONGEST_WAIT_MS) === "timed-out") throw new Error(`no end of ${words.join(" ")} after ${LONGEST_WAIT_MS} ms`);
  const { message } = receiveMessageOnPort(ownPort);
  ownPort.close();
  if (message.error !== undefined) throw message.error;
  return message;
}
