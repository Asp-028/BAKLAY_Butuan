# Expanded Requirements and Backend Coordination

Current integration snapshot: December 15, 2026. Branch `integration/ui-api-bridge`. The UI/API merge is under final review; no merge commit or production deployment is claimed.

Authentication/profile, destinations, Saved Places, reviews/community, bookings, structured inquiries and private messaging are implemented and mock-tested with limitations. Actual backend integration remains pending. Historical phase records below retain their original context and are not current instructions.

## Current mock-first business rules

All rules below are implemented frontend contracts, provisional until backend alignment. They are not server authorization.

| Capability | Client | Establishment |
|---|---|---|
| Browse destinations and reviews | Yes | Yes |
| Self-register | Yes | No |
| Edit own profile | Yes | Yes |
| Save/remove places | Own records | No |
| Request/cancel booking | Own pending bookings | No |
| Manage booking requests | No | Currently owned destinations |
| Create/cancel/close inquiry | Own records | No |
| Answer inquiry | No | Currently owned destinations |
| Start conversation | Yes, valid destination owner | No |
| Read/send messages | Participant | Participant with current ownership |
| Submit review | Eligible client | No |
| Manage destination or other accounts | Not implemented | Not implemented |

### Bookings
General reservations only: destination ID, date, time, guest count and optional notes. Identity, owner, status and timestamps are derived internally. Destination must exist, be bookable and have a valid establishment owner. Schedule must be strictly future in Philippine local time, with valid calendar date and time; guests must be integers 1–20; trimmed notes maximum 500 UTF-16 code units.

- `pending → cancelled`: owning client.
- `pending → confirmed` or `rejected`: current establishment owner.
- `confirmed → completed`: current establishment owner, at or after scheduled time.
- Terminal statuses cannot be changed. No payment, checkout date, capacity, availability or duplicate-reservation prevention.

### Structured inquiries
Separate from private messages. Bookable and non-bookable destinations with a valid owner may receive inquiries. Trimmed subject 5–100 Unicode code points; message and response 10–1,000; each must contain a Unicode letter. IDs must be valid (not empty, `.` or `..`).

- `pending → answered`: assigned establishment with current ownership, one response.
- `pending → cancelled` and `answered → closed`: owning client.
- No reopening, editing, deletion or multiple replies. Historical client cancellation/closure remains allowed after ownership changes.

### Private messaging
Client starts or reuses an exact client/destination/establishment tuple. Both participants can read and send subject to ownership checks. Historical client access remains after ownership changes, but sending to the former owner is blocked. Trimmed content 1–1,000 Unicode code points; multilingual text and emoji allowed. History sorted by timestamp then ID. Manual refresh only; conversation `updatedAt` is creation metadata. No real-time transport, read receipts, typing, attachments or notifications.

### Reviews
Client-only; one review per client/destination. Bookable destinations require a persisted completed booking matching client and destination; non-bookable destinations do not. Missing/invalid eligibility data fails closed. Rating integer 1–5; trimmed comment 10–1,000 Unicode code points, with letter requirement and conservative repetition/spam checks. Qualifying booking produces `verifiedBooking: true` and deterministic booking ID; non-bookable reviews are unverified. Legacy seed reviews are not retroactively verified. No review edit/delete, title or photo attachment. Verification is mock evidence, not proof of truthfulness.

### Saved Places and profile
Bookmarks are client-account scoped. Details require an existing destination; Book requires valid owner and strict bookability; Inquire/Chat require valid owner regardless of bookability. Actions recheck current account and destination context. Remove remains available for an owned orphan record. Review eligibility is independent of bookmarking; review submission is through destination/community UI. Name/email are API-backed; username, bio and photo remain browser-local per account. Username 1–30 allowed letters/numbers/dot/underscore/hyphen, bio maximum 160, photo image type up to 2.5 MB. No username uniqueness guarantee.

## Backend alignment checklist

Confirm server-issued sessions and roles, establishment ownership (including multiple destinations), scoped collection access, stable string IDs, request/response/error shapes, server timestamps, atomic status transitions and uniqueness, referential integrity, booking availability/capacity, review eligibility and moderation, pagination and filtering. Decide whether payments, notifications, real-time messaging, attachments, review editing and destination administration are in scope. Frontend guards cannot prevent direct API access or undo dispatched writes.

See [testing and verification](TESTING_AND_VERIFICATION.md) for the latest merge results and remaining gaps.

---

## Historical requirements and verification archive

The following original document is preserved verbatim for historical evidence. Earlier proposed rules, old branch references, baseline counts, 20-character review threshold and temporary UI limitations are superseded by the current sections above. Historical test outcomes are not automatically current regression passes.

# Expanded Requirements and Backend Coordination

This document expands the implemented frontend integration into the
instructor-requested client/establishment workflows. It is a coordination
document, not a finalized backend specification.

Labels:

- **EXISTING**: implemented in the current frontend source.
- **PROVISIONAL**: temporary behavior for mock-first development that will be
  aligned with the backend team.
- **TBD**: unresolved decision requiring backend/team confirmation.

## 1. Existing reusable frontend functionality

### Existing authentication and profile

- `app/types/auth.ts`
- `app/services/auth.service.ts`
- `app/stores/auth.ts`
- `app/middleware/auth.ts`
- `app/middleware/guest.ts`

Existing behavior:

- Login, registration, profile retrieval, profile update, and logout.
- `auth-user` cookie persistence and runtime validation.
- `currentUser`, `isAuthenticated`, `loading`, and `error`.
- Request sequencing and logout/account-switch protection.
- Auth middleware redirects unauthenticated users to `/login`.
- Guest middleware redirects authenticated users to `/`.

