import type { AuditSnapshot } from "@/types";

const SNAPSHOT_KEY = "price_audit_snapshots_v1";

export function generateSnapshotId(): string {
  return `snap_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatSnapshotTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function loadSnapshots(): AuditSnapshot[] {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSnapshot(snapshot: AuditSnapshot): AuditSnapshot[] {
  const list = loadSnapshots();
  list.unshift(snapshot);
  const limited = list.slice(0, 20);
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(limited));
  } catch {
    /* ignore */
  }
  return limited;
}

export function deleteSnapshot(id: string): AuditSnapshot[] {
  const list = loadSnapshots().filter((s) => s.id !== id);
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
  return list;
}

export function renameSnapshot(id: string, label: string): AuditSnapshot[] {
  const list = loadSnapshots().map((s) =>
    s.id === id ? { ...s, label } : s
  );
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
  return list;
}
