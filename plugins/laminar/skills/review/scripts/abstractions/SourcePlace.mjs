const DOCUMENT_SOURCE_PATTERN = /\.(md|markdown|mdx|txt|adoc|rst)$/i;

export const isAPlaceInCode = ({ source }) => !DOCUMENT_SOURCE_PATTERN.test(source);

export const readHeading = ({ heading = "" }) => heading;

export const readLastLine = ({ fromLine, toLine = fromLine }) => toLine;

export const createKeyOfTheTextInItsPlace = ({ text, place }) => JSON.stringify([text, place.source, place.fromLine, readLastLine(place)]);

export const createPlaceWithItsLastLine = place => (place.fromLine === undefined || place.toLine !== undefined ? place : { ...place, toLine: readLastLine(place) });

export const createPlaceKey = place => `${place.source}:${place.fromLine}-${place.toLine}`;

// The places of a record of code hold all its lines, and a text on its name stands at the line of the name.
export const listPlaceKeysOf = ({ places, namePlace }) => new Set([...places, ...(namePlace === undefined ? [] : [createPlaceWithItsLastLine(namePlace)])].map(createPlaceKey));