The current authentication implementation is a mock/client-side design.
It is not a production authentication or authorization policy.

The provisional role contract is:

```ts
export type UserRole = 'client' | 'establishment'
```

Mock users with IDs `1` and `2` are clients. A new mock establishment account
uses ID `3`. Existing client IDs, credentials, and relationships are preserved.
Legacy cookies without a supported role are cleared and require reauthentication.

### Existing destinations

- `app/types/destination.ts`
- `app/services/destination.service.ts`
- `app/stores/destination.ts`

Reusable behavior:

- All destination retrieval.
- Featured destination retrieval.
- Destination detail retrieval.
- ID normalization and path encoding.
- Independent collection/detail request sequencing.
- Loading, error, and failure-state handling.

### Existing reviews

- `app/types/review.ts`
- `app/services/review.service.ts`
- `app/stores/review.ts`

Reusable behavior:

- All, destination-filtered, and selected review retrieval.
- Authenticated review submission.
- Destination existence validation.
- Integer rating 1–5.
- Non-empty trimmed comment.
- Submission guards and account/name-change invalidation.
- Stable error normalization.

### Existing Saved Places

- `app/types/saved-place.ts`
- `app/services/saved-place.service.ts`
- `app/stores/saved-place.ts`

Reusable behavior:

- Current-user Saved Places retrieval.
- Cross-account access rejection.
- Save, unsave, and existing-record detection.
- `isSaved(destinationId)`.
- Account-switch invalidation.

### Existing UI and documentation

- `docs/FRONTEND_INTEGRATION_GUIDE.md`
- Current branch has only `app/pages/index.vue`.
- Read-only `origin/feature/frontend-ui` provides home, Explore, login/register
  placeholders, community placeholder, header/footer/layout, destination card,
  and section heading.

## 2. New instructor requirements and proposed scope

### PROVISIONAL scope

- Two user roles: client and establishment.
- Client booking workflows.
- Establishment booking management.
- Client inquiries to establishments.
- Establishment inquiry responses.
- Explore chat/messaging between client and establishment.
- Review credibility, eligibility, duplicate prevention, and content validation.
- Frontend and backend data validation demonstrations.
- Actionable workflows after saving a place.

### Existing functionality to preserve

- Auth/profile behavior.
- Destination and featured retrieval.
- Existing review retrieval and submission.
- Saved Places retrieval/save/unsave.
- Existing loading/error and stale-response protections.
- Existing 43/45 verification record.
- Two deferred controlled review scenarios.

## 3. Client and establishment permission matrix

The following matrix is **PROVISIONAL**. Exact role names and authorization
policy are **TBD**.

The provisional frontend role contract is:

```ts
export type UserRole = 'client' | 'establishment'
```

This is a frontend coordination contract only. The backend may change the
role representation, ownership model, or authorization policy.

| Capability | Client | Establishment |
|---|---:|---:|
| Browse destinations | Yes | Yes |
| Save places | Yes | **TBD** |
| Create booking | Yes | No |
| View own bookings | Yes | **TBD** |
| View establishment bookings | No | Yes |
| Create inquiry | Yes | No |
| View own inquiries | Yes | **TBD** |
| Respond to inquiry | No | Yes |
| Send messages | Yes | Yes |
| View own conversation threads | Yes | Yes |
| Create review | Eligible client only | No |
| View reviews | Yes | Yes |
| Manage destination profile | No | Own establishment only |
| Manage other accounts | No | No |

**TBD decisions**

- Whether establishment accounts can save places.
- Whether a client can contact multiple establishment accounts.
- Whether establishment accounts can have multiple destinations.
- Whether role assignment is server-controlled or selected during registration.
- Whether role changes require administrator approval.

## 4. Proposed booking lifecycle and ownership rules

### PROVISIONAL lifecycle

The UI should model a sequence, but exact status values are **TBD**:

1. Client submits a booking request.
2. Establishment receives the request.
3. Establishment accepts or rejects it.
4. Client may cancel before a terminal state.
5. Establishment marks an accepted booking as completed.
6. Terminal states are immutable except for documented administrative action.

The exact status set, transition matrix, and cancellation deadline are **TBD**.

### PROVISIONAL ownership rules

- A client may create a booking only for themselves.
- A client may view/cancel only their own bookings.
- An establishment may view/manage only bookings for its owned destination.
- An establishment may not modify another establishment's booking.
- Backend authorization must enforce ownership; frontend role checks are UX only.

**TBD**

- Does a booking belong to a client, establishment, destination, or all three?
- Is an establishment associated with one destination or multiple?
- Which actor may cancel at each lifecycle stage?
- Is there a booking capacity or availability rule?
- Is payment or deposit involved?

## 5. Inquiry and messaging requirements

### Inquiry — PROVISIONAL

An inquiry is a structured request from a client to an establishment.

Minimum frontend behavior:

- Destination/establishment selection.
- Subject/topic.
- Message/body.
- Client identity derived from authenticated session.
- Loading, error, empty, and success states.
- Establishment inbox and response workflow.
- Client inquiry history.

**TBD**

- Inquiry categories.
- Required fields and length limits.
- Inquiry status values.
- Whether an inquiry can be converted to a booking.
- Whether an establishment can close or reassign an inquiry.
- Notification behavior.

### Messaging — PROVISIONAL

Explore chat/messaging should support a thread between authenticated client
and establishment participants.

Minimum frontend behavior:

