const SHOWN_DIFFERENCES = 5;

const countBy = (values, readKey) => [...Map.groupBy(values, readKey)].map(([key, group]) => `${key}: ${group.length}`);

const isKnown = ({ knownAs }) => knownAs !== undefined;

class RowCounts {
  constructor(row) {
    this.row = row;
    this.compared = 0;
    this.runs = 0;
    this.differences = [];
  }

  add({ compared, differences }) {
    this.runs += 1;
    this.compared += compared;
    this.differences.push(...differences);
  }

  listUnknownDifferences() {
    return this.differences.filter(difference => !isKnown(difference));
  }

  // A row that compared nothing proves nothing, so it is red.
  isGreen() {
    return this.compared > 0 && this.listUnknownDifferences().length === 0 && this.findMissedCount() === undefined;
  }

  findMissedCount() {
    return this.row.findMissedCount?.({ compared: this.compared, differences: this.differences });
  }

  formatLines() {
    const unknown = this.listUnknownDifferences();
    const missedCount = this.findMissedCount();
    return [
      `${this.isGreen() ? "green" : "RED  "} ${this.row.name}: ${this.compared - this.differences.length} of ${this.compared} equal in ${this.runs} run(s), ${this.row.title}`,
      ...countBy(this.differences.filter(isKnown), ({ knownAs }) => knownAs).map(line => `        known: ${line}`),
      ...(missedCount === undefined ? [] : [`        ${missedCount}`]),
      ...countBy(unknown, ({ what }) => what).map(line => `        differs: ${line}`),
      ...unknown.slice(0, SHOWN_DIFFERENCES).map(({ run, what, detail }) => `          ${run} · ${what} · ${detail.split("\n")[0]}`),
    ];
  }
}

export class ProofReport {
  constructor(rows) {
    this.countsByRowNameMap = new Map(rows.map(row => [row.name, new RowCounts(row)]));
  }

  add({ results }) {
    for (const result of results) this.countsByRowNameMap.get(result.rowName).add(result);
  }

  listDifferences() {
    return Object.fromEntries([...this.countsByRowNameMap].map(([name, { differences }]) => [name, differences]));
  }

  isGreen() {
    return [...this.countsByRowNameMap.values()].every(counts => counts.isGreen());
  }

  isRedInEachRow() {
    return [...this.countsByRowNameMap.values()].every(counts => !counts.isGreen());
  }

  formatLines() {
    return [...this.countsByRowNameMap.values()].flatMap(counts => counts.formatLines());
  }
}
