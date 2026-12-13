# BAKLAY-Butuan
The name Baklay Butuan gives the brand a distinctly Bisaya identity. We can build around the idea of setting out, going places, and experiencing the city, rather than making the app feel like an international booking platform.

## Frontend

The frontend is built with [Nuxt](https://nuxt.com) (Vue 3) from the Baklay Butuan Figma prototype.

### Requirements

- Node.js 20 or newer
- npm

### Run locally

```bash
npm install
npm run dev
```

The app runs at http://localhost:3000.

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
  composables/  shared state (session, theme, favorites, reviews)
  data/         sample destinations and reviews
  layouts/      page shells
  middleware/   route guards (sign-in gate)
  pages/        routes
  plugins/      start-up helpers (saved theme, motion)
  types/        TypeScript types
  utils/        helpers
public/images/  photos and logos
```
