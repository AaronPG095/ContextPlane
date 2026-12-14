/** In-memory journal. Use the same file path for dependency and enrichment keys. */
export class DirtyJournal<T = unknown> {
  private readonly dirty = new Set<string>();
  private readonly dependents = new Map<string, Set<string>>();
  private readonly enrichments = new Map<string, T>();

  markDirty(path: string): void {
    this.dirty.add(path);
    this.enrichments.delete(path);
  }

  recordDependency(file: string, dependsOn: string): void {
    let files = this.dependents.get(dependsOn);
    if (!files) {
      files = new Set();
      this.dependents.set(dependsOn, files);
    }
    files.add(file);
  }

  invalidateWithDependents(path: string): void {
    // Set iteration visits newly added paths once, even in cycles. A previously
    // dirty file may have freshly indexed dependents, so start fresh each time.
    const affected = new Set([path]);
    for (const file of affected) {
      this.markDirty(file);
      for (const dependent of this.dependents.get(file) ?? []) {
        affected.add(dependent);
      }
    }
  }

  getDirtyFiles(): string[] {
    return [...this.dirty];
  }

  clearDirty(path: string): void {
    this.dirty.delete(path);
  }

  cacheEnrichment(key: string, value: T): void {
    this.enrichments.set(key, value);
  }

  getEnrichment(key: string): T | undefined {
    return this.enrichments.get(key);
  }
}
