import { formatKeyPath } from "./KeyPaths.mjs";

const ROOT_LINE = 0;

const VALUE_SEPARATOR = " | ";

class Key {
  constructor(segments, line, enclosingAbstraction) {
    this.segments = segments;
    this.path = formatKeyPath(segments);
    this.name = segments.length ? segments[segments.length - 1] : "";
    this.line = line;
    this.enclosingAbstraction = enclosingAbstraction;
    this.ownLines = new Set();
    this.values = [];
    this.innerAbstractionsByNameMap = new Map();
  }

  get innerAbstractions() {
    return [...this.innerAbstractionsByNameMap.values()];
  }

  get holdsInnerAbstractions() {
    return this.innerAbstractionsByNameMap.size > 0;
  }

  get isAtTheRoot() {
    return !this.enclosingAbstraction || !this.enclosingAbstraction.segments.length;
  }

  get value() {
    return this.values.join(VALUE_SEPARATOR);
  }

  get innerAbstractionNames() {
    return [...this.innerAbstractionsByNameMap.keys()];
  }

  listOwnLines() {
    return [...this.ownLines].sort((left, right) => left - right);
  }

  listLines() {
    const lines = new Set(this.ownLines);
    for (const innerAbstraction of this.innerAbstractions) for (const line of innerAbstraction.listLines()) lines.add(line);
    return [...lines].sort((left, right) => left - right);
  }

  findInnerAbstraction(name) {
    return this.innerAbstractionsByNameMap.get(name) || null;
  }

  findOrAddInnerAbstraction(name, line) {
    if (!this.innerAbstractionsByNameMap.has(name)) this.innerAbstractionsByNameMap.set(name, new Key([...this.segments, name], line, this));
    return this.innerAbstractionsByNameMap.get(name);
  }
}

export class KeyTree {
  constructor() {
    this.root = new Key([], ROOT_LINE, null);
    this.keysByPathMap = new Map();
  }

  static createFromKeyLines(keyLines) {
    const tree = new KeyTree();
    for (const keyLine of keyLines) tree.addKeyLine(keyLine);
    return tree;
  }

  addKeyLine({ segments, line, value = "", valueLines = [] }) {
    if (!segments.length) return;
    let key = this.root;
    for (const segment of segments) {
      key = key.findOrAddInnerAbstraction(segment, line);
      this.keysByPathMap.set(key.path, key);
    }
    key.ownLines.add(line);
    for (const valueLine of valueLines) key.ownLines.add(valueLine);
    if (value) key.values.push(value);
  }

  findKey(keyPath) {
    return this.keysByPathMap.get(keyPath) || null;
  }

  listKeys() {
    return [...this.keysByPathMap.values()];
  }
}
