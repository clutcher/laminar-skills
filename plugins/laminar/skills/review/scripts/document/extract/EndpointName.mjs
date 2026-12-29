const METHOD = "(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE)";

const HOST = String.raw`(?:https?://[^\s/\x60|]+|\{\{[^{}\s]+\}\})`;

const PATH = String.raw`(?:/(?:\{[^{}\s]*\}|<[\w-]+>|[\w.~%$+@!*:-])*)+`;

const SEVERAL_METHODS = String.raw`${METHOD}(?:\s*(?:,|/|\bor\b|\band\b)\s*${METHOD})*`;

const NAME_PATTERN = new RegExp(String.raw`^(${METHOD})\s+(${HOST}?)(${PATH})(?:\?\S*)?$`);

const MENTION_PATTERN = new RegExp(String.raw`(?<![\w/-])(${SEVERAL_METHODS})\s+(${HOST}?${PATH})`, "g");

const METHOD_PATTERN = new RegExp(`^${METHOD}$`);

const EVERY_METHOD_PATTERN = new RegExp(METHOD, "g");

const LOCATION_PATTERN = new RegExp(`^${HOST}?${PATH}(?:\\?\\S*)?$`);

const PUNCTUATION_AT_THE_END_PATTERN = /[.!:*]+$/;

const NAME_MARKS_PATTERN = /[`*]/g;

const PLACEHOLDER_PATTERN = /\{[^{}]*\}|<[\w-]+>|(?<=\/):[\w-]+/g;

const ANY_PLACEHOLDER = "{}";

const removeSlashAtTheEnd = path => path.replace(/(?<=.)\/$/, "");

export const isAMethod = text => METHOD_PATTERN.test(text);

export const isALocation = text => LOCATION_PATTERN.test(text);

export const createEndpointName = (method, location) => `${method} ${location.replace(/\?.*$/s, "")}`;

export function readEndpointName(name) {
  const match = NAME_PATTERN.exec(name.replace(NAME_MARKS_PATTERN, "").trim());
  if (match === null) return undefined;
  const [, method, host, path] = match;
  return { method, location: `${host}${path}` };
}

export const isAnEndpointName = name => readEndpointName(name) !== undefined;

const createLocationKey = location => removeSlashAtTheEnd(location.replace(/^\{\{[^{}]+\}\}/, "").replace(PLACEHOLDER_PATTERN, ANY_PLACEHOLDER));

export function createEndpointKey(name) {
  const endpoint = readEndpointName(name);
  return endpoint === undefined ? undefined : `${endpoint.method} ${createLocationKey(endpoint.location)}`;
}

export function differOnlyByAPrefix(leftName, rightName) {
  const left = readEndpointName(leftName);
  const right = readEndpointName(rightName);
  if (left === undefined || right === undefined || left.method !== right.method) return false;

  const [shorter, longer] = [left, right].map(({ location }) => createLocationKey(location)).sort((first, second) => first.length - second.length);
  const prefix = longer.slice(0, longer.length - shorter.length);
  return shorter !== "/" && shorter !== longer && longer.endsWith(shorter) && !prefix.includes(ANY_PLACEHOLDER);
}

export const listPlaceholderNames = location => [...location.replace(/^\{\{[^{}]+\}\}/, "").matchAll(PLACEHOLDER_PATTERN)].map(([placeholder]) => placeholder.replace(/^[{<:+]+|[}>*?]+$/g, "")).filter(name => name !== "");

export function listEndpointNames(text) {
  const names = [...text.replace(NAME_MARKS_PATTERN, "").matchAll(MENTION_PATTERN)].flatMap(([, methods, location]) =>
    methods.match(EVERY_METHOD_PATTERN).map(method => createEndpointName(method, location.replace(PUNCTUATION_AT_THE_END_PATTERN, ""))));
  return [...new Set(names)];
}
