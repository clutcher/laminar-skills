import { ABSTRACTIONS_FILE } from "../../abstractions/Abstraction.mjs";
import { RunFileStop } from "../../files/runFile.mjs";

// The stop of a writer that would put something into the file that has no form there, which no user can repair.
export class ReviewedAbstractionStop extends RunFileStop {
  constructor(fault) {
    super(`this is a fault of the plugin laminar and not of your code: ${fault}. The answers in returns/ are kept, so run the same command again after an update of the plugin`);
  }
}

export const stopOnAWordWithNoForm = (word, value) => {
  throw new ReviewedAbstractionStop(`the file has no form for the ${word} ${value}`);
};

export const stopOnTheFile = fault => {
  throw new ReviewedAbstractionStop(`${ABSTRACTIONS_FILE} ${fault}`);
};
