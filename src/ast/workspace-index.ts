import type { SymbolStore } from '../store/symbols.js';
import type { UnifiedContextEngine } from '../engine/context-engine.js';
import { WorkspaceWatcher } from '../store/watcher.js';
import { indexFile, indexWorkspace } from './indexer.js';

/** Coordinates on-demand refreshes for a server workspace. */
export class WorkspaceIndex {
  private lastIndexedAt: number | undefined;
  private inFlight: Promise<void> | undefined;
  private readonly watcher?: WorkspaceWatcher;
  private readonly pending = new Set<string>();

  constructor(
    private readonly store: SymbolStore,
    private readonly rootDir: string,
    private readonly ttlMs: number,
    watchDbPath?: string,
    engine?: UnifiedContextEngine,
    readonly incrementalIndexing = true,
  ) {
    // A snapshot can commit before receipt storage fails. Retry on the next access.
    const invalidate = engine && ((files: string[]) => {
      for (const file of files) this.pending.add(file);
      engine.invalidateFiles([...this.pending]);
      this.pending.clear();
    });
    store.onIndexChange = invalidate;
    if (watchDbPath) {
      this.watcher = new WorkspaceWatcher(rootDir, watchDbPath, invalidate, incrementalIndexing);
      void this.watcher.ready.catch(() => {
        // On-demand indexing remains available if the watcher cannot start.
      });
    }
  }

  get watcherActive(): boolean {
    return this.watcher?.active ?? false;
  }

  async ensureIndexed(): Promise<void> {
    if (this.watcher?.active) {
      try {
        await this.watcher.ready;
        if (this.watcher.active) return;
      } catch {
        // Fall back to the on-demand refresh.
      }
    }
    if (this.pending.size) this.store.onIndexChange?.([]);
    if (this.inFlight) return this.inFlight;
    if (this.lastIndexedAt !== undefined && Date.now() - this.lastIndexedAt < this.ttlMs) return;

    this.inFlight = indexWorkspace(this.store, this.rootDir, undefined, undefined, this.incrementalIndexing)
      .then(() => { this.lastIndexedAt = Date.now(); })
      .finally(() => { this.inFlight = undefined; });
    return this.inFlight;
  }

  async refreshFile(file: string): Promise<void> {
    if (this.watcher?.active) return this.watcher.refresh(file);
    await this.inFlight;
    if (this.pending.size) this.store.onIndexChange?.([]);
    await indexFile(this.store, this.rootDir, file);
  }

  close(): Promise<void> | undefined {
    this.store.onIndexChange = undefined;
    return this.watcher?.close();
  }
}
