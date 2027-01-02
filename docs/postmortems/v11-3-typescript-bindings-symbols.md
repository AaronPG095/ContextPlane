# v11.3 post-mortem — Static calls and symbol resolution

The [v1.1–v1.5 review](../plans/CGK-Plan-Fix-V1-1-To-V1-5-Review-Findings-2026-12.plan.md) identified three defects in how navigation tools tracked declaration identity.

## Root cause and impact

- In `src/ast/typescript-bindings.ts`, resolving the class binding alone left calls such as `Service.update()` without a link to the static method. Missing `symbol_calls` edges made `impact` omit callers.
- In `src/store/symbols.ts`, PageRank joined references by bare name even when a resolved target was available. A same-named export in another file could receive credit for the call.
- Dependency lookup in the same store missed resolved aliases outside TypeScript. With `work as run`, `read_symbol(include_deps)` could omit the declaration of `work`.

## Regression coverage and prevention

The December fix added coverage for both missing and spurious edges.

- [index-consistency.test.ts](../../test/index-consistency.test.ts) checks the exact call edges and impact callers for local, aliased and namespace calls. It excludes shadowed bindings and instance methods.
- [nav-tools.test.ts](../../test/nav-tools.test.ts) gives two JavaScript modules identical exports. It checks that graph edges and dependencies point only to the imported module, including the aliased function.

Run both tests when changing binding resolution or graph construction. Keep the competing declarations in the fixtures and assert exact target identities. A single export with a unique name can hide a name-based lookup error.
