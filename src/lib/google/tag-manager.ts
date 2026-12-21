import { google } from "googleapis";
import { getGoogleOAuthClient } from "./auth";
import { googleConfig } from "./config";

export async function getTagManagerOverview() {
  const auth = await getGoogleOAuthClient();
  const tagmanager = google.tagmanager({ version: "v2", auth });
  const accountResponse = await tagmanager.accounts.list();
  const accounts = accountResponse.data.account || [];
  const containers: any[] = [];
  for (const account of accounts) {
    if (!account.accountId) continue;
    const response = await tagmanager.accounts.containers.list({ parent: `accounts/${account.accountId}` }).catch(() => ({ data: { container: [] } }));
    containers.push(...(response.data.container || []));
  }
  const config = googleConfig();
  const matched = containers.find((container) => container.publicId === config.gtmId);
  let workspaces: any[] = [];
  let tags: any[] = [];
  let triggers: any[] = [];
  let variables: any[] = [];
  if (matched?.path) {
    const [workspaceResponse, tagResponse, triggerResponse, variableResponse] = await Promise.all([
      tagmanager.accounts.containers.workspaces.list({ parent: matched.path }).catch(() => ({ data: { workspace: [] } })).then((r) => r.data.workspace || []),
      tagmanager.accounts.containers.workspaces.tags.list({ parent: `${matched.path}/workspaces/-` }).catch(() => ({ data: { tag: [] } })).then((r) => r.data.tag || []),
      tagmanager.accounts.containers.workspaces.triggers.list({ parent: `${matched.path}/workspaces/-` }).catch(() => ({ data: { trigger: [] } })).then((r) => r.data.trigger || []),
      tagmanager.accounts.containers.workspaces.variables.list({ parent: `${matched.path}/workspaces/-` }).catch(() => ({ data: { variable: [] } })).then((r) => r.data.variable || []),
    ]);
    workspaces = workspaceResponse;
    tags = tagResponse;
    triggers = triggerResponse;
    variables = variableResponse;
  }
  return { accounts, containers, matchedContainer: matched || null, workspaces, tags, triggers, variables };
}
