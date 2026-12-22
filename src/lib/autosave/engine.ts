import { api, ApiClientError } from "@/lib/api-client";
import { clearDraft, readDraft, writeDraft } from "@/lib/drafts";
import { isEqual } from "@/lib/is-equal";
import { markListsStale } from "@/lib/stale-lists";

const DELAY_MS = 900;
const TIMEOUT_MS = 20_000;
const RETRY_MS = [3_000, 6_000, 12_000, 30_000];
/** Browsers refuse larger requests that have to outlive the page. */
const KEEPALIVE_LIMIT = 60_000;

export type SaveStatus<T> =
  | { kind: "saved" }
  | { kind: "saving" }
  | { kind: "offline" }
  | { kind: "signed-out" }
  | { kind: "failed"; message: string }
  /** The server has a different version. The user decides which one stays. */
  | { kind: "conflict"; latest: Stored<T> };

export interface Stored<T> {
  version: number;
  document: T;
}

export interface Snapshot<T> {
  document: T;
  status: SaveStatus<T>;
  /** False when this browser could not keep a copy of the unsaved changes. */
  hasLocalCopy: boolean;
  /** True after unsaved changes from an earlier visit were brought back. */
  wasRestored: boolean;
}

interface Options<T> extends Stored<T> {
  id: string;
  url: string;
  /** Checks a draft from an earlier visit. Returns null if it cannot be used. */
  parse: (value: unknown) => T | null;
}

/**
 * Saves a document a moment after each change. A copy stays in the browser until the server
 * confirms, so closing the tab or losing the connection does not lose work.
 */
export class Autosave<T> {
  private document: T;
  private saved: T;
  private version: number;
  private status: SaveStatus<T> = { kind: "saved" };
  private hasLocalCopy = true;
  private wasRestored = false;
  private failures = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: Promise<void> | null = null;
  private listeners = new Set<() => void>();
  private snapshot: Snapshot<T>;

  constructor(private readonly options: Options<T>) {
    this.document = options.document;
    this.saved = options.document;
    this.version = options.version;
    this.snapshot = this.takeSnapshot();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  get isDirty(): boolean {
    return this.document !== this.saved;
  }

  change = (update: (current: T) => T): void => {
    const next = update(this.document);
    if (next === this.document) return;
    this.document = next;
    this.keepLocalCopy();
    // While the user has a decision to make or has to log in, changes are only kept locally.
    if (this.status.kind === "conflict" || this.status.kind === "signed-out") this.emit();
    else {
      this.schedule(DELAY_MS);
      this.setStatus({ kind: "saving" });
    }
  };

  /** Saves now. Resolves to true when the server has everything. */
  flush = async (): Promise<boolean> => {
    for (let round = 0; round < 3 && this.isDirty; round++) {
      if (this.status.kind === "conflict") return false;
      await (this.running ?? this.save());
      if (this.status.kind !== "saving" && this.status.kind !== "saved") return false;
    }
    return !this.isDirty;
  };

  /** Keeps the version from the server and drops the local changes. */
  useServerVersion = (): void => {
    if (this.status.kind === "conflict") this.adopt(this.status.latest);
  };

  /** Replaces the version on the server with the local one. */
  keepLocalVersion = (): void => {
    if (this.status.kind !== "conflict") return;
    this.version = this.status.latest.version;
    this.keepLocalCopy();
    this.setStatus({ kind: "saving" });
    void this.save();
  };

  /** Connects to the page. Returns the function that disconnects it. */
  start = (): (() => void) => {
    this.restore();
    void this.refresh();

    const onOnline = () => {
      if (this.isDirty) void this.save();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void this.refresh();
      else if (this.isDirty) void this.save();
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!this.isDirty) return;
      void this.save();
      event.preventDefault();
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("visibilitychange", onVisibility);
      if (this.isDirty) void this.save();
      else clearTimeout(this.timer);
    };
  };

