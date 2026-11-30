# KAN-113 - Public service catalog continuation

| Field | Value |
| --- | --- |
| Story | KAN-113 only |
| Existing commits | 0b169ec, 465861d, 439238f |
| Base integrated | develop 199a202439a4dc364a49f8a807efe42922f74eb6 (remote origin/develop later moved to 0f5f35ddda9199de5d4c9cb0a11ddd2fdcb36e4d) |
| Canonical criteria | src/modules/customer/features/business-home/specs/SPEC.md, AC-KAN-113-01 through 05 |

## Scope before implementation

Keep the existing active-service catalog, route, query keys and public business lookup. Add optional public descriptions; validate and format only the configured business currency, with the existing unavailable message when absent or unusable. No assumed CRC, no discount calculation, booking action, selector or availability. Currency constants exist but BusinessPublicProfile.currency remains an optional string: they do not supply a default to old businesses.

Fix exact-boundary pagination with one look-ahead document and a cursor on the last visible item. Preserve alphabetical Firestore name ordering and add the required status/name composite index. Block repeated pagination while fetching and never show placeholder rows from another tenant. Keep the public DTO additive so KAN-114 detail and KAN-135 can reuse its query contract unchanged; do not add a dead detail link before its route is integrated.

## Traceability

| Criteria | Tests |
| --- | --- |
| AC-KAN-113-01, 05 | fetchPublicServicePage tests verify tenant path, active filter, order, public DTO and index; BusinessHomePage displays name/description/duration/price |
| AC-KAN-113-02 | BusinessHomePage retry and loading tests |
| AC-KAN-113-03 | Existing empty-state test |
| AC-KAN-113-04 | Fetch tests for partial/exact/look-ahead pages; UI next/previous/pending and tenant-change tests |
| Currency safety | Currency resolver and page tests for absent/invalid/configured currency; no default |

## Integration boundaries

KAN-114 remains local and untouched. Its detail lookup, modal and service click handler must be merged separately; the optional DTO description is additive. KAN-112 and #73 own public business information and Navbar respectively. Keep the same profile query key so layout/home consumers share TanStack Query data, with the home consumer disabling only its mount refetch; the default behavior of all existing hook callers remains unchanged; do not import their unpublished commits.

PR #88 remains open at ff614c9: its bookable catalog is a provisional private selector, not this public paginated home catalog. Potential overlap: customer routes and ES/EN locales. Future integration should reuse this tenant-scoped service query rather than mount both catalog fetchers. No changes to #87/#88/#89 or the advanced staged KAN-135 are included.

## Verification and publication

Compare lint and Rules failures with an untouched detached develop worktree. Preserve all failures and do not edit unrelated files. No commit while mandatory global checks fail. All existing catalog commits remain ancestors; current develop is integrated by merge without rewriting history. No push or PR is authorized.

## Current verification checkpoint

Baseline develop (`199a202`) reproduces 7 import-order lint errors in validateSignUpLink.test.ts (1), PasswordInput.tsx (2), BusinessProfileForm.tsx (3), ServiceDiscountsPage.test.tsx (1). Rules reproduce 87 passing / 4 failing: pending-business service creation, subscription writes, business slug access/takeover and client profile creation. These are inherited write-policy failures; KAN-113 changes neither Rules nor write paths. The staged merge also reports an inherited extra EOF blank line in the KAN-63 spec; the story diff against develop passes whitespace checking.

After fixing `e2e/public-service-catalog.spec.ts` (`catalog.boundingBox()` without DOM globals under `tsconfig.node.json`, delegating emulator seeding solely to `e2e/globalSetup.ts`) and wrapping `testI18n.changeLanguage` in `act(...)` in `BusinessHomePage.test.tsx`, `format:check`, `typecheck`, `build`, focused lint, and focused Vitest (`8` files, `68/68` tests) pass with 0 errors. Re-running the full Vitest suite with controlled concurrency (`npm run test:run -- --maxWorkers=2`) passes `130/130` files (`881/881` tests), confirming the earlier parallel `PlanDetailPage.test.tsx` timeout was CPU contention on lazy route loading (`landingRoutes`) under unconstrained worker spawning. `npx playwright test e2e/public-service-catalog.spec.ts --workers=1` passes `2/2` against local Firebase emulators, and `npm run test:rules` in this worktree reproduces `87/91` passing with the same `4` inherited `develop` failures (`0` KAN-113 failures). The composite `services` (`status` ASC, `name` ASC, `COLLECTION`) index in `firestore.indexes.json` matches the active paginated query and `getCountFromServer`, and must be deployed before production use. `origin/develop` moved to `0f5f35ddda9199de5d4c9cb0a11ddd2fdcb36e4d` (PRs #91-#97); the prepared `MERGE_HEAD` (`199a202439a4dc364a49f8a807efe42922f74eb6`) is preserved intact. Do not modify unrelated stories to hide inherited gates.
