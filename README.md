# Choply Team Hub

The shared progress board for DCIT323 Group G27 (Anthropic Vibes). It shows each member's feature, checklist, study videos and Git record, the roadmap and milestones, the course requirements, and the planned page designs for Choply. Everyone in the group sees the same progress, saved in MongoDB.

**Live:** https://choply-team-hub.onrender.com (the free server sleeps when idle, so the first visit can take up to a minute)

## For teammates: how to register

Open the hub link and click **Log in** at the top right, then **Create an account**. Enter your name, an email and a password of at least 8 characters, and pick your own name from the "Which member are you?" list (each member can register only once, so pick carefully). You're logged in straight away, and from then on you can tick checklist items and requirements, move study videos from Not started to Watching to Watched, set the course week on the Roadmap, and update the + / − counters on **your own** Git record. Anyone with the link can view the hub without an account; the controls stay locked with a "Log in to update" note until you log in. Use **Log out** in the top bar on shared computers.

## Stack

- **client/**: React, Vite, TypeScript and React Router. The styles are the reference hub's stylesheet, copied as is.
- **server/**: Node, Express, TypeScript and Mongoose (MongoDB Atlas), with JWT auth (passwords hashed with bcrypt).
- In production, Express serves `client/dist` and returns `index.html` for every route outside `/api`. It deploys to Render as one web service (`render.yaml`).

Progress updates on screen as soon as you click, and the page fetches fresh data from the API every 10 seconds.

## Run it locally

```bash
cp server/.env.example server/.env   # then fill in MONGODB_URI and JWT_SECRET
npm run build                        # installs and builds client and server
npm run seed                         # loads the team data (safe to rerun)
npm run dev                          # API on :4000, React on http://localhost:5173 (proxies /api)
```

| Script | What it does |
|---|---|
| `npm run build` | Installs and builds the client, then compiles the server |
| `npm start` | Runs `server/dist/index.js` (serves the API and the built client) |
| `npm run dev` | Runs the server and Vite together with `concurrently` |
| `npm run seed` | Clears the hub's collections and reloads the reference data with current week = 6. User accounts are kept; to clear them too, run `npm run seed -- -- --reset-users`. |

### Environment variables (`server/.env`, never committed)

| Name | Purpose |
|---|---|
| `MONGODB_URI` | Atlas connection string, including the database name (`/choply-hub`) |
| `JWT_SECRET` | A long random string used to sign login tokens |
| `PORT` | Port for Express (defaults to 4000; Render sets it) |

## API

See [API.md](API.md) for every route, with its body, response and whether it needs a login.

## Data

All members, tasks, videos, milestones, requirements, the models table and the Git targets come from `server/src/seed/data.ts`, copied directly from the original hub (`choply-hub-reference.html`).