- Conversation list.
- Thread message list.
- Sender identity and timestamps.
- Send-message form.
- Empty/loading/error states.
- Client and establishment inbox views.
- Prevent sending empty or oversized messages.

**TBD**

- Real-time transport: polling, WebSocket, SSE, or another mechanism.
- Read/unread semantics.
- Message edit/delete policy.
- Attachment support.
- Conversation creation/authorization policy.
- Blocking/reporting/moderation.

## 6. Review eligibility, credibility, duplicate prevention, and validation

### Existing review validation

The current store validates:

- Authenticated user.
- Destination ID.
- Integer rating from 1 to 5.
- Non-empty trimmed comment.
- Destination existence.

### PROVISIONAL eligibility

Review submission should require a backend-confirmed eligibility event.
Candidate evidence includes a completed booking or a verified visit, but the
source is **TBD**.

Frontend should:

- Display why a review form is unavailable.
- Avoid assuming eligibility from Saved Places.
- Recheck eligibility after login/account switch.
- Preserve existing review submission guards.

### PROVISIONAL credibility

Credibility metadata may include:

- Verified booking/visit indicator.
- Review timestamp.
- Account identity.
- Establishment response.
- Moderation status.

Exact metadata and trust policy are **TBD**. The UI must not claim a review
is verified unless the backend supplies that fact.

### PROVISIONAL duplicate prevention

- One review per eligible client/destination combination is a candidate rule.
- Edit/review replacement behavior is **TBD**.
- Backend must enforce duplicate prevention; frontend checks are UX only.
- Existing client-side collection deduplication should remain intact.

### PROVISIONAL content validation

- Trim whitespace.
- Minimum/maximum comment length.
- Reject empty comments.
- Optional prohibited-content/spam checks.
- Rating type/range enforcement.
- Backend moderation and safe content handling.

Exact limits and moderation policy are **TBD**.

## 7. Saved Places post-save workflows

The existing store supports `savePlace()`, `unsavePlace()`, `isSaved()`, and
Saved Places retrieval.

### PROVISIONAL actionable workflows

After saving a destination, UI can offer:

- View destination details.
- Start a booking.
- Send an inquiry.
- Open/create a message thread.
- Write an eligible review.
- Remove from Saved Places.

### PROVISIONAL behavior

- Saved Places remain client-account scoped.
- Actions should use the destination ID and current authenticated account.
- A saved place does not itself grant booking, inquiry, messaging, or review
  eligibility.
- Loading/error/empty states must remain visible.
- A failed save must not present a success action.

**TBD**

- Whether establishment accounts can save places.
- Whether Saved Places should include a recent-action summary.
- Whether a saved destination can be converted into a booking or inquiry.

## 8. Backend API contract checklist

Existing implemented contracts are documented in
`docs/FRONTEND_INTEGRATION_GUIDE.md`. Proposed modules require a backend
contract review before frontend implementation.

For each proposed module, confirm:

### Authentication/roles

- Authentication method and session/token lifecycle.
- Role field/enum and role assignment.
- Establishment ownership relation.
- Cookie/session migration behavior.
- Unauthorized and forbidden response behavior.
- Account-switch/logout invalidation.

### Booking

- Create request shape.
- Read/list/filter shape.
- Ownership and authorization.
- Lifecycle/status values.
- Allowed transition rules.
- Cancellation and completion rules.
- Availability/capacity behavior.
- Error/status semantics.

### Inquiry

- Create/list/read response shapes.
- Client/establishment ownership.
- Inquiry category and required fields.
- Status values and transition rules.
- Response/close behavior.
- Pagination/filtering requirements.

### Messaging

- Conversation creation/list/read shapes.
- Participant authorization.
- Message create/read shape.
- Real-time mechanism.
- Read/unread behavior.
- Ordering/pagination.
- Attachment/moderation requirements.

### Review

- Eligibility endpoint or eligibility field.
- Credibility/verification fields.
- Duplicate rule.
- Content limits/moderation.
- Edit/delete/response behavior.
- Error/status semantics.

### Saved Places

- Account-scoped list/create/delete contracts.
- Duplicate behavior.
- Ownership authorization.
- Destination existence validation.

No proposed endpoint, schema, status, or authorization policy is finalized
until backend/team confirmation.

## 9. Required UI pages and components

### Client UI

Pages:

- Login/register.
- Profile.
- Destination detail.
- Saved Places.
- Booking create/history/detail.
- Inquiry create/history/detail.
- Messaging/conversation.
- Review submit/history.

Components:

- Role-aware header/account menu.
- Destination actions.
- Booking form/status card.
- Inquiry form/status card.
- Conversation list/thread/message composer.
- Review form/credibility badge.
- Saved Place action panel.
- Loading/error/empty states.

### Establishment UI

Pages:

- Establishment dashboard.
- Establishment profile/destination ownership.
- Booking inbox/detail.
- Inquiry inbox/detail.
- Messaging/conversation.
- Review visibility/moderation view.

Components:

- Establishment navigation.
- Booking management controls.
- Inquiry response form.
- Conversation thread.
- Review/credibility display.
- Ownership/access-denied state.

### Shared UI

- Authenticated/guest route guards.
- Role-aware navigation.
- API error/empty/loading primitives.
- Confirmation dialogs.
- Unauthorized and not-found pages.

## 10. Positive and negative validation scenarios

### Authentication and roles

Positive:

- Client login reaches client navigation.
- Establishment login reaches establishment navigation.
- Valid role-specific route succeeds.
- Logout clears role and session state.

Negative:

- Missing/invalid role is rejected.
- Client cannot open establishment-only route.
- Establishment cannot open client-only mutation route.
- Malformed cookie is cleared.
- Role change invalidates active account-dependent operations.

