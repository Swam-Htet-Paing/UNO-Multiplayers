# SimplyUno

A real-time multiplayer Uno-style card game for the browser. Players can join with a guest name or optionally create an account, then create or join rooms, chat, customize their deck and avatar, and play live.

**Live:** https://simplyuno.me  |  **API:** https://api.simplyuno.me (`/healthz`)

## Features

- Guest play with a per-tab session that survives refresh and clears on Leave or tab close
- Optional account sign-up/login, username updates, and account deletion
- Lobby with room creation and joining
- Real-time gameplay and in-room chat over WebSockets
- Custom avatars and deck colors
- Game history and player stats; account deletion unlinks saved games without deleting match records

## Tech Stack

| Layer    | Tools                                  |
|----------|----------------------------------------|
| Client   | React, Vite                            |
| Server   | Node.js, Express, Socket.IO            |
| Database | PostgreSQL (hosted)                    |
| Storage  | Supabase (avatar uploads)              |
| Hosting  | Docker, Cloudflare proxy + custom domain |

## Project Structure

```
client/   React app (components, auth/socket context, API services)
server/   Express API, Socket.IO game engine and chat, models, routes
Dockerfile
```

## Getting Started

**Prerequisites:** Node.js 18+, a database, and a Supabase project.

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Configure environment (see below)

# 3. Run both in separate terminals
cd server && npm start
cd client && npm run dev
```

### Environment Variables

Create `server/.env` (never commit it):

```
PORT=
DATABASE_URL=
JWT_SECRET=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
CLIENT_ORIGIN=
```

`SUPABASE_KEY` is also accepted as a legacy alias. Keep the service-role key server-side only; never use it as a `VITE_` client variable.

The client reads the API URL from `client/src/config.js`.

Initialize the PostgreSQL tables once after configuring `server/.env`:

```bash
cd server && npm run db:migrate
```

The migration command reports the database and schema it targets. It creates any missing application tables and leaves existing rows intact.

## Deployment

The server ships as a Docker image (see `Dockerfile`) and sits behind Cloudflare. Health check: `GET /healthz` returns `{"status":"ok","database":"connected"}`.

## Security Notes

- Secrets live in environment variables only, never in the repo or git history.
- The origin server is proxied through Cloudflare.
