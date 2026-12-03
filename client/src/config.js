// Base URL of the backend.
//
// Empty string = "same origin as the page". In development Vite proxies /api and
// /socket.io to the Express server (see vite.config.js), so the browser only ever
// talks to ONE host/port. That is what makes a single public tunnel (or any
// deployment that serves client + API from one domain) work for remote players.
//
// Only set VITE_SERVER_URL if the API really lives on a different domain,
// e.g. VITE_SERVER_URL=https://uno-api.onrender.com
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';