### Booking

Positive:

- Client submits valid booking.
- Establishment views owned booking.
- Allowed lifecycle transition succeeds.
- Client cancels allowed booking.

Negative:

- Missing required booking fields.
- Invalid date/time or impossible value.
- Cross-establishment booking access.
- Client attempts establishment action.
- Invalid lifecycle transition.
- Duplicate/unsupported request.

### Inquiry

Positive:

- Client submits valid inquiry.
- Establishment views/responds to owned inquiry.
- Client sees response.

Negative:

- Empty subject/body.
- Cross-account inquiry access.
- Establishment replies to unrelated inquiry.
- Invalid inquiry status transition.

### Messaging

Positive:

- Authorized participants send/read messages.
- Empty thread has a clear empty state.
- Message ordering is stable.

Negative:

- Unauthenticated send.
- Unauthorized participant access.
- Empty/oversized message.
- Cross-conversation message injection.
- Invalid thread ID.

### Review

Positive:

- Eligible client submits valid review.
- Verified credibility metadata is displayed only when supplied.
- Duplicate prevention returns the agreed error.

Negative:

- Non-authenticated review.
- Ineligible client.
- Invalid rating.
- Empty/oversized comment.
- Duplicate review.
- Establishment attempts client review submission.

### Saved Places

Positive:

- Client saves/unsaves destination.
- Saved destination exposes booking/inquiry/message/review actions.
- Existing record is reused.

Negative:

- Cross-account Saved Places access.
- Invalid destination ID.
- Duplicate save.
- Save action for unauthenticated user.

## 11. Updated Phase 7G–10 roadmap

### Phase 7G — Requirements and backend coordination

- Approve role model and permission matrix.
- Approve booking/inquiry/messaging high-level contracts.
- Approve review eligibility and validation rules.
- Identify backend owners and response/error conventions.

### Phase 7G.2 — Provisional role authentication

- Add provisional role types and mock role data.
- Project roles through auth service/store.
- Validate roles in runtime cookies.
- Add client/establishment middleware and role helpers.
- Guard client-only review and Saved Places mutations.
- Preserve existing auth/profile behavior and concurrency protections.

### Phase 7H — Booking and review eligibility

- Define booking contract and lifecycle.
- Implement booking type/service/store.
- Add client and establishment booking UI.
- Connect review eligibility to backend-confirmed evidence.
- Add duplicate/content validation.

### Phase 7I — Inquiry and messaging

- Define inquiry and conversation contracts.
- Implement inquiry type/service/store.
- Implement messaging type/service/store.
- Add client/establishment inbox and thread UI.
- Confirm real-time strategy.

### Phase 7J — Saved Places and presentation integration

- Add actionable destination Saved Places panel.
- Connect booking, inquiry, messaging, and eligible review actions.
- Preserve account isolation and stale-response protections.
- Integrate UI branch pages/components and role-aware navigation.
- Complete loading/error/empty/unauthorized states.
- Demonstrate positive/negative validation scenarios.
- Run actual backend verification and revisit the two deferred scenarios.

## 12. Unresolved decisions requiring backend/team confirmation

The following remain **TBD**:

- Exact client/establishment role schema.
- Role assignment and role-change policy.
- Establishment ownership model.
- Booking status values and transition rules.
- Booking cancellation, completion, capacity, and availability rules.
- Inquiry categories, status values, and response/close rules.
- Messaging transport, participant model, read/unread, and moderation.
- Review eligibility source.
- Review credibility metadata.
- Duplicate review rule.
- Comment length and content moderation policy.
- Saved Places support for establishment accounts.
- Actual backend authentication/session strategy.
- Backend error/status conventions.
- Pagination, filtering, and ordering behavior.
- Notification requirements.

## 13. Verification record

The existing Phase 7D/7E record remains:

- 43/45 tests passed.
- 42 automated tests passed.
- 1 manual cookie persistence test passed.
- All 12 live mock API tests passed.
- Two controlled review submission scenarios remain deferred:
  1. Retrieval and duplicate submission blocked during submission.
  2. General submission failure uses safe fallback.

This document does not claim those deferred scenarios passed.

## 14. Phase 7H targeted mock verification

The provisional role authentication implementation was verified with 12/12
targeted browser scenarios against the mock API:

1. Client login and role helpers.
2. Establishment login and role helpers.
3. Registration cannot assign establishment privileges.
4. Profile update preserves role.
5. Valid role cookie persists after reload.
6. Legacy cookie missing role is rejected and cleared.
7. Unsupported role cookie is rejected and cleared.
8. Logout clears authentication and role helpers.
9. Client and establishment middleware authorization behavior.
10. Client review/Saved Places mutations.
11. Establishment mutation rejection without writes.
12. Same-user client-to-establishment role transition invalidates pending
   review and Saved Places operations.

Test 12 was intentionally scoped to frontend state protection:

- Pending review and Saved Places actions returned `null`.
- Only GET requests were intercepted.
- No unauthorized write request was dispatched.
- The original authenticated client session was restored.
- The test did not claim that a server write was cancelled after dispatch.

A previous Test 10 review remained in the browser's in-memory review
collection. That cached record was not a newly submitted review and was not
written to `mock/db.json`. The mock database remains at the seed baseline.

### Phase 7H implementation summary

- Added provisional `UserRole = 'client' | 'establishment'`.
- Added role fields to auth types and mock account projections.
- Added runtime role validation and legacy-cookie invalidation.
- Added role helpers and client/establishment middleware.
- Added client-only review and Saved Places mutation guards.
- Preserved retrieval behavior, request sequencing, account-switch protection,
  submission guards, and existing auth/profile behavior.
