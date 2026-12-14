# Frontend Integration Guide

This guide describes the currently implemented frontend integration on
`feature/frontend-integration` at HEAD `72e684e`. It is the contract for UI
development; it does not describe a production authentication backend.

## 1. Setup and environment

Use Node.js 22.21+, 24.11+, or 26+. The current build also emits an
unsupported-version warning on Node 25.7.0 but completes.

```bash
npm ci
cp .env.example .env
npm run mock
```

Run the app in a second terminal:

```bash
npm run dev
```

The environment file should contain:

```env
NUXT_PUBLIC_API_BASE=http://localhost:3001
```

`nuxt.config.ts` also supplies the same URL as the runtime-config fallback.
All services read `useRuntimeConfig().public.apiBase`; do not hardcode API URLs
in components.

Useful commands:

```bash
npm run build
npm run generate
npm run preview
```

JSON Server runs from `mock/db.json` on port 3001. Restart it after editing
the mock file or if stale in-memory records remain.

## 2. Store imports and state

Import stores from the `app/stores` aliases:

```ts
import { useAuthStore } from '~/stores/auth'
import { useDestinationStore } from '~/stores/destination'
import { useReviewStore } from '~/stores/review'
import { useSavedPlaceStore } from '~/stores/saved-place'
```

Pinia setup-store refs are unwrapped on the store instance. In components,
use `store.destinations`, `store.loading`, and `store.error` directly.

### Authentication and profile

```ts
const auth = useAuthStore()
```

State:

- `currentUser: AuthUser | null`
- `isAuthenticated: boolean`
- `loading: boolean`
- `error: string | null`

`AuthUser` fields are `id`, `name`, `email`, and `createdAt`.

Actions:

```ts
await auth.login({
  email: 'sample@example.com',
  password: 'password123'
}) // Promise<AuthUser | null>

await auth.register({
  name: 'New User',
  email: 'new@example.com',
  password: 'password123'
}) // Promise<AuthUser | null>

await auth.fetchProfile() // Promise<AuthUser | null>

await auth.updateProfile({
  name: 'Updated Name',
  email: 'updated@example.com'
}) // Promise<AuthUser | null>

auth.logout() // void
```

The auth store uses the `auth-user` cookie with a seven-day maximum age,
`path=/`, and `sameSite=lax`. Invalid cookie values are cleared. Login,
registration, profile retrieval, and profile update are guarded by
`loading`; stale requests cannot overwrite newer auth actions.

### Destinations

```ts
const destinations = useDestinationStore()
```

State:

- `destinations: Destination[]`
- `featuredDestinations: Destination[]`
- `selectedDestination: Destination | null`
- `loading: boolean`
- `error: string | null`

Actions:

```ts
await destinations.fetchDestinations() // Promise<void>
await destinations.fetchFeaturedDestinations() // Promise<void>
await destinations.fetchDestinationById('1') // Promise<void>
```

The collection and selected-record targets are independent. Failed all
retrieval clears `destinations`; failed featured retrieval clears
`featuredDestinations`; selected-record failure leaves
`selectedDestination` null.

### Reviews

```ts
const reviews = useReviewStore()
```

State:

- `reviews: Review[]`
- `selectedReview: Review | null`
- `loading: boolean`
- `error: string | null`

Actions:

```ts
await reviews.fetchReviews() // Promise<void>
await reviews.fetchReviewById('1') // Promise<void>
await reviews.fetchReviewsByDestinationId('1') // Promise<void>

await reviews.createReview({
  destinationId: '1',
  rating: 5,
  comment: 'A useful review'
}) // Promise<Review | null>
```

`createReview()` derives `userId` and `userName` from the authenticated
store. The caller supplies only `destinationId`, `rating`, and `comment`.
The action validates authentication, destination ID, rating 1-5, and a
non-empty comment. It validates the destination with GET
`/destinations/:id` before POST `/reviews`.

The store blocks retrieval during submission and blocks submission or
duplicate submission during loading. Logout, account switch, and name
change invalidate an active submission.

