/** Unsaved changes kept in this browser until the server has them. */
const PREFIX = "resumio:draft:";

export interface Draft<T> {
  /** Server version the changes were made on top of. */
  version: number;
  savedAt: number;
  data: T;
}

export function readDraft<T>(id: string): Draft<T> | null {
  try {
    const value = localStorage.getItem(PREFIX + id);
    return value ? (JSON.parse(value) as Draft<T>) : null;
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses, for example because storage is full or blocked. */
export function writeDraft<T>(id: string, draft: Draft<T>): boolean {
  try {
    localStorage.setItem(PREFIX + id, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(id: string): void {
  try {
    localStorage.removeItem(PREFIX + id);
  } catch {
    // Storage is blocked, so there is nothing to clear.
  }
}

export function clearAllDrafts(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX)) localStorage.removeItem(key);
    }
  } catch {
    // Storage is blocked, so there is nothing to clear.
  }
}
