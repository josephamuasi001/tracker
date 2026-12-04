# Choply Team Hub

The shared progress board for DCIT323 Group G27 (Anthropic Vibes), who are building Choply, a food delivery app for students around Legon. It shows each member's full-stack feature, checklist, study videos and Git record, the roadmap and milestones, the course requirements and the planned page designs. It also has **notifications for upcoming events** and a **built-in video meeting room**. Everyone in the group sees the same progress, saved in MongoDB.

**Live:** https://choply-team-hub.onrender.com (the free server sleeps when idle, so the first visit can take up to a minute)

## For teammates: how to register

Open the hub link and click **Log in** at the top right, then **Create an account**. Enter your name, an email, a password of at least 8 characters and **your student ID**, and pick your own name from the "Which member are you?" list. The student ID must match the name you pick, so nobody can take someone else's dashboard by mistake, and you can later log in with your email or your student ID. You're logged in straight away, and from then on you can tick checklist items and requirements, watch your study videos inside the hub, set the course week on the Roadmap, and update the + / − counters on **your own** Git record. Anyone with the link can view the hub without an account; the controls stay locked with a "Log in to update" note until you log in. Use **Log out** in the top bar on shared computers.

## Meetings and notifications

- **Meetings page** (`/meetings`): join the team meeting room, see who is in it right now, see upcoming events, add an event, and turn on browser reminders.
- **Notifications:** the 🔔 in the top bar lists events in the next 7 days. A banner shows the next event within 24 hours with a live countdown. With reminders turned on, the browser pops up a notice 15 minutes before an event and when it starts. **Add to calendar** downloads an `.ics` file with a 15-minute alarm for Google Calendar, Outlook or a phone.
- **Meeting room** (`/meet/team`, members only): camera and mic with mute and unmute, screen sharing (shown large for everyone), gallery view, raised hands, emoji reactions, chat, a participants list, and recording. When someone records, everyone sees a red notice, and the video downloads to the recorder's computer. Shortcuts: Alt+A mute, Alt+V video, Alt+Y hand, Alt+H chat. It's built for small team calls (up to 12 people) and works best in Chrome or Edge.

## Your own dashboard

Everyone can **see** every member's dashboard (tasks, videos, hours watched, Git record), but **only the owner can change it**: ticks, video progress and Git counters are locked on other people's pages, and the server refuses those changes too. Course requirements and the current week stay shared by the whole group.

## Everyone works full stack

Every member builds their feature in **both** repos: its models and endpoints in the backend, and its pages in the frontend. Each task is labelled **Backend**, **Frontend** or **Both repos**, and every Team card and member page shows the member's backend and frontend progress side by side. The labels come from `server/src/seed/sides.ts`, and `npm run seed` refuses a checklist that has no backend or no frontend tasks.

## Tasks ticked from GitHub

The hub reads the two Choply repos (`dcit323-project-g27-backend` and `-frontend`) every 5 minutes, and straight away when someone opens it after a quiet spell. Anyone logged in can also press **Check now**.

- **Task codes.** Every task shows a short code such as `JA-7KQ` (click it to copy). Put `Done: JA-7KQ` in the description of the PR that finishes the task. When the PR is **merged**, the task ticks itself and links to the PR. Only the PR's author can tick their own tasks this way.
- **Automatic tasks** (marked *auto*): “Open PR #1 / #2”, “Review and merge a teammate's PR (1 of 2 / 2 of 2)” and “Link your Git email” tick themselves from GitHub.
- **Git record.** Commits on main (merge commits don't count), PRs opened and teammates' PRs merged are counted from GitHub, and can't be changed by hand any more.
- **By hand.** Tasks with no trace in the code (meetings, agreements, Figma, testing, deploying, the reflection, presenting) are still ticked by hand. A code task ticked by hand shows *self-reported* until a merged PR confirms it. GitHub ticks each task only once, so you can still untick it.
- GitHub usernames are in `server/src/seed/data.ts`: Afi-1 (Wendy), josephamuasi001 (Joseph), Rolie-CODE (Roland), anobea (Gladys), MCSalifu (Marcia).
- **Set-up:** add `GITHUB_TOKEN` on Render (Environment): a classic GitHub token with the `repo` scope from an account that can read both repos. Then run `npm run seed` once so every task gets its code. To see what a check would do without changing anything: `GITHUB_TOKEN=... npm run github:check --prefix server`.

## Studying inside the hub

Each study video plays in the hub. While it plays in a visible tab, the time is recorded automatically and checked by the server: skipping ahead, speeds above 2× and background tabs don't count, and re-watching a part doesn't count twice. Each video shows **time watched** and **time left**, and becomes **Watched ✓** by itself once 90% has really been watched. For topic searches, the owner picks one YouTube video to follow (the hub checks with YouTube that it's real and playable).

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
| `GITHUB_TOKEN` | Read access to the private Choply repos, so merged PRs tick tasks and Git records count themselves. Without it everything stays manual |
| `PORT` | Port for Express (defaults to 4000; Render sets it) |
| `CLOUDFLARE_TURN_KEY_ID`, `CLOUDFLARE_TURN_API_TOKEN` | Meeting relay (TURN) so members on mobile data or strict Wi-Fi can connect. Alternatives: `METERED_TURN_APP` + `METERED_TURN_API_KEY`, or `TURN_URLS` + `TURN_USERNAME` + `TURN_CREDENTIAL` (see API.md) |

## API

See [API.md](API.md) for every route, with its body, response and whether it needs a login.

## Data

All members, tasks, videos, milestones, requirements, the models table and the Git targets come from `server/src/seed/data.ts`, copied directly from the original hub (`choply-hub-reference.html`).
