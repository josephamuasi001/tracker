# Choply Team Hub

The shared progress board for DCIT323 Group G27 (Anthropic Vibes), who are building Choply, a food delivery app for students around Legon. It shows each member's full-stack feature, checklist, study videos and Git record, the roadmap and milestones, the course requirements and the planned page designs. It also has **notifications for upcoming events** and a **built-in video meeting room**. Everyone in the group sees the same progress, saved in MongoDB.

**Live:** https://choply-team-hub.onrender.com (the free server sleeps when idle, so the first visit can take up to a minute)

## For teammates: how to register

Open the hub link and click **Log in** at the top right, then **Create an account**. Enter your name, an email and a password of at least 8 characters, and pick your own name from the "Which member are you?" list (each member can register only once, so pick carefully). You're logged in straight away, and from then on you can tick checklist items and requirements, move study videos from Not started to Watching to Watched, set the course week on the Roadmap, and update the + / − counters on **your own** Git record. Anyone with the link can view the hub without an account; the controls stay locked with a "Log in to update" note until you log in. Use **Log out** in the top bar on shared computers.

## Meetings and notifications

- **Meetings page** (`/meetings`): join the team meeting room, see who is in it right now, see upcoming events, add an event, and turn on browser reminders.
- **Notifications:** the 🔔 in the top bar lists events in the next 7 days. A banner shows the next event within 24 hours with a live countdown. With reminders turned on, the browser pops up a notice 15 minutes before an event and when it starts. **Add to calendar** downloads an `.ics` file with a 15-minute alarm for Google Calendar, Outlook or a phone.
- **Meeting room** (`/meet/team`, members only): camera and mic with mute and unmute, screen sharing (shown large for everyone), gallery view, raised hands, emoji reactions, chat, a participants list, and recording. When someone records, everyone sees a red notice, and the video downloads to the recorder's computer. Shortcuts: Alt+A mute, Alt+V video, Alt+Y hand, Alt+H chat. It's built for small team calls (up to 12 people) and works best in Chrome or Edge.

## Guides, announcements and chat

- **Steps:** every checklist task has a **Steps** button with numbered instructions, a “Done when” check and tips. Every milestone has a guide for how the team reaches it (on the Roadmap and on each member page).
- **Chat page** (`/chat`): any logged-in member can post an **announcement** (shown at the top of the Team page, in the 🔔 and as a browser notification) or talk in the **team chat** (members only; the Chat link shows an unread count).
- In meetings, the person sharing sees a preview of exactly what everyone else sees.

## Stack

- **client/**: React, Vite, TypeScript and React Router. The styles are the reference hub's stylesheet, copied as is.
- **server/**: Node, Express, TypeScript and Mongoose (MongoDB Atlas), with JWT auth (passwords hashed with bcrypt), plus Socket.IO to connect people in the meeting room. The calls themselves go browser to browser over WebRTC.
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
| `npm run seed` | Reloads members, tasks (with their step-by-step guides), videos, requirements and settings from `server/src/seed/data.ts` and `guides.ts`. **Everyone's progress is kept** (ticks, video status, Git counters, current week), and so are accounts, announcements, chat and events. To start progress from zero: `npm run seed -- -- --reset-progress`; to also delete all accounts: `npm run seed -- -- --reset-users`. |

### Environment variables (`server/.env`, never committed)

| Name | Purpose |
|---|---|
| `MONGODB_URI` | Atlas connection string, including the database name (`/choply-hub`) |
| `JWT_SECRET` | A long random string used to sign login tokens |
| `PORT` | Port for Express (defaults to 4000; Render sets it) |
| `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Optional. A TURN server for meetings on strict networks (see API.md) |

## API

See [API.md](API.md) for every route, with its body, response and whether it needs a login.

## Data

All members, tasks, videos, milestones, requirements, the models table and the Git targets come from `server/src/seed/data.ts`, copied directly from the original hub (`choply-hub-reference.html`).
