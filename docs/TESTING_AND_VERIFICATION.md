# Testing and Verification

## Scope and evidence

December 15, 2026 — integrated UI/API merge, branch `integration/ui-api-bridge`, pre-merge HEAD `934ac4a`, merge target `d92e82e`. Results combine user-confirmed browser checkpoints, terminal/database output and source review reports. They are not an independent replay of the application. Historical records remain in the requirements and integration guide archives.

| Batch | Scope | Recorded result |
|---|---|---|
| 6F.1 | Compilation/startup/configuration | 8/8 |
| 6F.2 | Authentication and roles | 29/29 |
| 6F.3 | Destinations and Saved Places | 34/34 |
| 6F.4 | Booking lifecycle | 48/48, reconciled criteria |
| 6F.5 | Inquiry lifecycle | 57/57, reconciled criteria |
| 6F.6 | Messaging and reuse | 54/54, reconciled criteria |
| 6F.7 | API failure/recovery and concurrency scenarios | 37/37, reconciled criteria |
| 6F.8 | UI corrections and regression | 27/27 review/activity checks reported; 9/9 targeted corrective retests; 29/29 final cross-module browser checks |
| 6F.9 | Final utility regression | 21/21 user-confirmed |
| 6F.9 | Final Nuxt build | Exit 0 user-confirmed |

Counts are grouped checkpoints, may overlap, and are not a coverage percentage. Final build/test logs were not included in the final source review report. Earlier 6F.8 responsive checks identified a heritage overflow defect, corrected and retested; no claim of formal accessibility certification.

## Final cross-module regression

| Group | Expected and reported result | Status |
|---|---|---|
| A (6) | Cancel pending booking, retain success feedback after filtered card disappears, persist after reload | Pass |
| B (6) | Answer pending inquiry, retain success feedback after filtered card disappears, persist response | Pass |
| C (10) | Client bookings, inquiries, conversations, saved places, reviews and destination action eligibility | Pass |
| D (7) | Second-client isolation, session refresh and no blocking runtime errors | Pass |

Database evidence: booking `x-9tgu8J5dU` cancelled; inquiry `6IQf57RqBjc` answered with the final regression sample response. No duplicate record IDs or conversation tuples. Two extra records (bookmark and review) were explicitly confirmed intentional. Counts below are pre-cleanup, not seed restoration evidence.

| Collection | Intended seed | Final test working copy |
|---|---:|---:|
| Users | 3 | 3 |
| Destinations | 9 | 9 |
| Saved Places | 2 | 3 |
| Reviews | 3 | 5 |
| Bookings | 0 | 8 |
| Inquiries | 0 | 6 |
| Conversations | 0 | 2 |
| Messages | 0 | 13 |
| Total | 17 | 49 |

`$schema` is metadata. Preserve the test database and audit reports before approved cleanup. No database restoration or merge commit has yet been verified.

## Corrections and limitations

- BUG-01 review grammar, BUG-03 inquiry toolbar, BUG-04 message composer, BUG-05 heritage overflow: corrected and retested. BUG-06 responsive navigation: intentional design, not a defect.
- REG-01 booking feedback and REG-02 inquiry feedback: browser and persisted state verified.
- BUG-02 Chrome form identifier warning deferred.
- Successful verified-booking review creation was historically demonstrated using a completed-booking fixture (Phase 7N.5D); not independently repeated after the merge. Orphan bookmark removal was not independently exercised in final browser testing.
- Earlier controlled review submission, isolated eligibility failure, deterministic multi-booking selection and other historical evidence gaps remain as recorded in the archives. Latest slow-network/account-switch tests do not establish server-side atomicity or cancellation of dispatched writes.
- Duplicate reservation details are permitted; no capacity or availability enforcement. Additional manual test writes were reconciled rather than deleted.
- Prior dependency audit reported nine moderate and one high vulnerability; remediation and current reassessment pending. Full TypeScript checking and formal WCAG compliance not established.
- Mock authentication, authorization, verification and persistence do not establish production security. Real backend integration, server-side uniqueness, moderation, availability, real-time messaging and deployment remain pending.

## Reproduction and evidence preservation

Use the verified Node/npm environment and local mock API described in the integration guide. Run `npm.cmd test` and `npm.cmd run build`. For browser tests use separate synthetic client and establishment sessions; check validation, ownership, persistence, errors and recovery. Inspect raw mock collections with exact string-ID filtering rather than relying on numeric-looking query parameters. Do not create additional records during final cleanup verification.

Evidence references (local audit filenames, not repository links): `BATCH_6F8_IMPLEMENTATION_DIFF.txt`, `BATCH_6F8_FINAL_CORRECTIVE_DIFF.txt`, `BATCH_6F9_FINAL_REVIEW.txt`, `BATCH_6G1_DOCUMENTATION_AUDIT.txt`, and the recorded 6F.8F terminal output and user confirmations. Archive original reports outside the repository; this summary does not replace raw evidence.
