# BAKLAY-Butuan
The name Baklay Butuan gives the brand a distinctly Bisaya identity. We can build around the idea of setting out, going places, and experiencing the city, rather than making the app feel like an international booking platform.

## Frontend

The frontend is built with [Nuxt](https://nuxt.com) (Vue 3) from the Baklay Butuan Figma prototype.

### Features

- Two account roles, chosen at sign-up: **client** and **establishment** (manages one place).
- **Bookings**: clients request a visit or stay; the establishment confirms or declines it.
- **Inquiries**: a question to a place on a chosen topic, marked Open or Answered.
- **Chat**: direct messages between a client and an establishment.

This is a prototype without a server: accounts, bookings and messages stay in one browser. To try
both roles, sign in as a client, then open a second tab, log out there and sign in as an establishment.

### Requirements

- Node.js 20 or newer
- npm

### Run locally

```bash
npm install
npm run dev
```

The app runs at http://localhost:3000.

### Test

```bash
npm test   # Node.js 22.18 or newer
```

### Build

```bash
npm run build
npm run preview
```

### Deploy to Vercel

1. Import this repository in Vercel.
2. Keep the detected **Nuxt.js** framework preset (build command `nuxt build`).
3. Deploy. No environment variables are needed.

### Project structure

```
app/
  assets/css/   global styles (reset, design tokens and motion)
  components/   reusable UI components
  composables/  shared state (session, theme, favorites, reviews, bookings, messages)
  data/         sample destinations and reviews
  layouts/      page shells
  middleware/   route guards (sign-in gate)
  pages/        routes
  plugins/      start-up helpers (saved theme, motion, sync between tabs)
  types/        TypeScript types
  utils/        helpers
public/images/  photos and logos
tests/          booking rules
```
