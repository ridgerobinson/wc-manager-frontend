# WC Manager (frontend)

React app for managing West Chester matches, players and statistics. Built with [Vite](https://vite.dev).

## Scripts

- `npm start` – dev server on http://localhost:3000
- `npm run build` – production build into `build/`
- `npm run preview` – serve the production build locally
- `npm test` – run the unit tests (Vitest)

## Configuration

`REACT_APP_BASE_API` (in `.env` locally, or the host's environment settings) is the backend API URL, ending in `/api/`.
The `REACT_APP_` prefix is kept from the Create React App days so existing settings keep working; `VITE_` also works.

## Deploying (Render static site)

- Build command: `npm install && npm run build`
- Publish directory: `build`
- Add a rewrite rule `/*` → `/index.html` so links like `/recap/...` and `/players/12` load the app.
