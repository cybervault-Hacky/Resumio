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

const JOB_DESCRIPTION = `${PREFIX}job-description`;

/** The text last pasted into the ATS checker. Forgotten when the tab is closed. */
export function readJobDescription(): string {
  try {
    return sessionStorage.getItem(JOB_DESCRIPTION) ?? "";
  } catch {
    return "";
  }
}

export function writeJobDescription(value: string): void {
  try {
    sessionStorage.setItem(JOB_DESCRIPTION, value);
  } catch {
    // Without storage the text is simply gone after leaving the page.
  }
}

export function clearAllDrafts(): void {
  try {
    for (const storage of [localStorage, sessionStorage]) {
      for (const key of Object.keys(storage)) {
        if (key.startsWith(PREFIX)) storage.removeItem(key);
      }
    }
  } catch {
    // Storage is blocked, so there is nothing to clear.
  }
}
