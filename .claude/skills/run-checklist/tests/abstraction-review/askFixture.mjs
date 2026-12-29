import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const ASK_SCRIPTS_FOLDER = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts/ask");
