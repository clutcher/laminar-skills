const ROLE_ENTRY_PATTERN = /['"]?([\w-]+)['"]?\s*:\s*['"]([^'"]*)['"]/g;
const NO_VALUE = "none";

export function roleSettingsOf(workflowText, roleConstants) {
  const settingsByRole = new Map();

  for (const [setting, constantName] of Object.entries(roleConstants)) {
    for (const [role, value] of constantEntriesOf(workflowText ?? "", constantName)) {
      settingsByRole.set(role, { ...settingsByRole.get(role), [setting]: value });
    }
  }

  return settingsByRole;
}

export function changedRoleSettings(headSettingsByRole, stagedSettingsByRole, settingNames) {
  const roles = [...new Set([...headSettingsByRole.keys(), ...stagedSettingsByRole.keys()])];

  return roles
    .map((role) => ({ role, before: settingValuesOf(headSettingsByRole.get(role), settingNames), after: settingValuesOf(stagedSettingsByRole.get(role), settingNames) }))
    .filter((change) => settingNames.some((setting) => change.before[setting] !== change.after[setting]));
}

function constantEntriesOf(workflowText, constantName) {
  const declaration = workflowText.match(new RegExp(`const\\s+${constantName}\\s*=\\s*\\{([^}]*)\\}`));

  return declaration ? [...declaration[1].matchAll(ROLE_ENTRY_PATTERN)].map((match) => [match[1], match[2]]) : [];
}

function settingValuesOf(settings, settingNames) {
  return Object.fromEntries(settingNames.map((setting) => [setting, settings?.[setting] ?? NO_VALUE]));
}
