import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WorkspaceIndex } from "../src/ast/workspace-index.js";
import { UnifiedContextEngine } from "../src/engine/context-engine.js";
import { openDatabase } from "../src/store/db.js";
import { ReceiptStore } from "../src/store/receipt-store.js";
import { SymbolStore } from "../src/store/symbols.js";
import { DirtyJournal } from "../src/index/dirty-journal.js";

vi.mock("node:fs", async importOriginal => {
  const fs = await importOriginal<typeof import("node:fs")>();
  return { ...fs, readFileSync: vi.fn(fs.readFileSync) };
});

describe("workspace journal", () => {
  let root: string;
  let db: ReturnType<typeof openDatabase>;
  let index: WorkspaceIndex;
  let receipts: ReceiptStore;

  function open() {
    db = openDatabase(join(root, "index.db"));
    receipts = new ReceiptStore(db);
    const engine = UnifiedContextEngine.create({ receipts })!;
    index = new WorkspaceIndex(new SymbolStore(db), root, 0, undefined, engine);
  }

  beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), "cgk-journal-"));
    writeFileSync(join(root, "base.ts"), "export function base() { return 1; }");
    writeFileSync(join(root, "lib.ts"), "import { base } from './base'; export function lib() { return base(); }");
    writeFileSync(join(root, "app.ts"), "import { lib } from './lib'; export function app() { return lib(); }");
    writeFileSync(join(root, "init.ts"), "import './base';");
    writeFileSync(join(root, "other.ts"), "export function other() {}");
    open();
    await index.ensureIndexed();
    await index.close();
    db.close();
    open();
  });

  afterEach(async () => {
    await index.close();
    db.close();
    rmSync(root, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("skips unchanged source reads and invalidations after reopening the database", async () => {
    const invalidate = vi.spyOn(receipts, "invalidate");
    vi.mocked(readFileSync).mockClear();
    await index.ensureIndexed();
    expect(vi.mocked(readFileSync).mock.calls.filter(([file]) => String(file).endsWith(".ts"))).toEqual([]);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("retries receipt invalidation after a committed refresh fails", async () => {
    const invalidate = vi.spyOn(receipts, "invalidate").mockImplementationOnce(() => {
      throw new Error("receipt write failed");
    });
    writeFileSync(join(root, "other.ts"), "export function other() { return 2; }");
    await expect(index.ensureIndexed()).rejects.toThrow("receipt write failed");
    await index.ensureIndexed();
    expect(invalidate.mock.calls).toEqual([["other.ts"], ["other.ts"]]);
  });

  it("invalidates only changed files and transitive callers, including on deletion", async () => {
    const invalidate = vi.spyOn(receipts, "invalidate");
    writeFileSync(join(root, "base.ts"), "export function base() { return 123; }");
    await index.ensureIndexed();
    expect(invalidate.mock.calls.flat().sort()).toEqual(["app.ts", "base.ts", "init.ts", "lib.ts"]);

    invalidate.mockClear();
    writeFileSync(join(root, "other.ts"), "export function other() { return 2; }");
    await index.refreshFile("other.ts");
    expect(invalidate.mock.calls).toEqual([["other.ts"]]);

    invalidate.mockClear();
    unlinkSync(join(root, "base.ts"));
    await index.ensureIndexed();
    expect(invalidate.mock.calls.flat().sort()).toEqual(["app.ts", "base.ts", "init.ts", "lib.ts"]);
  });
});

describe("DirtyJournal", () => {
  it("deduplicates changes and returns independent snapshots", () => {
    const journal = new DirtyJournal();
    journal.markDirty("a");
    journal.markDirty("a");
    journal.markDirty("b");
    const snapshot = journal.getDirtyFiles();
    expect(snapshot).toEqual(["a", "b"]);
    snapshot.pop();
    journal.clearDirty("a");
    expect(journal.getDirtyFiles()).toEqual(["b"]);
  });

  it("marks only the named file on a direct change", () => {
    const journal = new DirtyJournal<number>();
    journal.recordDependency("app", "lib");
    journal.cacheEnrichment("lib", 0);
    expect(journal.getEnrichment("lib")).toBe(0);
    journal.markDirty("lib");
    expect(journal.getDirtyFiles()).toEqual(["lib"]);
    expect(journal.getEnrichment("lib")).toBeUndefined();
  });

  it("evicts only the changed file and its transitive dependents", () => {
    const journal = new DirtyJournal<string>();
    journal.recordDependency("lib", "base");
    journal.recordDependency("app", "lib");
    journal.recordDependency("ui", "lib");
    journal.recordDependency("page", "ui");
    journal.recordDependency("page", "app");
    const affected = ["lib", "app", "ui", "page"];
    for (const file of [...affected, "base", "other"]) {
      journal.cacheEnrichment(file, file);
    }

    journal.invalidateWithDependents("lib");
    expect(journal.getDirtyFiles().sort()).toEqual(affected.sort());
    for (const file of affected) {
      expect(journal.getEnrichment(file)).toBeUndefined();
    }
    expect(journal.getEnrichment("base")).toBe("base");
    expect(journal.getEnrichment("other")).toBe("other");
  });

  it("handles cycles and revisits rebuilt dependents when the root stays dirty", () => {
    const journal = new DirtyJournal();
    journal.recordDependency("a", "b");
    journal.recordDependency("b", "a");
    journal.invalidateWithDependents("a");
    expect(journal.getDirtyFiles()).toEqual(["a", "b"]);
    journal.clearDirty("b");
    journal.cacheEnrichment("b", "rebuilt");
    journal.invalidateWithDependents("a");
    expect(journal.getDirtyFiles()).toEqual(["a", "b"]);
    expect(journal.getEnrichment("b")).toBeUndefined();
  });
});