### Saved Places

```ts
const savedPlaces = useSavedPlaceStore()
```

State:

- `savedPlaces: SavedPlace[]`
- `loading: boolean`
- `error: string | null`

Actions:

```ts
await savedPlaces.fetchSavedPlaces() // Promise<void>
await savedPlaces.fetchSavedPlacesByUserId('1') // Promise<void>
await savedPlaces.fetchCurrentUserSavedPlaces() // Promise<void>

savedPlaces.isSaved('1') // boolean

await savedPlaces.savePlace('1') // Promise<SavedPlace | null>
await savedPlaces.unsavePlace('1') // Promise<boolean>
```

`fetchSavedPlacesByUserId()` rejects cross-account access. `savePlace()`
returns an existing record if already saved. `unsavePlace()` returns
`false` if no matching saved place exists.

## 3. Practical component usage

Authentication:

```vue
<script setup lang="ts">
const auth = useAuthStore()

async function submitLogin(email: string, password: string) {
  const user = await auth.login({ email, password })
  if (user) {
    await navigateTo('/')
  }
}
</script>

<template>
  <p v-if="auth.loading">Signing in...</p>
  <p v-if="auth.error">{{ auth.error }}</p>
</template>
```

Destination collection:

```vue
<script setup lang="ts">
const store = useDestinationStore()

onMounted(async () => {
  await store.fetchDestinations()
})
</script>

<template>
  <p v-if="store.loading">Loading destinations...</p>
  <p v-else-if="store.error">{{ store.error }}</p>
  <p v-else-if="!store.destinations.length">No destinations found.</p>
  <DestinationCard
    v-for="destination in store.destinations"
    :key="destination.id"
    :destination="destination"
  />
</template>
```

Review submission:

```vue
<script setup lang="ts">
const auth = useAuthStore()
const reviewStore = useReviewStore()

async function submit(destinationId: string, comment: string) {
  if (!auth.isAuthenticated) return

  await reviewStore.createReview({
    destinationId,
    rating: 5,
    comment
  })
}
</script>
```

Saved Places:

```vue
<script setup lang="ts">
const auth = useAuthStore()
const saved = useSavedPlaceStore()

onMounted(async () => {
  if (auth.isAuthenticated) {
    await saved.fetchSavedPlaces()
  }
})
</script>
```

## 4. Middleware

Protected pages:

```ts
definePageMeta({
  middleware: 'auth'
})
```

Guest-only pages:

```ts
definePageMeta({
  middleware: 'guest'
})
```

`auth` redirects unauthenticated users to `/login`. `guest` redirects
authenticated users to `/`. Both read `authStore.isAuthenticated`, which
requires a valid `AuthUser` cookie shape.

## 5. Loading, errors, empty states, and auth

- Clear `error` is set on each new action.
- Check `loading` before rendering data.
- Check `error` after loading finishes.
- Check collection length for an empty state.
- Do not assume `null` return values are success; inspect `error` and state.
- Never display passwords or raw transport errors.
- Use `isAuthenticated` before protected UI actions.
- For mutations, disable buttons while `loading`.
- After `createReview()` or `savePlace()`, inspect the returned value and the
  relevant store collection.

Current friendly errors include:

- Auth: `Invalid email or password.`, `Failed to log in.`,
  `Failed to register.`, `Failed to retrieve profile.`,
  `Failed to update profile.`
- Destination: `Failed to load destinations.`,
  `Failed to load featured destinations.`,
  `Failed to load destination details.`
- Review: `Failed to load reviews.`,
  `Failed to load destination reviews.`,
  `Failed to load review details.`,
  `Destination not found.`,
  `Failed to submit review.`,
  `Please log in to submit a review.`
- Saved Places: `Please log in to view saved places.`,
  `You can only access your own saved places.`,
  `Failed to load saved places.`,
  `Failed to save place.`,
  `Failed to remove saved place.`

## 6. UI-to-store mapping

