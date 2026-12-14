# BAKLAY-Butuan
The name Baklay Butuan gives the brand a distinctly Bisaya identity. We can build around the idea of setting out, going places, and experiencing the city, rather than making the app feel like an international booking platform.

Baklay Butuan is a tourism discovery web app for Butuan City, built from the Figma prototype using Nuxt, Vue 3, TypeScript and Pinia. The integrated client-rendered frontend uses JSON Server for mock API persistence.

## Features

- Client-only registration, login, logout and role-aware profile/navigation.
- Destination directory, featured places, search, category filters and detail galleries.
- Client Saved Places, reviews and community feed.
- General booking requests and establishment status management.
- Structured inquiries and establishment responses.
- Private destination-based messaging with manual refresh.
- Responsive layouts, dark mode, loading, empty, error and retry states.

## Local development

Use Node.js 24.24.0 and npm 11.21.3 (verified environment). The package declares Node >=20, but native TypeScript utility tests require a newer Node runtime; use the verified version for the complete workflow.

```powershell
npm.cmd ci
# Optional: copy the example only if .env does not already exist
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run mock
```

In a second terminal at the repository root:

```powershell
npm.cmd run dev
```

Frontend: http://localhost:3000; mock API: http://localhost:3001. On shells without the Windows PowerShell execution-policy issue, use `npm` instead of `npm.cmd`.

`NUXT_PUBLIC_API_BASE=http://localhost:3001` overrides the public runtime API base; the same local URL is the fallback. Do not put secrets in public runtime config. Restart JSON Server after intentional seed-file edits. Use only synthetic accounts from the local seed; never use real passwords.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

The tests cover booking, inquiry and messaging utilities. Keep the mock API running for browser/preview workflows. Build success does not establish full TypeScript correctness or production readiness.

## Navigation and architecture

Sign in first. Clients can access Saved Places and submit eligible reviews; establishments manage assigned booking requests and inquiries. Open Messages → Structured inquiries for the inquiry page. Use separate browser profiles for simultaneous role demonstrations; tabs in one browser share cookies.

```text
app/
  assets/css/   global and responsive styles
  components/   reusable UI
  composables/  UI adapters and shared state
  layouts/      page shells
  middleware/   global sign-in guard
  pages/        routes
  plugins/      session, theme and motion helpers
  services/     HTTP API access
  stores/       Pinia state and workflow guards
  types/        TypeScript contracts
  utils/        validation and adapters
public/images/  photos and logos
mock/db.json    synthetic JSON Server data
tests/          booking, inquiry and messaging utility tests
docs/           requirements, integration and verification
```

Core records persist through the mock API; session uses a client-readable cookie, while theme and profile customization remain browser-local. JSON Server exposes synthetic user credentials and collections; it is not a secure backend.

## Deployment status

Production deployment is not verified. A Nuxt build can be hosted using a compatible Nuxt preset, but a deployed frontend cannot rely on the developer's localhost API. Configure a reachable API base and confirm backend authentication, authorization, CORS, validation and persistence before production use. Do not publicly deploy the mock database as a real service.

## Documentation

- [Requirements and backend coordination](docs/EXPANDED_REQUIREMENTS.md)
- [Frontend integration guide](docs/FRONTEND_INTEGRATION_GUIDE.md)
- [Testing and verification](docs/TESTING_AND_VERIFICATION.md)
