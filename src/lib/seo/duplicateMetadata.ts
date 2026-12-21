export type MetadataInventoryRow = {
  value: string;
  url: string;
  title: string;
  type: string;
};

export type DuplicateMetadataGroup = {
  value: string;
  pages: Array<Pick<MetadataInventoryRow, "url" | "title" | "type">>;
};

export function findDuplicateMetadata(rows: MetadataInventoryRow[]): DuplicateMetadataGroup[] {
  const groups = new Map<string, DuplicateMetadataGroup>();
  for (const row of rows) {
    const value = row.value.trim();
    if (!value) continue;
    const key = value.toLocaleLowerCase();
    const group = groups.get(key) ?? { value, pages: [] };
    group.pages.push({ url: row.url, title: row.title, type: row.type });
    groups.set(key, group);
  }
  return [...groups.values()]
    .filter((group) => group.pages.length > 1)
    .sort((a, b) => a.value.localeCompare(b.value));
}

export function duplicateMetadataPageCount(groups: DuplicateMetadataGroup[]): number {
  return groups.reduce((count, group) => count + group.pages.length, 0);
}
