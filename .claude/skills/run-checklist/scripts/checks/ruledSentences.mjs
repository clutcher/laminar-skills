import fs from "node:fs";
import path from "node:path";
import { DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { bodySectionsOf, sectionTextOf } from "../text/AgentBody.mjs";
import { placeOf } from "../text/LineSearch.mjs";

const EVERY_JUDGE_BODY = "every judge body";
const SECTION_FORM = "section";
const FENCE = "````";
const LIST_SEPARATOR = "; ";
const REPOSITORY_PATH_START = "plugins/";

export const ruledSentencesCheck = {
  name: "ruled-sentences",
  classes: { "ruled-sentence-missing": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const bodies = files.textFilesIn(config.scopes.ruledSentenceBodies, config.shipped.notShipped);
    const ruledSentencesFile = path.join(config.repositoryRoot, config.bodyForm.ruledSentences);

    if (bodies.length === 0) {
      return;
    }

    if (!fs.existsSync(ruledSentencesFile)) {
      recorder.skip(`no ruled sentences at ${config.bodyForm.ruledSentences}`);
      return;
    }

    const rows = ruledSentencesOf(fs.readFileSync(ruledSentencesFile, "utf8"));
    recorder.countFilesRead(bodies.length);

    for (const body of bodies) {
      const sections = bodySectionsOf(body.text);

      for (const row of rows.filter((ruledRow) => namesTheBody(ruledRow, body.path, config))) {
        if (!holdsTheText(row, sections, body.text)) {
          const section = sections.find((bodySection) => bodySection.heading === row.section);
          recorder.add(placeOf(body.path, section?.lineNumber ?? 1), "ruled-sentence-missing", `the body does not hold "${row.name}" byte for byte, as ${config.bodyForm.ruledSentences} gives it`);
        }
      }
    }
  },
};

export function ruledSentencesOf(text) {
  const rows = [];
  let current = null;
  let insideFence = false;

  for (const line of text.split("\n")) {
    if (line.startsWith(FENCE)) {
      insideFence = !insideFence;
    } else if (insideFence) {
      current.textLines.push(line);
    } else if (line.startsWith("## ")) {
      current = { name: line.slice(3).trim(), bodies: [], form: null, section: null, textLines: [] };
      rows.push(current);
    } else if (current && line.startsWith("Bodies: ")) {
      current.bodies = line.slice("Bodies: ".length).split(LIST_SEPARATOR).map((body) => body.trim());
    } else if (current && line.startsWith("Form: ")) {
      current.form = line.slice("Form: ".length).trim();
    } else if (current && line.startsWith("Section: ")) {
      current.section = line.slice("Section: ".length).trim();
    }
  }

  return rows.map((row) => ({ ...row, text: row.textLines.join("\n") }));
}

function namesTheBody(row, bodyPath, config) {
  if (row.bodies.includes(EVERY_JUDGE_BODY) && isInScope(bodyPath, config.scopes.judgeBodies)) {
    return true;
  }

  return row.bodies.some((body) => resolveBodyPath(body, config.bodyForm) === bodyPath);
}

function resolveBodyPath(body, bodyForm) {
  return body.startsWith(REPOSITORY_PATH_START) ? body : path.posix.join(bodyForm.bodiesFolder, body);
}

function holdsTheText(row, sections, bodyText) {
  if (!row.section) {
    return bodyText.includes(row.text);
  }

  const section = sections.find((bodySection) => bodySection.heading === row.section);

  if (!section) {
    return false;
  }

  return row.form === SECTION_FORM ? sectionTextOf(section) === row.text : sectionTextOf(section).includes(row.text);
}
