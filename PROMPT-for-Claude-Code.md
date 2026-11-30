You are building and deploying "Choply Team Hub" for me from start to finish. I will not write or edit any code. Do every step yourself: create files, install packages, run commands, test, fix errors, commit, and deploy. Only stop to ask me when you need something only I can do (signing in to an account, or pasting a secret), and tell me exactly what to click or paste.

## The reference: copy it exactly
The file `choply-hub-reference.html` in this folder is the finished hub as it works today. Open it and read all of it before you start. The new app must look and behave the same: same pages, layout, colours, fonts, wording, phone mock-ups, progress bars, buttons, counters and milestone logic. The only differences:
- it runs on the MERN stack with TypeScript, and
- progress is saved in MongoDB through an Express API, so the whole group shares it.

Take ALL the data (members, tasks per phase, videos and links, milestones, requirements, models table, Git targets) from the arrays in the reference file's `<script>` (`V`, `M`, `PH`, `MILES`, `REQS`, `MODELS`, `GT`, `END`). Don't retype or invent any of it; copy it into a seed file. Copy the CSS (colours, spacing, the phone mock-up styles) into the React app, either as one global stylesheet or translated faithfully to Tailwind. Matching the reference visually matters more than using Tailwind everywhere.

## Stack
- One repo with `/client` and `/server`, deployed to Render as ONE web service.
- client: React + Vite + TypeScript + React Router (Tailwind is fine for new bits).
- server: Node + Express + TypeScript + Mongoose (MongoDB Atlas), with JWT auth (bcrypt).
- In production, Express serves `client/dist` and sends index.html for every non-`/api` route.
- Root package.json scripts:
  - `build`: install and build the client, then compile the server
  - `start`: `node server/dist/index.js`
  - `dev`: run both with concurrently; Vite proxies `/api`
  - `seed`: load the data
- Env vars: MONGODB_URI, JWT_SECRET, PORT. Keep them in `server/.env`, gitignored, and add a `.env.example`.

## Behaviour to reproduce (all shared through the API)
- Checklist ticks: every member task and the 12 requirements.
- Video status for each study video (0 = not started, 1 = watching, 2 = watched), cycled by the same button.
- Git record per member: frontend commits, backend commits, PRs opened, PRs reviewed & merged. Use the same +/− counters, the same targets and the same "N to go" / "✓" labels.
- Current course week (dropdown on the Roadmap). It's currently Week 6. Use the reference's `targets()` function unchanged.
- Hash/route views: Team, member pages, Roadmap, Requirements, Page designs (the five phone mock-ups carousel).
- The grouped rows on the Roadmap (Git email, Open PR, Review and merge, reflection, presentation) with five initials circles.
- The status line ("Live: everyone in the group sees the same progress") should reflect the API connection.
- Refresh data from the API every 10 seconds, and update the UI immediately when someone clicks.
- Auth: anyone with the link can VIEW. To change anything, a member logs in. Add a "Log in" link in the top nav, plus Register (name, email, password, pick your member) and Log out. Hide or disable the controls with a short "Log in to update" note when logged out. Members can only change their own Git counters.

## Models (Mongoose + TS interfaces)
User, Member, Task, Video, GitRecord, Requirement, Setting.
`npm run seed` must be safe to rerun: clear the collections, then insert from the reference data, with currentWeek = 6.

## API
REST under `/api`:
- auth: register, login, me
- GET members
- GET and PATCH tasks
- GET and PATCH videos
- GET git, PATCH git/:slug (own record only)
- GET and PATCH requirements
- GET and PUT settings/currentWeek

Validate inputs, use proper status codes and one error handler. Write API.md (method, path, body, response, auth needed).

## Your workflow
1. Check Node, npm, git and the GitHub CLI (`gh`) are installed. Install what's missing, or tell me the one command to run.
2. Build the server, then the seed script, then the client. Run `npm run build` and fix every TypeScript error.
3. Database: I don't have a cluster yet. Walk me through creating a free MongoDB Atlas M0 cluster in as few clicks as possible: a database user, Network Access 0.0.0.0/0, then copy the connection string. Have me paste the string into the terminal; you write it into `server/.env` yourself. Then run the seed.
4. Run the app locally and test it yourself: hit every API route with curl, and confirm the pages load and that ticks, video buttons, counters and the week dropdown save and survive a reload. Fix anything broken.
5. Git and GitHub: initialise the repo, commit in sensible steps, create a GitHub repo with `gh repo create choply-team-hub --private --source . --push` (run `gh auth login` first if needed and tell me what to pick). This is NOT one of our course repos.
6. Render: add a `render.yaml` blueprint:
   - one free Node web service
   - buildCommand `npm run build`, startCommand `npm start`
   - env vars MONGODB_URI (sync: false) and JWT_SECRET (generateValue: true)
   - healthCheckPath `/api/health` (add that route)
   Then tell me exactly: open dashboard.render.com → New → Blueprint → pick the repo → paste MONGODB_URI → Apply.
7. When it's live, open the URL with curl, check `/api/health` and `/api/members`, and give me the final link plus a one-paragraph README section on how teammates register.

Keep a short running checklist in your replies so I can see progress. Don't ask me to edit files; you do all edits.
