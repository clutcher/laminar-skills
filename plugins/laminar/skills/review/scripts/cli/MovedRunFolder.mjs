import path from "node:path";
import { listSavedAnswers } from "../ask/AnswerFolder.mjs";
import { findRunFolderOfTheMessage, writeWithSlashes } from "../ask/GivenFiles.mjs";
import { RunStop } from "./RunStop.mjs";

// The hash of a call holds its message, and a message names its files by their full path, so an answer is found only in the folder in which it was asked.
export function stopOnAMovedRunFolder(runFolder) {
  const askedFolders = listSavedAnswers(runFolder).map(({ call }) => findRunFolderOfTheMessage(call?.message ?? "")).filter(folder => folder !== undefined);
  const [askedFolder] = askedFolders;
  const presentFolder = writeWithSlashes(path.resolve(runFolder));
  if (askedFolder === undefined || askedFolders.includes(presentFolder)) return;

  throw new RunStop(`the run folder ${presentFolder} is a copy, or it was moved: its ${askedFolders.length} answer(s) were asked in ${askedFolder}, and none of them is found under another path, so every check would count as not answered; give --run ${askedFolder}, move the folder back to that path first where it is gone, or start a new run folder`);
}