  /** Brings back changes from an earlier visit that never reached the server. */
  private restore(): void {
    if (this.isDirty) return;
    const draft = readDraft<unknown>(this.options.id);
    if (!draft) return;
    const document = this.options.parse(draft.data);
    if (!document || isEqual(document, this.document)) {
      clearDraft(this.options.id);
      return;
    }
    const latest = { version: this.version, document: this.document };
    this.document = document;
    if (draft.version === this.version) {
      this.wasRestored = true;
      this.setStatus({ kind: "saving" });
      this.schedule(0);
    } else {
      this.setStatus({ kind: "conflict", latest });
    }
  }

  /** Picks up changes made elsewhere, as long as nothing here is waiting to be saved. */
  private async refresh(): Promise<void> {
    if (this.isDirty || this.running) return;
    const before = this.document;
    try {
      const latest = await api<Stored<T>>(this.options.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (this.document === before && !this.running && latest.version !== this.version) this.adopt(latest);
    } catch {
      // Nothing is waiting to be saved, so there is nothing to report. A later save will.
    }
  }

  private adopt(latest: Stored<T>): void {
    clearTimeout(this.timer);
    this.document = latest.document;
    this.saved = latest.document;
    this.version = latest.version;
    clearDraft(this.options.id);
    this.setStatus({ kind: "saved" });
  }

  private save(): Promise<void> {
    clearTimeout(this.timer);
    if (this.running) return this.running;
    if (!this.isDirty || this.status.kind === "conflict") return Promise.resolve();
    this.setStatus({ kind: "saving" });
    this.running = this.send(this.document).finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async send(document: T): Promise<void> {
    const body = { version: this.version, document };
    try {
      const { version } = await api<{ version: number }>(this.options.url, {
        method: "PUT",
        body,
        keepalive: new TextEncoder().encode(JSON.stringify(body)).length < KEEPALIVE_LIMIT,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      this.confirm(document, version);
    } catch (error) {
      await this.handleFailure(error, document);
    }
  }

  private confirm(document: T, version: number): void {
    this.failures = 0;
    this.saved = document;
    this.version = version;
    markListsStale();
    if (this.isDirty) {
      this.keepLocalCopy();
      this.schedule(DELAY_MS);
      this.setStatus({ kind: "saving" });
    } else {
      clearDraft(this.options.id);
      this.setStatus({ kind: "saved" });
    }
  }

  private async handleFailure(error: unknown, sent: T): Promise<void> {
    const { status, message } =
      error instanceof ApiClientError
        ? error
        : { status: 0, message: "Something went wrong. Please try again." };

    if (status === 401) return this.setStatus({ kind: "signed-out" });
    if (status === 409) return this.compareWithServer(sent);
    if (status === 0) {
      this.setStatus({ kind: "offline" });
      return this.retryLater();
    }
    this.setStatus({ kind: "failed", message });
    if (status === 429 || status >= 500) this.retryLater();
  }

  private async compareWithServer(sent: T): Promise<void> {
    let latest: Stored<T>;
    try {
      latest = await api<Stored<T>>(this.options.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (error) {
      return this.handleFailure(error, sent);
    }
    // The save went through but its answer was lost on the way back.
    if (isEqual(latest.document, sent)) this.confirm(sent, latest.version);
    else this.setStatus({ kind: "conflict", latest });
  }

  private retryLater(): void {
    this.schedule(RETRY_MS[Math.min(this.failures, RETRY_MS.length - 1)]!);
    this.failures++;
  }

  private schedule(delay: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.save(), delay);
  }

  private keepLocalCopy(): void {
    const { id } = this.options;
    this.hasLocalCopy = writeDraft(id, { version: this.version, savedAt: Date.now(), data: this.document });
  }

  private setStatus(status: SaveStatus<T>): void {
    this.status = status;
    this.emit();
  }

  private emit(): void {
    this.snapshot = this.takeSnapshot();
    for (const listener of this.listeners) listener();
  }

  private takeSnapshot(): Snapshot<T> {
    const { document, status, hasLocalCopy, wasRestored } = this;
    return { document, status, hasLocalCopy, wasRestored };
  }
}
