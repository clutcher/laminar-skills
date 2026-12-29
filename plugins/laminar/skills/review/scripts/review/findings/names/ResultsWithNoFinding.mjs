// The verifier names a possible finding by its number. A number that its list does not hold becomes this result id, so the run can say which number it was.
const RESULT_WITH_NO_FINDING_PATTERN = /^possible finding (.+)$/;

export const createIdOfAnUnknownNumber = number => `possible finding ${number}`;

export const readUnknownNumber = resultId => RESULT_WITH_NO_FINDING_PATTERN.exec(resultId)?.[1];
