import { createPlantedAnswer } from "../../pass-sample/PlantedAnswers.mjs";
import { listPlantedRuns, listRunsOfTheSample, StoredReviewRuns } from "../sources/StoredReviewRuns.mjs";
import { MESSAGES } from "./StoredReviewRows.mjs";

const PRESENCE_SCREEN = "screen-presence";

const IO_SCREEN = "screen-io";

const NAME_OF_THE_RUN_WITH_A_SILENT_PRESENCE_SCREEN = "silent-screen";

// Runs that ask the screen of the I/O rules beside judges of every kind, and each of these judges reads other enrichments.
const RUNS_THAT_ASK_THE_IO_SCREEN = Object.freeze(["planted-fixture-looped-io-in-go", "core-port-takes-its-own-results-back-fixture"]);

const answerAllButTheIoScreen = (message, agentType, runFolder) => (agentType.endsWith(`-${IO_SCREEN}`) ? null : createPlantedAnswer(message, agentType, runFolder));

const selectTheRun = (runs, wantedName) => {
  const run = runs.find(({ name }) => name.endsWith(`/${wantedName}`));
  if (run === undefined) throw new Error(`the stored runs hold no run ${wantedName}`);
  return run;
};

class RunsWithASilentScreen extends StoredReviewRuns {
  constructor() {
    super();
    this.name = "runs-with-a-silent-screen";
    this.folderNames = ["sample", "planted", "present"];
    this.folderNamesOfTheSample = ["sample"];
  }

  listRuns({ folders, isOnTheSample }) {
    const runOfTheSample = { ...selectTheRun(listRunsOfTheSample(folders.sample), NAME_OF_THE_RUN_WITH_A_SILENT_PRESENCE_SCREEN), name: "planted/silent-screen", silentScreen: PRESENCE_SCREEN };
    if (isOnTheSample) return [runOfTheSample];

    const plantedRuns = listPlantedRuns(folders.planted);
    return [runOfTheSample, ...RUNS_THAT_ASK_THE_IO_SCREEN.map(name => ({ ...selectTheRun(plantedRuns, name), name: `silent-io-screen/${name}`, silentScreen: IO_SCREEN }))];
  }

  prepare() {}

  chooseAnswersOfToday() {
    return answerAllButTheIoScreen;
  }
}

const listCallsOfTheScreen = ({ storedCalls, run: { silentScreen } }) => storedCalls.filter(({ role }) => role === silentScreen);

export const SILENT_SCREEN = {
  name: "silent-screen",
  title: "a screen that gives no answer, on the presence questions or on the I/O rules: each judge that today asks without it runs",
  source: new RunsWithASilentScreen(),
  listComparisons: evidence => {
    const callsOfTheScreen = listCallsOfTheScreen(evidence);
    return [
      { what: "the silent screen is asked", expected: true, actual: callsOfTheScreen.length > 0 },
      { what: "answers of the silent screen", expected: 0, actual: callsOfTheScreen.filter(({ answer }) => answer).length },
      ...MESSAGES.listComparisons(evidence),
    ];
  },
  plantAFault: evidence => ({ ...evidence, sentCalls: evidence.sentCalls.slice(1) }),
};
