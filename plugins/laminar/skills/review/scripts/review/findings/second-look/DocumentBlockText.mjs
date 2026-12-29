const formatDocumentLine = documentPath => `Document: ${documentPath}`;

const OPENS_THE_WHOLE_DOCUMENT = "The code under review below shows 1 piece of this document. Where the claim rests on a line it does not show, open the document at this path and read it whole; it counts as 1 file.";

// The rules of a judge tell a rule of the business from a description that the change adds, and in a document run every line counts as added.
const STATES_THE_RULES_OF_ITS_DOMAIN = "This document states the rules of its domain and is no code that a change adds, so a sentence, a table cell or a note in it that says what a state, a value or a combination must or must not hold is a line that states the rule, also where 1 state can follow the other later.";

const DEFINES_WHAT_A_THING_HOLDS = "A definition in this document says what a thing holds, and not what its name leads a reader to expect.";

export const formatDocumentBlocks = documentPaths => (documentPaths.length ? [[...documentPaths.map(formatDocumentLine), OPENS_THE_WHOLE_DOCUMENT, STATES_THE_RULES_OF_ITS_DOMAIN, DEFINES_WHAT_A_THING_HOLDS].join("\n")] : []);
