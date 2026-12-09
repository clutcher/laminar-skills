import { bannedStringsCheck } from "./bannedStrings.mjs";
import { bodyFormCheck } from "./bodyForm.mjs";
import { bookSliceCheck } from "./bookSlice.mjs";
import { citationsCheck } from "./citations.mjs";
import { clientWordsCheck } from "./clientWords.mjs";
import { forbiddenReferencesCheck } from "./forbiddenReferences.mjs";
import { frontmatterCheck } from "./frontmatter.mjs";
import { hardWrapCheck } from "./hardWrap.mjs";
import { homePathsCheck } from "./homePaths.mjs";
import { hostConstructsCheck } from "./hostConstructs.mjs";
import { manifestVersionsCheck } from "./manifestVersions.mjs";
import { quotesCheck } from "./quotes.mjs";
import { ruledSentencesCheck } from "./ruledSentences.mjs";
import { sizeCheck } from "./size.mjs";
import { stagedPrivateCheck } from "./stagedPrivate.mjs";
import { vocabularyConsistencyCheck } from "./vocabularyConsistency.mjs";
import { wordingTestRecordsCheck } from "./wordingTestRecords.mjs";
import { wordsCheck } from "./words.mjs";
import { wordsEntriesCheck } from "./wordsEntries.mjs";

export const CHECKS = [
  forbiddenReferencesCheck,
  bannedStringsCheck,
  clientWordsCheck,
  homePathsCheck,
  stagedPrivateCheck,
  manifestVersionsCheck,
  citationsCheck,
  quotesCheck,
  hardWrapCheck,
  sizeCheck,
  wordingTestRecordsCheck,
  bookSliceCheck,
  vocabularyConsistencyCheck,
  wordsCheck,
  bodyFormCheck,
  wordsEntriesCheck,
  ruledSentencesCheck,
  frontmatterCheck,
  hostConstructsCheck,
];