| Feature | Store/action |
|---|---|
| Login/register | `auth.login()`, `auth.register()` |
| Profile view/edit | `auth.fetchProfile()`, `auth.updateProfile()` |
| Logout/header account state | `auth.logout()`, `auth.isAuthenticated`, `auth.currentUser` |
| Home featured destinations | `destination.fetchFeaturedDestinations()` |
| Explore/all destinations | `destination.fetchDestinations()` |
| Destination details | `destination.fetchDestinationById(id)` |
| Review list/details | `review.fetchReviews()`, `review.fetchReviewsByDestinationId(id)`, `review.fetchReviewById(id)` |
| Review submit | `review.createReview(payload)` |
| Saved Places list | `savedPlaces.fetchSavedPlaces()` |
| Save/unsave | `savedPlaces.savePlace(id)`, `savedPlaces.unsavePlace(id)` |
| Saved indicator | `savedPlaces.isSaved(id)` |

The current UI branch uses `useDestinationStore` on Explore and direct
`useDestinationService` on the home page. UI developers may migrate home
featured rendering to `fetchFeaturedDestinations()` when the page is
integrated.

## 7. UI developer versus integration developer

UI developer responsibilities:

- Create pages/components and markup.
- Bind store state and actions to forms/buttons.
- Render loading, error, empty, authenticated, and unauthenticated states.
- Use route middleware on protected/guest pages.
- Keep search/category filtering UI-only until a store contract is added.

Integration developer responsibilities:

- Preserve store/service public contracts.
- Maintain runtime API configuration and cross-store dependencies.
- Maintain request sequencing, auth guards, cookie validation, and error
  normalization.
- Add/adjust service contracts only through an explicit integration phase.
- Verify actual backend response shapes and status codes.

## 8. Mock API and actual backend requirements

Current mock endpoints:

- `GET /users`, `GET /users/:id`, `POST /users`, `PATCH /users/:id`
- `GET /destinations`, `GET /destinations/:id`
- `GET /reviews`, `GET /reviews/:id`, `POST /reviews`
- `GET /savedPlaces`, `POST /savedPlaces`, `DELETE /savedPlaces/:id`

The mock database baseline is:

- 3 destinations
- 2 users
- 3 reviews
- 2 Saved Places

JSON Server `1.0.0-beta.15` coerces numeric-looking query values to numbers.
The review and Saved Places services therefore fetch collections and filter
locally by string IDs. Do not change seed ID field types.

The current auth service performs login/register by reading `/users` on the
client. This is mock-only and is not a production authentication design.
Actual backend integration requires secure server-side authentication,
session/token handling, authorization, and backend validation; that redesign
is outside this guide.

For actual backend integration, preserve the public store interfaces and
provide:

- stable JSON response shapes matching the TypeScript interfaces;
- string IDs;
- `GET /destinations?featured=true`;
- 404 for nonexistent destination validation;
- authenticated review ownership data;
- account-scoped Saved Places authorization;
- stable error/status behavior.

## 9. Testing status and deferred verification

Phase 7D browser verification recorded 43/45 passed:

- 42 automated tests passed.
- Manual cookie persistence passed.
- All 12 live mock API tests passed.
- Valid session persistence, logout clearing, and malformed-cookie rejection
  passed.

The following two controlled review submission scenarios remain explicitly
deferred and must not be reported as passed:

1. Retrieval and duplicate submission blocked during submission.
2. General submission failure uses safe fallback.

They require actual backend integration verification because controlled
authentication/cookie synchronization was unresolved in the temporary
harness. No temporary test harness remains in the current branch.

## 10. Remote frontend-ui branch handoff

Read-only remote branch: `origin/feature/frontend-ui`
(`73bd98e4678bd57921e3c322d381129d7897971c`).

Available UI:

- `app/pages/index.vue`: home page; uses `useDestinationService()` and
  `useAsyncData`, then slices the first three records as featured.
- `app/pages/explore.vue`: uses `useDestinationStore`; loads all destinations
  and performs client-side search/category filtering.
