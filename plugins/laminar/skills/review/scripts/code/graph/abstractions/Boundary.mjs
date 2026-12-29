export const EXPOSED_SETS = Object.freeze({
  DECLARATIONS: "DECLARATIONS",
  RE_EXPORTS: "RE_EXPORTS",
  DECLARED_NAMES: "DECLARED_NAMES",
});

export class Boundary {
  constructor({ abstraction, name, signature = null, exposed = [], entryBoundaries = [], exits = [] }) {
    this.abstraction = abstraction;
    this.name = name;
    this.signature = signature;
    this.exposed = Object.freeze([...exposed]);
    this.entryBoundaries = Object.freeze([...entryBoundaries]);
    this.exits = Object.freeze([...exits]);
    Object.freeze(this);
  }
}