- Added a mock establishment account while preserving existing client IDs,
  credentials, and relationships.

### Permanent UI limitation

The integration branch has no permanent login UI. Browser role verification
used temporary testing pages, which are removed after verification.
Production UI integration remains a separate frontend-ui handoff task.

### Actual backend authorization requirements

Frontend role checks and JSON Server do not provide server-side security.
Actual backend integration must verify:

- Server-issued role/session data.
- Role assignment and role-change policy.
- Establishment ownership.
- Authorization for review and Saved Places mutations.
- Request-level validation and error/status contracts.
- Role-aware middleware behavior against real backend sessions.

The two previously deferred Phase 7D controlled review scenarios remain
outside this Phase 7H mock verification record.

## 15. Phase 7I provisional booking contract

Phase 7I adds only general reservation requests. It does not implement
review eligibility, inquiry, chat, payments, real-time availability, or
overbooking prevention.

### Provisional destination ownership

- `Destination.establishmentId` is `string | null`.
- `Destination.isBookable` is boolean.
- Mock destination 1 is owned by establishment account 3 and is bookable.
- Mock destination 2 is owned by account 3 but is not bookable.
- Mock destination 3 is unowned and not bookable.
- Ownership is temporary mock data, not backend authorization.

### Provisional booking fields

The frontend booking record has:

- `id`, `clientId`, `destinationId`, `establishmentId`
- `bookingDate`, `bookingTime`, `guestCount`, `notes`
- `status`, `createdAt`, `updatedAt`

The create payload accepts only destination ID, date, time, guest count, and
optional notes. Client, establishment, status, and timestamps are derived by
the store/service workflow.

### Provisional status transitions

Status values are `pending`, `confirmed`, `rejected`, `cancelled`, and
`completed`.

The mock-first frontend permits:

- Client: pending to cancelled for the client's own booking.
- Establishment: pending to confirmed or rejected.
- Establishment: confirmed to completed.

Completed status is rejected before a scheduled date/time.

### Provisional validation

- Authenticated client required for creation and client cancellation.
- Authenticated establishment required for establishment status updates.
- Destination must exist, be bookable, and have a valid establishment owner.
- Date must be a valid `YYYY-MM-DD` calendar date and cannot be past.
- Time must be valid `HH:mm` Philippine local time.
- Same-day elapsed time is rejected.
- Guest count must be an integer from 1 to 20.
- Notes are optional, trimmed, and limited to 500 characters.
- Identity/status fields injected into create payloads are ignored.

### Backend coordination requirements

Actual backend integration must confirm:

- Establishment ownership and destination association.
- Server-issued role and account identity.
- Booking status values and transition policy.
- Cancellation and completion rules.
- Availability/capacity semantics.
- Request authorization and ownership checks.
- Stable request/response/error contracts.
- Whether booking timestamps are server-generated.
- Whether date/time is interpreted in Philippine local time.

The frontend guards are UX/provisional protections only. They do not prevent
direct API access or cancel a server write already dispatched.

## 16. Phase 7I verification summary

The provisional booking implementation was verified with 18/19 grouped mock
checkpoints and all 11 individual input-validation cases. Booking creation,
retrieval, confirmation, rejection, cancellation, and completion were
verified. Identity/status injection protection and unowned-destination
management rejection were verified.

Establishment retrieval excludes unowned fixtures, subject to final manual
verification. One persisted booking was observed during the duplicate
submission test; the record was identified as a temporary unowned fixture and
removed from `mock/db.json`. The browser's cached collection is not evidence
of a newly submitted review or booking.

The following remain deferred:

- D2 pending-request invalidation requires controlled concurrency evidence
  that was not sufficient for a PASS result.
- Independent store-level concurrency verification remains unconfirmed.
- Actual backend authorization and availability behavior remain unverified.

The mock-first booking contract is provisional:

- Destination ownership uses `establishmentId` and `isBookable`.
- Create payloads derive client, establishment, pending status, and timestamps.
- Client cancellation requires ownership and pending status.
- Establishment management requires current destination ownership.
- Completion requires the scheduled date/time to have arrived.
- Full collection retrieval is a JSON Server compatibility limitation;
  exact client-side filtering remains required.

Actual backend integration must verify server-side authorization, ownership,
availability/capacity, lifecycle transitions, timestamp authority, and
error/status contracts. Frontend guards do not provide server-side security.

## 17. Phase 7J provisional review eligibility and credibility

Phase 7J implements the Option C hybrid policy without changing permanent UI,
booking, auth, or Saved Places behavior.

### Provisional eligibility

- Only authenticated client accounts can submit reviews.
- Destination existence is validated through the destination service.
- A bookable destination requires a persisted completed booking matching both
  the authenticated client ID and destination ID.
- Pending, confirmed, rejected, cancelled, unrelated, or another-client
  bookings do not establish eligibility.
- A non-bookable destination allows an authenticated client review without a
  booking.
- Required booking or review data failures fail closed.

The booking service collection is queried directly; the booking store
collection is not used for eligibility.

### Provisional duplicate prevention

- One review per client/destination pair is enforced by the frontend before
  submission.
- Persisted destination reviews are retrieved and checked for the
  authenticated user ID.
- Existing overlapping-submission and request-version protections remain.
- Actual backend uniqueness enforcement remains required.

### Provisional content validation

- Rating remains an integer from 1 to 5.
- Comments are trimmed and must contain 20–1,000 Unicode characters.
- Empty, numeric-only, punctuation-only, obviously repeated-character, and
  excessively repeated-word comments are rejected.
