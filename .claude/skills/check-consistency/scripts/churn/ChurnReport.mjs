// The Markdown form of the churn rows: 1 table per design, with a count per kind first.

/**
 * @param {import("./ChurnRows.mjs").ChurnRow[]} rows
 * @param {{ designs: string[], reviews: string[] }} folders
 * @returns {string}
 */
export function formatChurnReport(rows, { designs, reviews }) {
  const lines = ["# Churn in the stored runs", "", ...designs.map((folder) => `- Design folder: ${folder}`), ...reviews.map((folder) => `- Review folder: ${folder}`), ""];

  lines.push("| Kind | Rows |", "|---|---|");
  for (const [kind, count] of countRowsByKind(rows)) lines.push(`| ${kind} | ${count} |`);
  lines.push("");

  for (const [design, designRows] of groupRowsByDesign(rows)) {
    lines.push(`## ${design}`, "", "| Kind | Member | Source 1 | Action 1 | Round 1 | Source 2 | Action 2 | Round 2 |", "|---|---|---|---|---|---|---|---|");
    for (const row of designRows) {
      lines.push(`| ${[row.kind, row.member, row.first.source, row.first.action, row.first.round, row.second.source, row.second.action, row.second.round].map(escapeCell).join(" | ")} |`);
    }
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

function countRowsByKind(rows) {
  const counts = new Map();
  for (const row of rows) counts.set(row.kind, (counts.get(row.kind) ?? 0) + 1);
  return [...counts].sort(([first], [second]) => first.localeCompare(second));
}

function groupRowsByDesign(rows) {
  const groups = new Map();

  for (const row of rows) {
    if (!groups.has(row.design)) groups.set(row.design, []);
    groups.get(row.design).push(row);
  }

  return groups;
}

function escapeCell(text) {
  return String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");
}
