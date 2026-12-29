export const stripLeadingDotSlash = file => String(file || "").replace(/^\.\//, "");

export const createPlaceKey = place => `${stripLeadingDotSlash(place.file)}::${place.shownName || ""}`;

export const createFileAndLineKey = (file, line) => `${stripLeadingDotSlash(file)}:${Number(line)}`;

export const collectCitedPlaceKeys = findings => new Set(findings.flatMap(finding => finding.citedLines || []).map(cited => createFileAndLineKey(cited.file, cited.line)));

export const createPlaceAndFirstOwnLineKey = finding => `${createPlaceKey(finding)}::${finding.ownLines ? finding.ownLines.from : ""}`;

// A judge names the lines of a place in a list or as 1 number.
export const listLinesOfThePlace = place => [].concat(place.lines || place.line || []).map(Number).filter(line => line > 0);

export const readFirstLineOfThePlace = place => listLinesOfThePlace(place).sort((left, right) => left - right)[0] || 0;
