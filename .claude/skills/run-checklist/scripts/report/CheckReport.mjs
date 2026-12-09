export const DEFECT = "DEFECT";
export const INFORMATIONAL = "INFORMATIONAL";
export const ADVISORY = "ADVISORY";
export const BOOK_NOT_FOUND = "the book was not found";

const EXIT_NO_DEFECTS = 0;
const EXIT_DEFECTS = 1;

export class CheckReport {
  #items = [];
  #categoriesByClass = new Map();
  #filesReadByCheck = new Map();
  #skipReasonsByCheck = new Map();
  #notesByCheck = new Map();

  recorderFor(check, checkSeverity, classSeverities = {}) {
    for (const [className, category] of Object.entries(check.classes)) {
      const severity = classSeverities[className] ?? checkSeverity;
      this.#categoriesByClass.set(className, severity === "advisory" && category === DEFECT ? ADVISORY : category);
    }

    return {
      add: (key, className, message) => this.#add(check.name, key, className, message),
      countFilesRead: (fileCount) => this.#filesReadByCheck.set(check.name, (this.#filesReadByCheck.get(check.name) ?? 0) + fileCount),
      skip: (reason) => this.#skipReasonsByCheck.set(check.name, reason),
      note: (text) => this.#notesByCheck.set(check.name, text),
    };
  }

  takeItemsWhere(isTaken) {
    const takenItems = this.#items.filter(isTaken);
    this.#items = this.#items.filter((item) => !isTaken(item));
    return takenItems;
  }

  wasSkipped(checkName) {
    return this.#skipReasonsByCheck.has(checkName);
  }

  #add(checkName, key, className, message) {
    if (!this.#categoriesByClass.has(className)) {
      throw new Error(`the check ${checkName} reported the undeclared class ${className}`);
    }

    this.#items.push({ check: checkName, key, className, category: this.#categoriesByClass.get(className), message });
  }

  exitCode() {
    return this.#totals().defects > 0 ? EXIT_DEFECTS : EXIT_NO_DEFECTS;
  }

  asText() {
    const itemLines = this.#items.map((item) => `${item.key}\t${item.className}\t${item.message}`);
    const filesReadLines = [...this.#filesReadByCheck].map(([checkName, fileCount]) => `READ      ${checkName}  ${fileCount} file(s)`);
    const classLines = [...this.#countsByClass()].map(([className, count]) => `${className.padEnd(32)} ${count}`);
    const totals = this.#totals();
    const totalLine = `TOTAL     ${totals.defects} defects, ${totals.informational} informational, ${totals.advisory} advisory`;
    const skipLines = [...this.#skipReasonsByCheck].map(([checkName, reason]) => `SKIPPED  ${checkName}: ${reason}`);
    const noteLines = [...this.#notesByCheck].map(([checkName, text]) => `NOTE      ${checkName}  ${text}`);

    return [...itemLines, ...filesReadLines, ...noteLines, ...classLines, totalLine, ...skipLines].join("\n");
  }

  asJson() {
    return JSON.stringify(
      {
        items: this.#items,
        counts: Object.fromEntries(this.#countsByClass()),
        filesRead: Object.fromEntries(this.#filesReadByCheck),
        totals: this.#totals(),
        skipped: [...this.#skipReasonsByCheck].map(([check, reason]) => ({ check, reason })),
        notes: [...this.#notesByCheck].map(([check, text]) => ({ check, text })),
        exitCode: this.exitCode(),
      },
      null,
      2,
    );
  }

  #countsByClass() {
    const countsByClass = new Map();

    for (const item of this.#items) {
      countsByClass.set(item.className, (countsByClass.get(item.className) ?? 0) + 1);
    }

    return countsByClass;
  }

  #totals() {
    const countOf = (category) => this.#items.filter((item) => item.category === category).length;

    return { defects: countOf(DEFECT), informational: countOf(INFORMATIONAL), advisory: countOf(ADVISORY) };
  }
}
