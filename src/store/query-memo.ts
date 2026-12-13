import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { SymbolStore } from './symbols.js';

/** Each store retains only its current generation, in FIFO insertion order. */
export class QueryMemoCache<T> {
  private readonly stores = new WeakMap<SymbolStore, {
    generation: number;
    entries: Map<string, T>;
  }>();

  constructor(private readonly capacity = 128) {
    if (!Number.isSafeInteger(capacity) || capacity < 1) throw new RangeError('Invalid cache capacity');
  }

  getOrCompute(store: SymbolStore, key: string, compute: () => T, rootDir?: string): T {
    // Sibling indexes can change independently of this store's generation.
    if (rootDir && existsSync(join(rootDir, '.contextplane', 'workspace.json'))) return compute();

    const generation = store.getGeneration();
    let bucket = this.stores.get(store);
    if (bucket?.generation !== generation) {
      bucket = { generation, entries: new Map() };
      this.stores.set(store, bucket);
    }
    const { entries } = bucket;
    if (entries.has(key)) return entries.get(key)!;

    const value = compute();
    if (entries.size >= this.capacity) entries.delete(entries.keys().next().value!);
    entries.set(key, value);
    return value;
  }
}
