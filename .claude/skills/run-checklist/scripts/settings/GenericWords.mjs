// A word that alone is common English or a common technical word is never a client word, also where a repository name holds it as a part.
// The list is checked against whole names only: a name such as services-gateway is 1 word and stays a client word.
const GENERIC_WORDS = new Set([
  "api", "app", "apps", "backend", "client", "common", "components", "config", "core", "data", "database", "docs", "empower", "frontend",
  "gateway", "infra", "lib", "libs", "main", "migrations", "model", "models", "platform", "portal", "proxy", "scripts", "server", "service",
  "services", "shared", "test", "tests", "tools", "ui", "utils", "web", "worker", "workers",
]);

export function isGenericWord(word) {
  return GENERIC_WORDS.has(word.toLowerCase());
}
