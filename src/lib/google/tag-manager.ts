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
  let versions: any[] = [];
  if (matched?.path) {
    workspaces = (await tagmanager.accounts.containers.workspaces.list({ parent: matched.path }).catch(() => ({ data: { workspace: [] } }))).data.workspace || [];

    for (const workspace of workspaces) {
      if (!workspace.path) continue;
      const [tagResponse, triggerResponse, variableResponse] = await Promise.all([
        tagmanager.accounts.containers.workspaces.tags.list({ parent: workspace.path }).catch(() => ({ data: { tag: [] } })),
        tagmanager.accounts.containers.workspaces.triggers.list({ parent: workspace.path }).catch(() => ({ data: { trigger: [] } })),
        tagmanager.accounts.containers.workspaces.variables.list({ parent: workspace.path }).catch(() => ({ data: { variable: [] } })),
      ]);
      tags.push(...(tagResponse.data.tag || []));
      triggers.push(...(triggerResponse.data.trigger || []));
      variables.push(...(variableResponse.data.variable || []));
    }

    const liveVersion = await tagmanager.accounts.containers.versions.live({ parent: matched.path }).catch(() => ({ data: null }));
    versions = liveVersion.data ? [{ ...liveVersion.data, published: true }] : [];
  }
  return { accounts, containers, matchedContainer: matched || null, workspaces, tags, triggers, variables, versions };
}
