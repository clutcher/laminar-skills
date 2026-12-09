import fs from "node:fs";
import path from "node:path";

export const TITLE_LIMIT = 100;
export const BODY_LIMIT = 500;
export const LITERAL_TITLE_REASON = "pass the title literally";
export const LONG_TITLE_REASON = `the title is longer than ${TITLE_LIMIT} characters`;

const CONVENTIONAL_TYPES = Object.freeze(["feat", "fix", "docs", "style", "refactor", "perf", "test", "build", "ci", "chore", "revert"]);
const CONVENTIONAL_TITLE = /^(?<type>[A-Za-z]+)(?<scope>\([^()]*\))?(?<breaking>!)?: (?<description>.*)$/;
const ATTRIBUTION_PATTERNS = Object.freeze([/co-authored-by\s*:/i, /claude-session\s*:/i, /generated\s+with\s+\[?claude\s+code/i, /claude\.ai\/code/i]);
const ATTRIBUTION_REASON = "the commit carries an attribution trailer or link; remove every Co-Authored-By, Claude-Session and Generated with Claude Code line and every claude.ai/code link, because the message holds only the title and the why";
const TRAILER_OPTION = "--trailer";
const MESSAGE_OPTIONS = new Set(["-m", "--message"]);
const FILE_OPTIONS = new Set(["-F", "--file"]);
const STANDARD_INPUT = "-";
const HEREDOC_SUBSTITUTION = /^"?\$\(\s*cat\s+<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1\s*\n([\s\S]*?)\n\s*\2\s*\n?\s*\)"?$/;
const EXPANDING_CHARACTERS = /[$`]/;

export function messageRefusalOf({ commitArguments, heredocs, hereStrings, workingFolder }) {
  const sources = messageSourcesOf(commitArguments);
  const readings = [];

  for (const source of sources) {
    const reading = source.kind === "file" ? readMessageFile(source.word, { heredocs, hereStrings, workingFolder }) : readMessageWord(source.word);

    if (reading.refusal) {
      return reading.refusal;
    }

    readings.push({ kind: source.kind, message: reading.message });
  }

  const message = joinMessage(readings);

  return message === null ? null : getFormatRefusal(getCleanedLines(message), getTrailerValues(commitArguments));
}

function joinMessage(readings) {
  const paragraphs = readings.filter((reading) => reading.kind === "message" && reading.message !== null).map((reading) => reading.message);

  if (paragraphs.length > 0) {
    return paragraphs.join("\n\n");
  }

  return readings.find((reading) => reading.kind === "file" && reading.message !== null)?.message ?? null;
}

function getTrailerValues(commitArguments) {
  const values = [];

  commitArguments.forEach((word, index) => {
    if (word.text === TRAILER_OPTION && commitArguments[index + 1]) {
      values.push(commitArguments[index + 1].text);
    } else if (word.text.startsWith(`${TRAILER_OPTION}=`)) {
      values.push(word.text.slice(TRAILER_OPTION.length + 1));
    }
  });

  return values;
}

function getCleanedLines(message) {
  const cleanedLines = [];

  for (const line of message.split("\n").map((rawLine) => rawLine.trimEnd())) {
    if (line !== "" || (cleanedLines.length > 0 && cleanedLines.at(-1) !== "")) {
      cleanedLines.push(line);
    }
  }

  while (cleanedLines.at(-1) === "") {
    cleanedLines.pop();
  }

  return cleanedLines;
}

function getFormatRefusal(cleanedLines, trailerValues) {
  if (cleanedLines.length === 0) {
    return null;
  }

  return getAttributionRefusal([cleanedLines.join("\n"), ...trailerValues]) ?? getTitleRefusal(cleanedLines[0]) ?? getShapeRefusal(cleanedLines);
}

function getAttributionRefusal(texts) {
  return texts.some((text) => ATTRIBUTION_PATTERNS.some((pattern) => pattern.test(text))) ? ATTRIBUTION_REASON : null;
}

function getTitleRefusal(title) {
  const match = title.match(CONVENTIONAL_TITLE);

  if (!match) {
    return `the title "${title}" is not a Conventional Commits title; write it as "<type>(<optional scope>)!: <description>", such as "fix(parser): reject empty input", with a type of ${CONVENTIONAL_TYPES.join(", ")}`;
  }

  const { type, scope, description } = match.groups;

  if (!CONVENTIONAL_TYPES.includes(type)) {
    return `the type "${type}" is not allowed; use one of ${CONVENTIONAL_TYPES.join(", ")}, in lower case`;
  }

  if (scope === "()") {
    return 'the scope is empty; remove the "()" or put a scope inside it';
  }

  if (description.trim() === "") {
    return 'the description after "<type>: " is empty';
  }

  if (description !== description.trim()) {
    return "the description has extra spaces; write exactly 1 space after the colon and none at the end";
  }

  if (description.endsWith(".")) {
    return `the title ends with a period; remove it: "${title.slice(0, -1)}"`;
  }

  return title.length > TITLE_LIMIT ? LONG_TITLE_REASON : null;
}

function getShapeRefusal(cleanedLines) {
  if (cleanedLines.length === 1) {
    return null;
  }

  if (cleanedLines[1] !== "") {
    return "the title is followed directly by text on the next line; put exactly 1 blank line between the title and the body, or make the message a single title line";
  }

  const body = cleanedLines.slice(2).join("\n");

  return body.length > BODY_LIMIT ? `the body is ${body.length} characters long and the limit is ${BODY_LIMIT}; keep only the reason a reader cannot get from the title or the diff, and drop any list of what changed` : null;
}

function messageSourcesOf(commitArguments) {
  const sources = [];

  commitArguments.forEach((word, index) => {
    const nextWord = commitArguments[index + 1];

    if (MESSAGE_OPTIONS.has(word.text) && nextWord) {
      sources.push({ kind: "message", word: nextWord });
    } else if (FILE_OPTIONS.has(word.text) && nextWord) {
      sources.push({ kind: "file", word: nextWord });
    } else if (/^-[A-Za-z]*m$/.test(word.text) && word.text !== "-m" && nextWord) {
      sources.push({ kind: "message", word: nextWord });
    } else if (word.text.startsWith("--message=")) {
      sources.push({ kind: "message", word: withoutPrefix(word, "--message=") });
    } else if (/^-m./.test(word.text)) {
      sources.push({ kind: "message", word: withoutPrefix(word, "-m") });
    } else if (word.text.startsWith("--file=")) {
      sources.push({ kind: "file", word: withoutPrefix(word, "--file=") });
    }
  });

  return sources;
}

function readMessageWord(word) {
  if (!word.expands) {
    return { message: word.text };
  }

  const heredoc = (word.rawText ?? "").match(HEREDOC_SUBSTITUTION);

  if (!heredoc) {
    return { refusal: LITERAL_TITLE_REASON };
  }

  const [, quote, , body] = heredoc;

  if (!quote && EXPANDING_CHARACTERS.test(body)) {
    return { refusal: LITERAL_TITLE_REASON };
  }

  return { message: body };
}

function readMessageFile(word, { heredocs, hereStrings, workingFolder }) {
  if (word.text === STANDARD_INPUT) {
    const standardInput = heredocs[0]?.body ?? hereStrings[0] ?? null;
    const expandsInside = heredocs[0] && !heredocs[0].quotedDelimiter && EXPANDING_CHARACTERS.test(heredocs[0].body);

    return expandsInside ? { refusal: LITERAL_TITLE_REASON } : { message: standardInput };
  }

  if (word.expands) {
    return { refusal: LITERAL_TITLE_REASON };
  }

  const messageFile = path.resolve(workingFolder, word.text);

  try {
    return { message: fs.readFileSync(messageFile, "utf8") };
  } catch {
    return { refusal: `the message file ${word.text} is not readable at gate time` };
  }
}

function withoutPrefix(word, prefix) {
  return { ...word, text: word.text.slice(prefix.length), rawText: (word.rawText ?? "").replace(prefix, "") };
}