- Checks are deterministic, dependency-free, Unicode-aware, and do not use
  sentiment or moderation services.
- Legitimate negative reviews are not rejected by sentiment.

The spam checks are conservative heuristics only. They do not claim to
detect all spam, abuse, or moderation issues.

### Provisional verification metadata

- `Review.verifiedBooking` is optional for legacy compatibility.
- `Review.bookingId` is optional.
- A qualifying completed booking produces `verifiedBooking=true` and a
  deterministic booking ID.
- A non-bookable destination produces `verifiedBooking=false` and no booking
  ID.
- Existing seed reviews remain unchanged and are not retroactively marked
  verified.
- Caller payloads remain limited to destination ID, rating, and comment.
- Reviewer identity, booking ID, and verification metadata are derived by the
  store and cannot be supplied by the caller.

### Backend requirements

Actual backend integration must verify:

- Server-side client role and authentication.
- Destination eligibility and ownership.
- Completed-booking eligibility evidence.
- Per-client/per-destination uniqueness.
- Review content limits and moderation policy.
- Verification metadata authority.
- Stable error/status contracts.
- Authorization for direct API requests.

Unresolved moderation decisions, credibility rules, and server-side
eligibility policy remain outside this provisional frontend implementation.

## 18. Phase 7J verification summary

Phase 7J mock verification produced 13/13 passing individual content-validation
cases and qualified passing manual batches. Guest and establishment review
submission were rejected. Missing completed booking and combined
nonqualifying booking eligibility were rejected.

Successful verified review creation used a completed booking reference.
English, Filipino, Bisaya, negative, and repeated-common-word comments were
accepted. Non-bookable destination reviews persisted with
`verifiedBooking=false` and no `bookingId`. Duplicate prevention and
identity/verification injection protection passed. Legacy review
compatibility, destination-specific retrieval, API failure handling, and
recovery passed.

Five successful test reviews persisted during the manual batches. The
temporary test page and all temporary test records were removed; mock
database baseline remains 3 destinations, 3 users, 3 original reviews,
2 Saved Places, and 0 bookings.

The final batch received a qualified pass because of a fixture persistence
discrepancy. The rejected booking fixture `t8SE1op7MzE` was initially
reported created but absent during final database verification. Its
disappearance is unexplained and is not classified as a confirmed production
defect or independently verified rejection for every booking status.

The qualifying completed booking remained present in both API and local
database verification and correctly matched the verified review.

Remaining limitations:

- Controlled concurrent review submissions remain unverified.
- Isolated booking eligibility API failure remains unverified.
- Missing or invalid `isBookable` metadata rejection is not functionally
  tested.
- Isolated rejected-booking eligibility verification remains deferred.
- Deterministic booking selection and spam thresholds are provisional.
- Common-word exemptions may permit some repetitive spam.
- Basic content validation and completed booking verification cannot prove
  review truthfulness.
- Actual backend authorization, eligibility enforcement, database uniqueness,
  moderation, and referential integrity remain required.

## 19. Phase 7K provisional structured inquiry contract

Phase 7K adds a mock-first structured inquiry module. It does not implement
chat, messaging, notifications, reopening, response editing, deletion, or
multiple replies.

### Provisional inquiry fields

The frontend inquiry record contains:

- `id`, `clientId`, `destinationId`, `establishmentId`
- `subject`, `message`, optional `response`
- `status`, `createdAt`, `updatedAt`, optional `respondedAt`

The public create payload accepts only destination ID, subject, and message.
The public response payload accepts only response text. Identity, status,
response metadata, and timestamps are derived internally.

### Provisional permissions

- Clients can create inquiries and retrieve only their own records.
- Establishments can retrieve only assigned inquiries whose destination
  ownership is currently valid.
- Establishments can answer a pending assigned inquiry.
- Inquiry owners can cancel pending inquiries and close answered inquiries.
- Client cancellation/closure remains available even if destination
  ownership changes.
- Guests cannot retrieve inquiry records through the store.

Private collection and selected-record cache behavior:

- Successful collection retrieval reconciles selected inquiry state to the
  authorized collection.
- Failed client collection retrieval clears selected detail state.
- Failed establishment collection or ownership verification clears both
  collection and selected detail state.
- Unauthorized single-record access evicts that record from cached
  collection state.
- Establishment response ownership failure evicts the affected record.
- Ordinary validation errors and invalid status transitions do not evict
  otherwise valid cached records.

### Provisional validation

- Destination ID must be valid and exist.
- Destination must have a valid establishment ID.
- Destination IDs are explicitly rejected when empty, whitespace-only,
  `"."`, or `".."`.
- Establishment ownership IDs must be exact, non-empty, and free of
  surrounding whitespace.
- The establishment account must exist with the establishment role.
- Subject is trimmed, 5–100 Unicode code points, and contains a Unicode
  letter.
- Message is trimmed, 10–1,000 Unicode code points, and contains a Unicode
  letter.
- Response is trimmed, 10–1,000 Unicode code points, and contains a Unicode
  letter.
- Both bookable and non-bookable destinations may receive inquiries.
- No booking or one-inquiry-per-destination rule is imposed.

### Provisional status lifecycle

- Creation always uses `pending`.
- Establishment: `pending` to `answered` with a response.
- Client owner: `pending` to `cancelled`.
- Client owner: `answered` to `closed`.
- Repeated responses, reopening, terminal-status modification, and invalid
  transitions are rejected.

### Mock limitations and backend requirements

