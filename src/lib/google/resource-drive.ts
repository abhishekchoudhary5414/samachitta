import { getGoogleAccessToken } from "@/lib/google/calendar";

async function getOrCreateResourceFolder(accessToken: string, name: string, parentId?: string): Promise<string> {
  const escapedName = name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const query = encodeURIComponent(`name='${escapedName}' and mimeType='application/vnd.google-apps.folder' and trashed=false${parentId ? ` and '${parentId}' in parents` : ""}`);
  const search = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id)&pageSize=1`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (search.ok) {
    const data = await search.json() as { files?: Array<{ id: string }> };
    if (data.files?.[0]) return data.files[0].id;
  }
  const create = await fetch("https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", ...(parentId ? { parents: [parentId] } : {}) }),
  });
  if (!create.ok) throw new Error(`Could not create Google Drive folder (${create.status}).`);
  return (await create.json() as { id: string }).id;
}

export async function uploadResourceToDrive(params: { buffer: Buffer; fileName: string; mimeType: string; folder: "PDFs" | "Videos" | "Thumbnails" | "Covers" | "Content Images" | "Workbooks" | "Worksheets" | "eBooks" }) {
  const token = await getGoogleAccessToken();
  const root = await getOrCreateResourceFolder(token, "SamaChitta");
  const resourceRoot = await getOrCreateResourceFolder(token, "Free Resources", root);
  const folderId = await getOrCreateResourceFolder(token, params.folder, resourceRoot);
  const metadata = JSON.stringify({ name: params.fileName, parents: [folderId], mimeType: params.mimeType });
  const init = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": params.mimeType, "X-Upload-Content-Length": String(params.buffer.byteLength) },
    body: metadata,
  });
  if (!init.ok) throw new Error(`Google Drive upload initialization failed (${init.status}).`);
  const uploadUrl = init.headers.get("location");
  if (!uploadUrl) throw new Error("Google Drive did not return a resumable upload URL.");

  const uploaded = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": params.mimeType, "Content-Length": String(params.buffer.byteLength), "Content-Range": `bytes 0-${params.buffer.byteLength - 1}/${params.buffer.byteLength}` },
    body: new Uint8Array(params.buffer),
  });
  if (!uploaded.ok) throw new Error(`Google Drive file upload failed (${uploaded.status}).`);
  const file = await uploaded.json() as { id: string };
  return { driveFileId: file.id };
}

export type ResourceDriveFolder = "PDFs" | "Videos" | "Thumbnails" | "Covers" | "Content Images" | "Workbooks" | "Worksheets" | "eBooks";

export async function beginResourceDriveUpload(params: { fileName: string; mimeType: string; totalBytes: number; folder: ResourceDriveFolder }) {
  const token = await getGoogleAccessToken();
  const root = await getOrCreateResourceFolder(token, "SamaChitta");
  const resourceRoot = await getOrCreateResourceFolder(token, "Free Resources", root);
  const folderId = await getOrCreateResourceFolder(token, params.folder, resourceRoot);
  const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": params.mimeType, "X-Upload-Content-Length": String(params.totalBytes) },
    body: JSON.stringify({ name: params.fileName, parents: [folderId], mimeType: params.mimeType }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Google Drive upload initialization failed (${response.status})${detail ? `: ${detail.slice(0, 500)}` : ""}`);
  }
  const sessionUrl = response.headers.get("location");
  if (!sessionUrl) throw new Error("Google Drive did not return a resumable upload URL.");
  return sessionUrl;
}

export async function sendResourceDriveChunk(sessionUrl: string, buffer: Buffer, start: number, total: number) {
  const end = start + buffer.byteLength - 1;
  const response = await fetch(sessionUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/octet-stream", "Content-Length": String(buffer.byteLength), "Content-Range": `bytes ${start}-${end}/${total}` },
    body: new Uint8Array(buffer),
    cache: "no-store",
  });
  if (response.status === 200 || response.status === 201) {
    return { status: response.status, range: response.headers.get("range"), file: await response.json() as { id: string; name?: string; mimeType?: string; size?: string } };
  }
  return { status: response.status, range: response.headers.get("range"), file: null };
}

export async function cancelResourceDriveUpload(sessionUrl: string) {
  await fetch(sessionUrl, { method: "DELETE", cache: "no-store" }).catch(() => undefined);
}

export async function getDriveFileStream(fileId: string, range?: string) {
  const token = await getGoogleAccessToken();
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}`, ...(range ? { Range: range } : {}) },
    cache: "no-store",
  });
  return response;
}

export async function getDriveFileMetadata(fileId: string) {
  const token = await getGoogleAccessToken();
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!response.ok) throw new Error(`Google Drive metadata request failed (${response.status}).`);
  return await response.json() as { id: string; name?: string; mimeType?: string; size?: string };
}

export async function getResourceDriveUploadStatus(sessionUrl: string, total: number) {
  const response = await fetch(sessionUrl, {
    method: "PUT",
    headers: { "Content-Length": "0", "Content-Range": `bytes */${total}` },
    cache: "no-store",
  });
  if (response.status === 200 || response.status === 201) {
    return { status: response.status, file: await response.json() as { id: string; name?: string; mimeType?: string; size?: string } };
  }
  return { status: response.status, file: null };
}
