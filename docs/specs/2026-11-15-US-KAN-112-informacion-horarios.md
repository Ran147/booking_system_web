# KAN-112 - Complete public business information with integrated opening hours

| Field | Value |
| --- | --- |
| Portal | customer |
| Story | KAN-112 only |
| Existing implementation | `443e4c3` on KAN-112-customer-business-info |
| Current develop | `96ad890149075a05bd80bd362f0b11c029a6837f` |
| Feature spec | src/modules/customer/features/business-home/specs/SPEC.md |
| Status | Independent functionality verified; publication blocked by inherited gates |

## Confirmed dependencies

KAN-64 is integrated through PR #76. The existing business document stores
`businessHours` as weekday keys monday through sunday, each an array of at most
two `{ opensAt, closesAt }` ranges in local HH:mm, and `timeZone` as its IANA
zone. The writer rejects reverse or overlapping same-day ranges. This task only
reads those fields; it does not change their persistence or implement KAN-64.

PR #73 (KAN-107) and PR #54 (KAN-199) remain open, at `64db2ec` and `efc4fa3`.
KAN-112 stays independent of them. Current develop has Q10 canonical account
writer changes and getAvailability (#84); production availability is in open
PR #87. None of these account/backend implementations is changed here.

## Scope and public contract

Extend the existing public BusinessPublicProfile projection with optional,
nullable businessHours and timeZone. Existing profiles without them remain
compatible. Validate public hours against the real weekday/range shape, HH:mm,
opensAt < closesAt, the existing two-range limit and sorted non-overlap. Invalid
optional schedule fields do not hide an otherwise valid public identity. Unknown
private fields are still stripped by the public profile adapter.

Read the document once through CustomerLayout and its existing slug-scoped
query. Share identity and schedule through CustomerOutletContext. Do not call
the business-portal fetchBusinessHours hook: it can update timeZone during a
read. There are no writes, new queries, endpoints or routes in this task.

## Display and timezone semantics

- Retain name, logo, description, inactive/suspended notice, retry, not-found,
  loading states, slug normalization, Footer and Outlet.
- Show the week from Monday through Sunday with localized weekday names and
  local opening ranges; an empty day array is closed according to KAN-64.
- Preserve split shifts. Never convert stored wall-clock hours to the device
  timezone: they already describe local business time. Use Intl for localized
  times with a fixed UTC anchor solely for display, and explicitly label the
  validated business IANA zone. Do not infer the zone from the device.
- If no valid hours or IANA zone exists, show a translated unavailable-schedule
  message. Do not replace missing data with Costa Rica, UTC or invented hours.
- Reuse semantic components and responsive definition-list rows. All new text
  lives in customer ES/EN; time and weekday formatting uses Intl.

## Acceptance and tests

Existing AC-KAN-112 ids remain unchanged in the feature spec.

| Criteria | Implementation/test boundary |
| --- | --- |
| AC-KAN-112-01, 04 | Public schema, localized week, split ranges, explicit zone and device-timezone independence |
| AC-KAN-112-02, 03, 05, 06, 10 | Retain identity/states, missing optional fields, retry and unpublished-business behavior |
| AC-KAN-112-07, 08, 09 | Preserve slug normalization, tenant-scoped cache and static-route priority |
| All | No duplicate profile query; test switching between businesses and public-field projection |

## Compatibility with KAN-107

Its current CustomerLayout has a Navbar and central unavailable notice, while
KAN-112 shares data through Outlet and normalizes slugs. Expect overlapping
layout/model/hook edits when combined. Inspect/test in an isolated temporary
integration, preserving Navbar, Footer, Outlet context and one unavailable
notice. Do not merge KAN-107 commits into the KAN-112 story branch or publish
any integration-only changes.

## Boundaries and publication

No KAN-113/114/115/116/135 behavior is added. The independent future PR must only
contain KAN-112 against develop. Respect git-workflow: no forced commit while
mandatory gates fail. Preserve principal and KAN-135 index/worktree fingerprints.
No push or PR is authorized.

The optional Outlet flags hasBusinessIdentityInHeader and
hasUnavailableNoticeInLayout allow an integrated Navbar/layout to own identity
and status exactly once. They default to false in the independent branch. They
are presentation ownership, not a new query or authorization mechanism.

## Verification checkpoint

64 focused and 883 general tests pass. The isolated KAN-107 combination passes
typecheck and 9 tests. Both new public-page E2E scenarios pass, including mobile
in dark mode and a device timezone different from the business. Existing
business-status E2E failure was reproduced on clean develop. See
`docs/reviews/2026-11-15-KAN-112-auto-review.md` for inherited gates, the three
Navbar conflicts, preservation proofs and publication prerequisites.

The final fetch detected open PR #88 (US-139-interfaz, ff614c9): availability UI
and minimal service selection now exist outside develop. It overlaps local
KAN-135 and places its booking entry in the placeholder replaced by KAN-112.
Coordinate that entry with KAN-116 and the PR author before combining the
stories; no booking entry or external implementation is added in this task.