The mock service retrieves full collections and filters exact string IDs
locally because JSON Server query coercion is incompatible with string
foreign IDs. The auth service also performs mock account lookup on the
client.

Actual backend integration must verify server-side authorization,
establishment ownership, atomic status/response updates, uniqueness or
concurrency rules, request/status error contracts, referential integrity,
and timestamp authority. Frontend guards cannot replace server-side security
or atomic concurrency enforcement.

## 20. Phase 7K verification summary

Phase 7K mock verification observed:

- Client-only inquiry creation and role restrictions.
- Bookable and non-bookable destination inquiries.
- 16/16 displayed grouped input-validation cases.
- Identity/status injection protection.
- Client retrieval and cross-client privacy restrictions.
- Establishment retrieval and response behavior.
- Cancellation, closure, and invalid status transitions.
- Ownership removal, individual cache eviction, collection filtering,
  unauthorized response rejection, client cancellation/closure after
  ownership changes, and ownership restoration.
- Two immediate creates produced one successful result and one null result,
  with exactly one additional persisted inquiry.
- API failure returned a safe error and cleared the collection; recovery
  retrieved all 11 records.
- Final pre-cleanup status distribution: 7 pending, 2 closed, 2 cancelled.

Evidence limitations:

- Full grouped response-validation results were not captured.
- Selected inquiry clearing during ownership changes, API failure, and logout
  was not independently verified.
- Logout evidence showed an empty collection but did not include
  authentication or selected-inquiry JSON.
- Post-restoration individual detail retrieval and response preservation for
  the second closed inquiry were not independently verified.
- Controlled in-flight account-switch testing and server-side atomic
  concurrency remain unverified.

Frontend guards remain provisional and do not replace backend authorization,
ownership enforcement, referential integrity, or atomic status transitions.
All inquiry contracts, validation thresholds, and lifecycle rules remain
pending backend alignment.

## 21. Phase 7L provisional destination messaging contract

Phase 7L adds destination-based private messaging. It does not implement
real-time delivery, notifications, attachments, read receipts, typing
indicators, or chat moderation.

### Provisional data contracts

Conversations contain:

- `id`, `clientId`, `destinationId`, `establishmentId`
- `createdAt`, `updatedAt`

Messages contain:

- `id`, `conversationId`, `senderId`, `content`, `createdAt`

Public start payloads accept only destination ID. Public send payloads
accept only conversation ID and content. Identity, participant, and
timestamp fields are derived internally.

### Provisional permissions

- Only authenticated clients can start conversations.
- Destination and establishment ownership must be valid.
- Existing exact client/destination/establishment combinations are reused.
- Both participants may retrieve conversation details and messages.
- Both participants may send messages while current destination ownership
  remains valid.
- Clients retain historical conversations after ownership changes but cannot
  send to the former establishment.
- Establishments require current destination ownership.
- Guests and unrelated accounts are rejected.

### Provisional validation and refresh behavior

- Message content is trimmed and limited to 1–1,000 Unicode code points.
- Empty or whitespace-only messages are rejected.
- Ordinary multilingual text, numbers, punctuation, and emoji remain allowed.
- Messages are manually refreshed; delivery is not real-time.
- Message history is sorted by timestamp and ID tie-breaking.
- Conversation updatedAt is creation-time metadata in this provisional
  implementation; latest activity is derived from messages when needed.

### Mock limitations and backend requirements

The mock service retrieves full collections and filters exact string IDs
locally. JSON Server query coercion is not trusted for foreign IDs.

Actual backend integration must verify:

- Server-side participant authorization.
- Atomic duplicate-conversation prevention.
- Message persistence and referential integrity.
- Timestamp authority.
- Ownership and role changes.
- Concurrency and stale-write protection.
- Real-time delivery, notifications, attachments, read receipts, and typing
  indicators if those features are later approved.

Frontend guards remain provisional and cannot replace server-side security,
atomic uniqueness, or message persistence guarantees.

## 22. Phase 7L verification summary

Phase 7L mock verification reported:

- Conversation creation/reuse and invalid destination validation: 8/8.
- Message validation and identity/timestamp injection protection: 7/7.
- Conversation switching and privacy: manually reported tested.
- Two-way messaging: client and establishment messages verified.
- Ownership restrictions and restoration: completed through manual and
  screenshot evidence.
- Historical client conversation access remained allowed after ownership
  removal, but sending to the former establishment was rejected.
- Historical non-empty message retrieval under changed ownership was not
  independently demonstrated.
- API failure returned a safe error, cleared the collection, reset loading,
  and recovered successfully.
- Final pre-cleanup persistence: 2 conversations and 5 messages, comprising
  4 client messages and 1 establishment reply.

Evidence distinction:

- Database/API checks support the final persisted record counts and
  ownership-restoration state.
- Screenshot evidence supports manual ownership and UI-state observations.
- Some conversation-switching, privacy, and ownership conclusions are
  manually reported rather than independently replayed from the current
  repository state.

Remaining limitations:

- Controlled concurrency and stale in-flight request testing remain
  unverified.
- Atomic duplicate-conversation prevention remains backend-dependent.
- Backend authorization, timestamp authority, referential integrity, and
  ownership enforcement remain required.
- Real-time delivery, notifications, attachments, read receipts, typing
  indicators, and server-side atomic concurrency are deferred.

All Phase 7L contracts and validation thresholds remain provisional pending
backend alignment.

## 23. Phase 7M Saved Places action availability

Phase 7M adds a lightweight reusable Saved Places action helper. It does not
change permanent UI, existing stores, database collections, or route
contracts.

### Exposed helper API

`useSavedPlaceActions()` provides:

