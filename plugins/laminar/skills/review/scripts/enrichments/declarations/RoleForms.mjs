import { ANY_NUMBER_OF_TIMES } from "../EnrichmentItems.mjs";

export const ABOUT_1_ABSTRACTION = Object.freeze({ targetIdCount: 1 });

// A role that an enrichment holds 1 time, 0 or 1 times, 1 or more times, and any number of times.
export const createSingleRole = (has = [], items = {}) => Object.freeze({ has, items });

export const createOptionalRole = (has = [], items = {}) => Object.freeze({ mayBeMissing: true, has, items });

export const createRepeatedRole = (has = [], items = {}) => Object.freeze({ times: ANY_NUMBER_OF_TIMES, has, items });

export const createOptionalRepeatedRole = (has = [], items = {}) => Object.freeze({ mayBeMissing: true, times: ANY_NUMBER_OF_TIMES, has, items });

export const addOptionalFields = (role, mayHave) => Object.freeze({ ...role, mayHave });

export const MARK = createOptionalRole();

export const NAMES = createOptionalRepeatedRole(["name"]);

export const LINES = createOptionalRepeatedRole(["place", "text"]);

export const MODULE_ROOT = createOptionalRole(["place"]);

export const NAMED_CALL = createSingleRole(["name"]);

// Something was found or could be found and is not here: name says what, value how many where somebody counted, text the words of a message.
export const LEFT_OUT = addOptionalFields(createOptionalRepeatedRole(), ["name", "value", "text"]);

// searchedOnlyThePatch says that only the files of the patch were read.
export const LIMITS_OF_A_SEARCH = Object.freeze({ leftOut: LEFT_OUT, searchedOnlyThePatch: MARK });
