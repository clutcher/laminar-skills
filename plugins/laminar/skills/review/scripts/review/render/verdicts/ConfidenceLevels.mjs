export const CONFIDENCE_LEVELS = Object.freeze(["high", "moderate", "low"]);

export const sitsBelow = (level, other) => CONFIDENCE_LEVELS.indexOf(level) > CONFIDENCE_LEVELS.indexOf(other);
