# Choply Team Hub API

Base path: `/api`. Every request and response body is JSON.

**Auth.** Reading is open to everyone. Changing anything needs a token from register or login, sent as
`Authorization: Bearer <token>`. Tokens last 30 days. There's no logout endpoint because tokens are stateless: to log out, the client deletes its token.

**Errors.** Every error has the same shape and a matching status code:

```json
{ "error": "Invalid request: done Invalid input: expected boolean, received string",
  "details": [{ "field": "done", "message": "Invalid input: expected boolean, received string" }] }
```

| Status | When |
|---|---|
| 400 | Body or query failed validation, or the body isn't valid JSON |
| 401 | No token, or the token is invalid or expired |
| 403 | Logged in, but not allowed (someone else's Git record) |
| 404 | Unknown member, task, video or requirement, or unknown `/api` route |
| 409 | Email already registered, or the member already has an account |
| 413 | Body larger than 20 kB |
| 500 | Unexpected server error |

## Endpoints

| Method | Path | Body | Success response | Auth |
|---|---|---|---|---|
| GET | `/api/health` | none | `200 { status: "ok", db: "connected", time }` | No |
| POST | `/api/auth/register` | `{ name, email, password, member }` | `201 { token, user }` | No |
| POST | `/api/auth/login` | `{ email, password }` | `200 { token, user }` | No |
| GET | `/api/auth/me` | none | `200 { user }` | Yes |
| GET | `/api/members` | none | `200 Member[]` | No |
| GET | `/api/members/:slug` | none | `200 Member` | No |
| GET | `/api/tasks` (optional `?member=slug`) | none | `200 Task[]` | No |
| PATCH | `/api/tasks/:key` | `{ done: boolean }` | `200 Task` | Yes |
| GET | `/api/videos` (optional `?member=slug`) | none | `200 Video[]` | No |
| PATCH | `/api/videos/:key` | `{ status: 0 \| 1 \| 2 }` | `200 Video` | Yes |
| GET | `/api/git` | none | `200 GitRecord[]` | No |
| PATCH | `/api/git/:slug` | any of `{ fe, be, pro, prr }` (whole numbers 0–99) | `200 GitRecord` | Yes, **own record only** |
| GET | `/api/requirements` | none | `200 Requirement[]` | No |
| PATCH | `/api/requirements/:key` | `{ done: boolean }` | `200 Requirement` | Yes |
| GET | `/api/settings` | none | `200 { currentWeek, phases, milestones, modelsTable, gitTargets }` | No |
| GET | `/api/settings/currentWeek` | none | `200 { key: "currentWeek", value }` | No |
| PUT | `/api/settings/currentWeek` | `{ value: 0–12 }` (0 = not set) | `200 { key: "currentWeek", value }` | Yes |

### Validation rules

- **register:** `name` 2–80 characters; `email` must be a valid address and not already registered; `password` at least 8 characters; `member` must be a member slug (`wendy`, `joseph`, `roland`, `gladys`, `marcia`) that doesn't already have an account.
- **PATCH and PUT bodies** reject unknown fields.

## Shapes

```ts
User        { id, name, email, member }                       // passwords are never returned
Member      { slug, order, name, init, sid, role, lead, feature, models[], branches[], tasks[], claimed }
Task        { key: "joseph-p3", member, order, week: 1–6, text, done, updatedBy?, updatedAt }
Video       { key: "joseph-w0", member, order, title, meta, url, why, search, status: 0|1|2, updatedBy?, updatedAt }
GitRecord   { member, fe, be, pro, prr, updatedAt }   // fe/be = frontend/backend commits, pro = PRs opened, prr = PRs reviewed & merged
Requirement { key: "req-crud", order, text, done, updatedBy?, updatedAt }
```

`updatedBy` is the member slug of whoever last changed the item.

## Examples

```bash
# Register (returns a token)
curl -X POST https://<host>/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Joseph Amuasi","email":"joseph@example.com","password":"a-good-password","member":"joseph"}'

# Tick a checklist item
curl -X PATCH https://<host>/api/tasks/joseph-p0 -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"done":true}'

# Update your own Git record
curl -X PATCH https://<host>/api/git/joseph -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"fe":3,"be":2}'

# Set the course week
curl -X PUT https://<host>/api/settings/currentWeek -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"value":7}'
```
