import { CheckDeclarationStop } from "./CheckDeclarationStop.mjs";
import { isPlainObject } from "../collections/PlainObject.mjs";

export class DeclarationKey {
  constructor(checkFile, keyPath = "") {
    this.checkFile = checkFile;
    this.keyPath = keyPath;
  }

  createInnerKey(name) {
    return new DeclarationKey(this.checkFile, this.keyPath === "" ? name : `${this.keyPath}.${name}`);
  }

  createStop(reason, options) {
    return new CheckDeclarationStop(`${this.checkFile}: the key "${this.keyPath}" ${reason}`, options);
  }

  callTheFunction(call) {
    try {
      return call();
    } catch (error) {
      if (error instanceof CheckDeclarationStop) throw error;
      throw this.createStop(`names a function that failed: ${error.message}`, { cause: error });
    }
  }

  readText(value) {
    if (typeof value !== "string" || value.trim() === "") throw this.createStop("takes 1 text");
    return value;
  }

  readList(value) {
    if (!Array.isArray(value) || value.length === 0) throw this.createStop("takes a list of 1 or more values");
    return value;
  }

  readCount(value) {
    if (!Number.isInteger(value) || value < 1) throw this.createStop("takes a whole number of 1 or more");
    return value;
  }

  readEntries(value) {
    if (!isPlainObject(value) || Object.keys(value).length === 0) throw this.createStop("takes an object with 1 or more keys");
    return Object.entries(value);
  }

  stopOnUnknownOrMissingKeys(value, requiredKeys, optionalKeys = []) {
    const knownKeys = [...requiredKeys, ...optionalKeys];
    for (const [name] of this.readEntries(value)) {
      if (!knownKeys.includes(name)) throw this.createInnerKey(name).createStop(`is unknown; the keys here are ${knownKeys.join(", ")}`);
    }
    for (const name of requiredKeys) {
      if (value[name] === undefined) throw this.createInnerKey(name).createStop("is missing");
    }
  }
}
