# KAN-112: approved visual transfer

Status: local preparation, no push/PR. Retain original history and all selected story fixes.
Base develop: 02019d44fc101280766e49f7a3218fbe9d48661b. Original worktree stays untouched.
Canonical criteria: src/modules/customer/features/business-home/specs/SPEC.md.
Approved reference: C:/tmp/booking-customer-demo/docs/reviews/2026-11-22-demo-public-business-visual.md.

Scope KAN-112: information/hours only; no catalog, currency or detail implementation.

Preserve all happy/error/edge cases of this story, optional data, ES/EN, profile query reuse and
tenant isolation. No fields blocked by decisions are introduced. No shared emulator writes.
Changes are adapted from the approved demo only after recovering original working files.

Assumption confirmed by the user: 9 services per page replaces the previous default-page-size
assumption only for KAN-113. Modal activation requires the onServiceClick owner from KAN-114.
Without that owner, standalone catalog cards remain non-interactive rather than exposing dead buttons.
A temporary compatibility worktree will wire the actual KAN-114 adapter/modal and KAN-112 section.

Validation: format, lint focused/global, typecheck, build, focused/general tests, isolated Rules,
and browser E2E. Global inherited failures block commits; never fix unrelated source here.
