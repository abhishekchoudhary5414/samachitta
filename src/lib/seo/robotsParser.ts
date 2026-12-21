export type RobotsRule = { allow: boolean; path: string };
export type RobotsGroup = { agents: string[]; rules: RobotsRule[] };

export function parseRobotsTxt(text: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let hasRule = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.split("#", 1)[0].trim();
    if (!line) continue;
    const colon = line.indexOf(":");
    if (colon < 1) continue;
    const name = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();

    if (name === "user-agent") {
      if (!current || hasRule) {
        current = { agents: [], rules: [] };
        groups.push(current);
        hasRule = false;
      }
      if (value) current.agents.push(value.toLowerCase());
      continue;
    }

    if (!current || !["allow", "disallow"].includes(name) || !value) continue;
    current.rules.push({ allow: name === "allow", path: value });
    hasRule = true;
  }
  return groups;
}

function pathMatches(rule: string, requestPath: string): boolean {
  const terminal = rule.endsWith("$");
  const pattern = terminal ? rule.slice(0, -1) : rule;
  const expression = pattern
    .split("*")
    .map((part) => part.replace(/[|\\{}()[\]^$+?.]/g, "\\$&"))
    .join(".*");
  try {
    return new RegExp(`^${expression}${terminal ? "$" : ""}`).test(requestPath);
  } catch {
    return false;
  }
}

export function isAllowedByRobots(text: string, userAgent: string, path: string): boolean {
  const groups = parseRobotsTxt(text);
  const agent = userAgent.toLowerCase();
  const specific = groups.filter((group) => group.agents.some((token) => token !== "*" && agent.includes(token)));
  const matchingGroups = specific.length ? specific : groups.filter((group) => group.agents.includes("*"));
  const pathname = path.split(/[?#]/, 1)[0] || "/";
  const rules = matchingGroups.flatMap((group) => group.rules).filter((rule) => pathMatches(rule.path, pathname));
  if (!rules.length) return true;
  rules.sort((a, b) => b.path.replaceAll("*", "").length - a.path.replaceAll("*", "").length || Number(b.allow) - Number(a.allow));
  return rules[0].allow;
}
