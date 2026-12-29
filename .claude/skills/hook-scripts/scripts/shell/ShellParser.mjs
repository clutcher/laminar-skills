const WORD_END_CHARACTERS = new Set([" ", "\t", "\n", ";", "&", "|", "(", ")", "<", ">"]);
const SEPARATOR_OPERATORS = ["&&", "||", ";;", "|&", ";", "|", "&"];
const REDIRECT_OPERATORS = ["&>>", "&>", ">>", ">&", ">|", "<>", "<&", ">", "<"];
const DOUBLE_QUOTE_ESCAPES = new Set(["$", "`", "\"", "\\", "\n"]);
const VARIABLE_START_PATTERN = /[A-Za-z0-9_@*#?!$-]/;
const GLOB_CHARACTERS = new Set(["*", "?", "["]);
const HOME_CHARACTER = "~";

export function parseShellCommands(scriptText) {
  const parser = new ShellParser(scriptText);
  parser.parseCommandList(null);
  return parser.commands;
}

class ShellParser {
  #text;
  #index = 0;
  #pendingHeredocs = [];

  constructor(text) {
    this.#text = text;
    this.commands = [];
  }

  parseCommandList(closingCharacter) {
    let command = newCommand();

    while (this.#index < this.#text.length) {
      const character = this.#text[this.#index];

      if (character === closingCharacter) {
        this.#index += 1;
        break;
      }

      if (character === " " || character === "\t") {
        this.#index += 1;
      } else if (this.#text.startsWith("\\\n", this.#index)) {
        this.#index += 2;
      } else if (character === "\n") {
        this.#index += 1;
        command = this.#finishCommand(command);
        this.#readPendingHeredocBodies();
      } else if (character === "#") {
        this.#skipComment();
      } else if (this.#startsProcessSubstitution()) {
        this.#index += 2;
        this.parseCommandList(")");
      } else if (character === "(" || character === ")") {
        this.#index += 1;
        command = this.#finishCommand(command);
      } else if (this.#text.startsWith("<<<", this.#index)) {
        this.#index += 3;
        command.hereStrings.push(this.#readWordAfterSpaces().text);
      } else if (this.#text.startsWith("<<", this.#index)) {
        this.#readHeredocStart(command);
      } else if (this.#readRedirect(command)) {
        continue;
      } else if (this.#readSeparator()) {
        command = this.#finishCommand(command);
      } else {
        command.words.push(this.#readWord());
      }
    }

    this.#finishCommand(command);
  }

  #finishCommand(command) {
    if (command.words.length > 0 || command.heredocs.length > 0 || command.hereStrings.length > 0) {
      this.commands.push(command);
    }

    return newCommand();
  }

  #skipComment() {
    const lineEnd = this.#text.indexOf("\n", this.#index);
    this.#index = lineEnd === -1 ? this.#text.length : lineEnd;
  }

  #startsProcessSubstitution() {
    return this.#text.startsWith("<(", this.#index) || this.#text.startsWith(">(", this.#index);
  }

  #readSeparator() {
    const separator = SEPARATOR_OPERATORS.find((operator) => this.#text.startsWith(operator, this.#index));

    if (!separator) {
      return false;
    }

    this.#index += separator.length;
    return true;
  }

  #readRedirect(command) {
    const redirect = REDIRECT_OPERATORS.find((operator) => this.#text.startsWith(operator, this.#index));

    if (!redirect) {
      return false;
    }

    const lastWord = command.words.at(-1);

    if (lastWord && /^\d+$/.test(lastWord.text) && lastWord.endIndex === this.#index) {
      command.words.pop();
    }

    this.#index += redirect.length;
    this.#readWordAfterSpaces();
    return true;
  }

  #readHeredocStart(command) {
    this.#index += 2;
    const stripsTabs = this.#text[this.#index] === "-";

    if (stripsTabs) {
      this.#index += 1;
    }

    const delimiterWord = this.#readWordAfterSpaces();
    const heredoc = { delimiter: delimiterWord.text, quotedDelimiter: /['"\\]/.test(delimiterWord.rawText), stripsTabs, body: "" };
    command.heredocs.push(heredoc);
    this.#pendingHeredocs.push(heredoc);
  }

  #readPendingHeredocBodies() {
    for (const heredoc of this.#pendingHeredocs) {
      heredoc.body = this.#readHeredocBody(heredoc);
    }

    this.#pendingHeredocs = [];
  }

  #readHeredocBody({ delimiter, stripsTabs }) {
    const bodyLines = [];

    while (this.#index < this.#text.length) {
      const lineEnd = this.#text.indexOf("\n", this.#index);
      const line = this.#text.slice(this.#index, lineEnd === -1 ? this.#text.length : lineEnd);
      this.#index = lineEnd === -1 ? this.#text.length : lineEnd + 1;

      if ((stripsTabs ? line.replace(/^\t+/, "") : line) === delimiter) {
        break;
      }

      bodyLines.push(line);
    }

    return bodyLines.map((line) => `${line}\n`).join("");
  }

  #readWordAfterSpaces() {
    while (this.#text[this.#index] === " " || this.#text[this.#index] === "\t") {
      this.#index += 1;
    }

    return this.#readWord();
  }

  #readWord() {
    const startIndex = this.#index;
    const word = { text: "", expands: false, expandsHome: this.#text[this.#index] === HOME_CHARACTER, holdsGlob: false, startIndex, endIndex: this.#index };

    while (this.#index < this.#text.length && !WORD_END_CHARACTERS.has(this.#text[this.#index])) {
      this.#readWordPiece(word);
    }

    word.endIndex = this.#index;
    word.rawText = this.#text.slice(startIndex, this.#index);
    return word;
  }

  #readWordPiece(word) {
    const character = this.#text[this.#index];

    if (character === "\\") {
      word.text += this.#text[this.#index + 1] === "\n" ? "" : (this.#text[this.#index + 1] ?? "");
      this.#index += 2;
    } else if (character === "'") {
      const closingIndex = this.#closingIndexOf("'", this.#index + 1);
      word.text += this.#text.slice(this.#index + 1, closingIndex);
      this.#index = closingIndex + 1;
    } else if (character === "\"") {
      this.#index += 1;
      this.#readDoubleQuoted(word);
    } else if (!this.#readExpansion(word)) {
      word.holdsGlob ||= GLOB_CHARACTERS.has(character);
      word.text += character;
      this.#index += 1;
    }
  }

  #readDoubleQuoted(word) {
    while (this.#index < this.#text.length && this.#text[this.#index] !== "\"") {
      const character = this.#text[this.#index];

      if (character === "\\" && DOUBLE_QUOTE_ESCAPES.has(this.#text[this.#index + 1])) {
        word.text += this.#text[this.#index + 1] === "\n" ? "" : this.#text[this.#index + 1];
        this.#index += 2;
      } else if (!this.#readExpansion(word)) {
        word.text += character;
        this.#index += 1;
      }
    }

    this.#index += 1;
  }

  #readExpansion(word) {
    const character = this.#text[this.#index];
    const nextCharacter = this.#text[this.#index + 1];

    if (character === "`") {
      const closingIndex = this.#closingIndexOf("`", this.#index + 1);
      this.#addCommandsOfBackticks(this.#index + 1, closingIndex);
      this.#markExpansion(word, "`...`", closingIndex + 1);
      return true;
    }

    if (character !== "$") {
      return false;
    }

    if (this.#text.startsWith("$((", this.#index)) {
      this.#markExpansion(word, "$((...))", this.#closingIndexOf("))", this.#index + 3) + 2);
    } else if (nextCharacter === "(") {
      this.#index += 2;
      this.parseCommandList(")");
      this.#markExpansion(word, "$(...)", this.#index);
    } else if (nextCharacter === "{") {
      this.#markExpansion(word, "${...}", this.#closingIndexOf("}", this.#index + 2) + 1);
    } else if (nextCharacter !== undefined && VARIABLE_START_PATTERN.test(nextCharacter)) {
      word.expands = true;
      word.text += "$";
      this.#index += 1;
    } else {
      return false;
    }

    return true;
  }

  #addCommandsOfBackticks(startIndex, closingIndex) {
    for (const command of parseShellCommands(this.#text.slice(startIndex, closingIndex))) {
      command.words.forEach((word) => {
        word.startIndex += startIndex;
      });
      this.commands.push(command);
    }
  }

  #markExpansion(word, shownText, nextIndex) {
    word.expands = true;
    word.text += shownText;
    this.#index = nextIndex;
  }

  #closingIndexOf(closingText, fromIndex) {
    const closingIndex = this.#text.indexOf(closingText, fromIndex);
    return closingIndex === -1 ? this.#text.length : closingIndex;
  }
}

function newCommand() {
  return { words: [], heredocs: [], hereStrings: [] };
}