- `app/pages/login.vue`: placeholder.
- `app/pages/register.vue`: placeholder.
- `app/pages/community.vue`: placeholder.
- `app/components/AppHeader.vue`: static login/register links.
- `app/components/AppFooter.vue`: static navigation.
- `app/components/DestinationCard.vue`: links to
  `/destinations/:id`.
- `app/layouts/default.vue`: header, slot, footer.
- `app/components/SectionHeading.vue`: reusable heading/link.

Unavailable integration dependencies:

- No destination detail page exists for `DestinationCard` links.
- No profile page exists.
- No review page/component or review submission UI exists.
- No Saved Places page/component exists.
- Login/register pages are placeholders.
- Community page is a placeholder.
- Header does not use auth state or logout.
- No page currently uses `auth` or `guest` middleware.
- No UI is present for profile update or authentication cookie state.

The UI developer can immediately integrate destination collection/Explore,
home featured rendering, and auth form pages. Destination details, profile,
reviews, Saved Places, community, and reactive header account state require
new UI pages/components or explicit UI-branch work.

## Phase 7N.5A — Authentication and Session UI Integration

**Date:** December 14, 2026  
**Status:** Completed — mock API integration  
**Branch:** `integration/ui-api-bridge`

### Implementation Summary

- Connected the existing login and registration forms to the Pinia authentication store and mock API.
- Replaced prototype LocalStorage authentication with cookie-backed Pinia session state.
- Integrated authentication-aware global route middleware while preserving the existing sign-in-first browsing policy.
- Implemented asynchronous form submission, input validation, loading guards, and error handling.
- Synchronized authenticated account information across the navbar and profile pages.
- Connected profile name updates to the mock API.
- Implemented account-specific synchronization of browser-local profile information and profile photos.
- Preserved the existing UI design and component structure.

### Modified Files

- `app/components/AuthForm.vue`
- `app/components/profile/EditProfileModal.vue`
- `app/composables/state.ts`
- `app/composables/useSession.ts`
- `app/middleware/auth.global.ts`
- `app/pages/profile.vue`
- `app/plugins/session-sync.client.ts` — newly created

### Testing Results

| Test Group | Passed | Total |
|---|---:|---:|
| A — Route protection | 3 | 3 |
| B — Login and session persistence | 8 | 8 |
| C — Registration and validation | 8 | 8 |
| D — Profile and account isolation | 10 | 10 |
| E — API failure and recovery | 5 | 5 |
| F — Final UI regression | 5 | 5 |
| **Total** | **39** | **39** |

Results are based on manual browser testing, developer confirmation, screenshots, and selected mock API record verification.

### Final Verification

- Implementation diff reviewed.
- Git whitespace validation passed.
- Production build completed successfully in 19.7 seconds.
- Temporary test accounts removed.
- Original mock database restored.
- No temporary test pages introduced.

### Known Limitations

- Authentication remains mock-based and is not production-secure.
- Username, biography, and profile photos remain browser-local.
- Password recovery is unavailable in the mock API.
- Public registration creates client accounts only.
- Establishment-specific UI workflows remain pending.
- Destination, review, and Saved Places UI data integration remains pending.
- Controlled asynchronous race conditions and malformed-cookie scenarios were not independently repeated during this integration phase.
- Production authentication, authorization, password hashing, and session security require backend implementation.

### Next Phase

Phase 7N.5B — Destination UI Integration.

## Phase 7N.5B — Destination UI Integration

**Status:** Completed — Mock API integration and responsive testing.

### Implementation Summary

- Reconciled the original mock destination dataset with the existing UI dataset, resulting in nine unique destinations and six featured destinations.
- Preserved existing destination IDs, ownership assignments, booking eligibility, and review and saved-place references.
- Standardized destination categories to match the existing UI filters.
- Extended the Destination type with optional photo gallery and placeholder properties.
- Introduced a DestinationViewModel and presentation adapter to maintain compatibility between API records and existing UI components.
- Connected Featured Places and the Explore directory to the destination Pinia store.
- Implemented client-side keyword search, category filtering, and minimum-rating filtering.
- Connected destination detail pages to the destination service using page-local request state and stale-response protection.
- Supported stable ID-based URLs and temporary backward compatibility with legacy slug-based URLs.
- Preserved existing gallery variants, image placeholders, and related destination cards.
- Implemented loading, error, empty, retry, and destination-not-found states.

