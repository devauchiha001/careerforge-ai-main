export const DAY = 86400000;
type Entry = {
  createdAt?: number;
  updatedAt?: number;
  uploadedAt?: number;
  savedAt?: number;
  generated?: Record<string, Entry>;
};
type Records = {
  resume?: Entry;
  versions?: Record<string, Entry>;
  analyses?: Record<string, Entry>;
  applications?: Record<string, Entry>;
  savedJobs?: Record<string, Entry>;
  retention?: { since: number; days: number };
};
export function purgeExpired(data: Records | null, now: number) {
  const policy = data?.retention;
  if (!data || !policy || ![30, 90].includes(policy.days) || !Number.isFinite(policy.since)) return;
  const cutoff = now - policy.days * DAY;
  if (policy.since > cutoff) return;
  function expired(row: Entry) {
    const date = Math.max(
      row.createdAt || 0,
      row.updatedAt || 0,
      row.uploadedAt || 0,
      row.savedAt || 0,
      ...Object.values(row.generated || {}).map((doc) => doc.createdAt || 0),
    );
    return date > 0 && date <= cutoff;
  }
  let changed = false;
  if (data.resume && expired(data.resume)) {
    delete data.resume;
    changed = true;
  }
  for (const rows of [data.versions, data.analyses, data.applications, data.savedJobs]) {
    if (rows)
      for (const [id, row] of Object.entries(rows)) {
        if (expired(row)) {
          delete rows[id];
          changed = true;
        }
      }
  }
  return changed ? data : undefined;
}
