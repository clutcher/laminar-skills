const NO_VALUE = "none";

// The file lists the agents of the code review, each with its role, its model and its effort.
export function roleSettingsOf(agentsText, settingNames) {
  const agents = agentsText === null ? [] : JSON.parse(agentsText);

  return new Map(agents.map((agent) => [agent.role, settingValuesOf(agent, settingNames)]));
}

export function changedRoleSettings(headSettingsByRole, stagedSettingsByRole, settingNames) {
  const roles = [...new Set([...headSettingsByRole.keys(), ...stagedSettingsByRole.keys()])];

  return roles
    .map((role) => ({ role, before: headSettingsByRole.get(role) ?? settingValuesOf({}, settingNames), after: stagedSettingsByRole.get(role) ?? settingValuesOf({}, settingNames) }))
    .filter((change) => settingNames.some((setting) => change.before[setting] !== change.after[setting]));
}

const settingValuesOf = (settings, settingNames) => Object.fromEntries(settingNames.map((setting) => [setting, settings[setting] ?? NO_VALUE]));
