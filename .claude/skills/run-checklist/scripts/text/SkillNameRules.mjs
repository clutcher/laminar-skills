import { characterCountOf } from "./Frontmatter.mjs";

export function getBrokenSkillNameRules(name, folderName, hostSpec) {
  const nameText = String(name);
  const nameLabel = JSON.stringify(name) ?? "is missing and";
  const brokenRules = [];

  if (name !== folderName) {
    brokenRules.push({
      ruleClass: "skill-name-differs-from-folder",
      message: `the name ${nameLabel} differs from the folder name "${folderName}"; the host drops the skill`,
    });
  }

  if (!new RegExp(hostSpec.namePattern).test(nameText)) {
    brokenRules.push({
      ruleClass: "skill-name-out-of-pattern",
      message: `the name ${nameLabel} does not match ${hostSpec.namePattern}; the host drops the skill`,
    });
  }

  if (characterCountOf(nameText) > hostSpec.nameCharacters) {
    brokenRules.push({
      ruleClass: "skill-name-too-long",
      message: `the name holds ${characterCountOf(nameText)} characters, over ${hostSpec.nameCharacters}; the host drops the skill`,
    });
  }

  return brokenRules;
}