- `getActionAvailability(savedPlace)`
- `getDestinationContext(savedPlace)`
- `startChat(savedPlace)`
- `unsaveSavedPlace(savedPlace)`
- `error`

The standalone `evaluateSavedPlaceActions()` function provides deterministic
availability evaluation for a saved place, destination, current user, and
establishment-account existence.

### Action rules

- View Details requires an existing destination.
- Book requires authenticated client role, valid current establishment
  ownership, valid boolean `isBookable`, and `isBookable === true`.
- Inquire and Chat require authenticated client role and valid current
  establishment ownership, regardless of bookability.
- Book, Inquire, and Chat additionally require that the current client owns
  the Saved Place record.
- Unsave requires authenticated client role and ownership of the saved
  record. It remains available if the destination is missing.
- Guest and establishment accounts cannot perform client-only actions.
- Missing or malformed ownership/bookability metadata fails safely.
- Disabled actions include a clear reason.

The helper captures the authenticated user ID and role before asynchronous
lookups. It rejects stale action execution after logout or account changes
and prevents stale requests from overwriting current composable errors.
Unsave is independent of destination/establishment lookups and delegates to
the existing Saved Places store. Delegated messaging and Saved Places errors
are propagated to the helper's error state.

Book and Inquire expose destination context for future forms; they do not
submit records. Chat explicitly reuses `messaging.startConversation()`.

### UI handoff guidance

UI developers should:

- Fetch Saved Places through the existing store.
- Call `getActionAvailability()` for each record.
- Render disabled actions with the returned reason.
- Use `getDestinationContext()` to populate future booking/inquiry forms.
- Call `startChat()` only from an explicit chat action.
- Call `unsaveSavedPlace()` only from an explicit unsave action.
- Treat availability as frontend guidance, not authorization.

### Backend limitations

Actual backend integration must verify server-side account ownership,
destination ownership, role authorization, and mutation authorization.
Frontend availability cannot prevent direct API access or cancel writes
already dispatched.

## 24. Phase 7M verification summary

Phase 7M mock verification reported:

- All nine grouped availability cases passed across client, establishment,
  and guest runs.
- Foreign Saved Place restrictions passed.
- Chat creation/reuse returned the same conversation ID with only one
  persisted conversation.
- Unsave returned true and reduced persisted Saved Places from two to one.
- Original mock baseline was restored: 3 destinations, 3 users, 3 reviews,
  2 Saved Places, 0 bookings, 0 inquiries, 0 conversations, 0 messages.
- Missing-destination unsave was verified at availability level only.

Evidence limitations:

- Controlled asynchronous session-change tests remain deferred.
- Actual backend authorization remains unverified.
- Frontend availability cannot replace server-side ownership or mutation
  authorization.

## Phase 7N.5D — Reviews and Community UI Integration

**Status:** Implemented and mock-tested
**Date:** December 14, 2026

### Completed Implementation

- Connected Community, destination detail pages, and profile review displays to the existing Pinia review store and mock API.
- Added a review adapter for API-to-UI data transformation.
- Replaced browser-only review storage with API-backed persistence.
- Implemented stable destination ID and authenticated account filtering.
- Integrated client-only review submission, rating validation, comment length validation, spam detection, duplicate prevention, and booking eligibility checks.
- Added verified booking indicators for qualifying reviews.
- Added loading, error, retry, and empty states.
- Preserved destination gallery, visitor information, and Saved Places functionality.
- Removed unsupported prototype review deletion and unused static review data.

### Testing Results

All 25 grouped mock testing checkpoints were reported as passed, with four additional corrective regression checks reported as passed.

A successful non-bookable destination review was confirmed through the mock API with `verifiedBooking: false`.

A temporary client with a completed booking successfully submitted a review containing `verifiedBooking: true` and a corresponding booking ID. Persistence was confirmed through the mock API.

The completed booking was inserted directly as a test fixture; the complete booking lifecycle was not exercised during this integration phase.

### Known Limitations

- Review titles, photo attachments, editing, and deletion are not supported by the current API contract.
- Legacy browser-only reviews are not migrated.
- Existing destination ratings remain separate from calculated review averages.
- Booking eligibility and credibility validation remain provisional frontend implementations.
- Production authorization, booking verification, duplicate prevention, moderation, and database integrity must be enforced by the actual backend.
- Controlled concurrent submissions and stale-session scenarios require further backend integration testing.

### Integration Status

Changes are maintained locally on the `integration/ui-api-bridge` branch pending team coordination and actual backend integration.
## Phase 7N.5E - Profile and Activity Integration

**Date:** December 14, 2026

**Status:** Implemented and mock-tested

### Implementation

- Added API-backed profile retrieval on profile page entry.
- Added profile refresh error handling and retry controls.
- Improved username and bio validation.
- Prevented overlapping profile form submissions.
- Added profile photo request invalidation and storage verification.
- Preserved account-specific browser-local profile customization.
- Corrected establishment-specific profile overview messages.
- Preserved existing review and Saved Places activity integration.

### Verification

- Production build passed in 21.3 seconds.
- Git diff whitespace check passed.
- All 10 grouped manual regression tests were reported passed.
- Profile editing, photo persistence, account isolation,
  activity counters, role restrictions, and API recovery were tested.

### Limitations

- Username, bio, and profile photos remain browser-local.
- Username uniqueness is not enforced.
- Username and bio storage remains best-effort.
- Controlled concurrent photo uploads and storage quota failures
  were not independently verified.
- Mock authentication is not production-grade authorization.
- Actual backend integration remains subject to team alignment.
