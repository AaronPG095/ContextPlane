import { describe, expect, it } from "vitest";
import { DirtyJournal } from "../src/index/dirty-journal.js";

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