### Responsive UI Improvements

- Enabled horizontal scrolling and navigation controls for the Featured Places carousel.
- Implemented responsive carousel card widths across desktop, tablet, and mobile screens.
- Corrected mobile hero composition, search input sizing, and category grid spacing.
- Implemented responsive three-column, two-column, and single-column directory layouts.
- Corrected destination detail heading, rating, favorite button, gallery, thumbnail, and sidebar overflow.
- Preserved the existing visual identity, typography, imagery, and light/dark themes.

### Testing Results

| Test Group | Final Result |
|---|---|
| Homepage | 5/5 |
| Directory and filters | 7/7 |
| Destination details | 8/8 |
| API failure and recovery | 5/5 |
| Regression and visual checks | 5/5 |
| Overall functional checkpoints | 30/30 |
| Additional responsive retests | 12/12 |

Initial browser testing passed 28 of 30 checkpoints. Two homepage presentation failures were addressed through responsive CSS corrections, followed by targeted visual regression testing.

Automated browser measurements were reported at viewport widths of 418px, 540px, 768px, 1024px, and 1440px. Additional manual responsive checks at 320px, 375px, and 390px were reported as passed.

The responsive retests overlap with existing functional checkpoints and should not be counted as entirely independent workflows.

### Mock Data Baseline

| Collection | Record Count |
|---|---:|
| Destinations | 9 |
| Users | 3 |
| Reviews | 3 |
| Saved Places | 2 |
| Bookings | 0 |
| Inquiries | 0 |
| Conversations | 0 |
| Messages | 0 |

Dataset reconciliation checks confirmed no duplicate destination IDs, broken review or saved-place destination references, or missing referenced local image files.

### Known Limitations and Deferred Work

- Destination ratings and descriptions remain sample mock data.
- Actual review counts and review-derived ratings are pending review UI integration.
- Saved Places and review interactions continue to use temporary prototype behavior until their respective integration phases.
- Newly added destinations remain unowned and non-bookable until establishment assignments are confirmed.
- Museum records without assigned photographs intentionally display placeholders.
- External photographs depend on network availability.
- Search and filtering are performed client-side. Server-side search and pagination remain deferred.
- Destination detail retrieval currently uses collection retrieval followed by individual destination retrieval to support legacy URL resolution and related destinations.
- Shared responsive CSS selectors require continued cross-module regression testing.
- Actual backend contracts, production authorization, and establishment ownership assignments remain subject to team confirmation.

### Next Phase

Phase 7N.5C — Saved Places UI Integration.

## Phase 7N.5C — Saved Places UI Integration

### Implementation

- Replaced localStorage-based favorites with API-backed Pinia state.
- Integrated destination ID-based bookmark buttons across the homepage, Explore page, and destination details.
- Added automatic retrieval of saved places during authenticated client sessions.
- Integrated the profile bookmark counter, recent bookmarks, and Saved Places page.
- Restricted bookmark mutations to client accounts.
- Added loading, error, retry, empty, and unavailable destination states.
- Preserved the existing frontend design and profile functionality.

### Mock Testing Results

| Test Group | Result |
|---|---|
| Initial retrieval | 4/4 |
| Save, unsave, and persistence | 6/6 |
| Account isolation | 4/4 |
| Reliability and regression | 5/5 |
| Total | 19/19 |

All planned functional checkpoints were reported as passed during manual browser testing. Production build compilation was successful.

### Limitations

- Authorization is currently enforced through frontend logic and mock services, not a production backend.
- Existing prototype localStorage bookmarks are not automatically migrated.
- Booking, inquiry, and messaging interfaces remain pending.
- The existing Saved Places action-availability helper is retained for subsequent integration.
- Controlled asynchronous race conditions and production-level security were not independently verified.