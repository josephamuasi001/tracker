/**
 * Step-by-step guides for every checklist task and milestone.
 * Text inside `backticks` is shown as code in the hub.
 */
export interface Guide {
  steps: string[];
  doneWhen: string;
  tip?: string;
}

const g = (doneWhen: string, steps: string[], tip?: string): Guide => ({ steps, doneWhen, ...(tip ? { tip } : {}) });

/* ---------------------------------------------------------------- shared tasks */

/** Team rule: commits must be your own. Shown in every guide about committing, pushing and PRs. */
const NO_AI_COMMITS = "**Make every commit yourself.** Type and run `git commit` and `git push` yourself, from your own GitHub account. Never let Claude, Copilot or any other AI tool make commits, push, open or merge pull requests for you: those commits can be credited to the AI (a bot author or a `Co-authored-by` line), not to you, and they don't count as your work.";

const PR = (repo: "backend" | "frontend"): Guide => g(
  `Your ${repo} PR is open with a clear description and a teammate has been asked to review it.`,
  [
    `In the ${repo} repo, update main and switch to your branch: \`git checkout main\`, \`git pull\`, then \`git checkout feat/<your-module>-<your-name>\` (add \`-b\` the first time to create it), e.g. \`feat/cart-orders-wendy\`.`,
    NO_AI_COMMITS,
    `Commit in small, real steps with clear messages, e.g. \`git commit -m "Add MenuItem model"\`. Aim for at least 3 real ${repo} commits; empty or README-only commits don't count.`,
    "Before pushing, run the project and make sure it builds: `npm run build`.",
    "Push your branch: `git push -u origin feat/<your-module>-<your-name>`.",
    "On GitHub click **Compare & pull request**. Base branch: `main`. Give it a clear title and, in the description, list what it adds, how to test it" + (repo === "backend" ? " (example requests and responses)" : " (which pages to open, with screenshots)") + ", and anything the reviewer should look at closely.",
    "**Let the hub tick your tasks:** each task on the hub has a short code (like `JA-7KQ`; click it to copy). In the PR description add one line per task this PR finishes, e.g. `Done: JA-7KQ`. When the PR is merged, the hub ticks those tasks for you, with a link to the PR.",
    "Ask a teammate to review it (assign them on GitHub and tell them in the group chat). **Do not merge it yourself, or you get a zero.**",
    "If they ask for changes, fix them with new commits on the same branch. The PR updates by itself.",
  ],
  "The hub counts your PRs and commits from GitHub by itself, and ticks this task as soon as the PR is open.",
);

const REVIEW = g(
  "You reviewed, approved and merged a teammate's PR, and main still runs. The hub sees the merge on GitHub and ticks this for you.",
  [
    "Pick an open PR from a teammate that nobody else is reviewing, and say in the group chat that you're taking it. It must not be your own PR.",
    "Open the **Commits** tab: every commit must be by your teammate's own account. If you see a bot author or a `Co-authored-by` line from Claude, Copilot or another AI, ask them to redo those commits themselves before you merge.",
    "Open the **Files changed** tab and read every change. Check: does it match what we agreed (field names, routes, styling)? No `.env` files or passwords, no leftover `console.log`, clear names.",
    "Test it on your computer: `git fetch`, `git checkout <their-branch>`, `npm install`, `npm run dev`. Try the feature, including wrong inputs.",
    "Leave comments on specific lines for anything that needs fixing. When it's good, click **Review changes → Approve**.",
    "If GitHub shows conflicts, ask the author to update their branch from main, or fix them together. Never force-push over someone's work.",
    "Click **Merge pull request** and confirm, yourself. Don't ask an AI tool to merge it.",
    "Update your own copy: `git checkout main`, `git pull`, and run the app to check main still works.",
  ],
  "You need to merge 2 different teammates' PRs in total. Never merge your own.",
);

const GITLINK = g(
  "Your commits on GitHub show your photo and link to your profile.",
  [
    "In a terminal run `git config --global user.email` to see which email your commits use.",
    "On GitHub go to **Settings → Emails** and check that exact email is listed and verified. If it isn't, add it and click the link in the verification email.",
    "Or make Git use your GitHub email: `git config --global user.email \"you@example.com\"` and `git config --global user.name \"Your Name\"`.",
    "Make a small real commit on your branch, push it, and open it on GitHub. Your photo and username should appear next to it.",
  ],
  "Commits made before the email is linked aren't credited, so do this before your first real commit. And make every commit yourself: never let Claude, Copilot or another AI tool commit for you.",
);

const REFLECTION = g(
  "Your handwritten reflection is uploaded to LabClassroom and every word is readable.",
  [
    "Open your PRs and commits on GitHub to remind yourself what you built.",
    "By hand, on plain paper, write: what your feature does and how it works (page → API → model); one commit or PR you're proud of and why; the hardest bug you met and how you fixed it; what you'd do differently next time.",
    "Write clearly, then sign and date it.",
    "Scan it or photograph each page flat, in good light, with all the text readable. Combine the pages into one PDF if you can.",
    "Upload it to LabClassroom before the deadline, then open the upload to check it works.",
  ],
  "Expect questions about one of your commits or PRs, your hardest bug, and what you'd change, so write about real examples.",
);

const PREPARE = g(
  "Your slides and demo are ready, and you've rehearsed within your time.",
  [
    "Agree the running order and time per person with the team (for example 3–4 minutes each).",
    "Make 3–5 slides: your feature, how it works (page → endpoint → model), your commits and PRs (show them on GitHub), and what you learnt.",
    "Plan a live demo on the deployed app with real data. Keep a backup (screenshots or a short screen recording) in case the network fails.",
    "Rehearse with a timer at least twice. Practise “show me one of your commits” and “explain this code”.",
  ],
);

const PRESENT = g(
  "You've presented your part.",
  [
    "Before your turn, open the live app, your GitHub PRs and your slides in tabs. Wake the backend 5–10 minutes before.",
    "Present your feature, show it working live, and walk through one or two of your commits and PRs.",
    "Answer questions calmly. It's fine to open the code to explain.",
    "Afterwards, note any feedback; it helps with your reflection.",
  ],
);

const CLONE = g(
  "Both the frontend and backend run on your computer.",
  [
    "Accept the GitHub or LabClassroom invite for both repos (check your email).",
    "Clone both: `git clone <frontend-repo-url>` and `git clone <backend-repo-url>`.",
    "In each folder run `npm install`.",
    "In the backend, copy `.env.example` to `.env` and ask in the group chat for the values. Never commit `.env`.",
    "Run the backend with `npm run dev`, then the frontend with `npm run dev`, and open the frontend address the terminal prints.",
  ],
);

const NOENV = g(
  "Neither repo contains a `.env` file or a real password, and any leaked secrets have been changed.",
  [
    "In each repo run `git ls-files | grep .env`. Only `.env.example` should appear.",
    "Check `.gitignore` contains `.env` and `node_modules`.",
    "If a `.env` was ever committed, remove it with `git rm --cached .env` and commit, then **change** the leaked secrets (Atlas password, JWT secret), because they stay in Git history.",
    "On GitHub, search the repo for `mongodb+srv` to be sure no connection string is in the code.",
  ],
);

const agree = (what: string): Guide => g(
  "Everyone involved has confirmed the same written agreement, and it's posted where the team can find it.",
  [
    `Meet or chat with the teammates named in the task about: ${what}.`,
    "Write down the exact JSON: field names, types, which are required, and an example request and response for each endpoint you depend on.",
    "Agree IDs: MongoDB `_id` sent as a string in JSON, and references stored as `ObjectId` (for example `restaurantId`, `menuItemId`, `orderId`).",
    "Agree any fixed values spelled exactly the same everywhere, e.g. order statuses `Pending`, `Confirmed`, `Preparing`, `Out for Delivery`, `Delivered`, `Cancelled`, and menu categories.",
    "Agree the response shape, e.g. `{ success, message, data }`, and the status codes (200, 201, 400, 401, 403, 404, 500).",
    "Post the agreement as an **announcement** on the hub so everyone can refer to it.",
  ],
);

const testing = (area: string): Guide => g(
  `Every case for ${area} behaves as expected, and you have a short test log.`,
  [
    `List every endpoint and page for ${area}. For each, write the normal case and 2–3 bad cases: a missing field, a wrong type, not logged in, someone else's data, an id that doesn't exist.`,
    "Test the API with Thunder Client (VS Code) or Postman. Check the status codes: 200/201 when it works, 400 for bad input, 401 when not logged in, 403 when not allowed, 404 when not found.",
    "Test the pages: submit an empty form, very long text, double-click the button, refresh in the middle, and try phone width.",
    "Write down each bug, fix it on your branch, and test again.",
    "Keep a small table (case, expected, result) as test evidence for the README and your presentation.",
  ],
);

const states = (area: string): Guide => g(
  `Every page for ${area} looks right while loading, with no data, and when the API fails.`,
  [
    "For each page that loads data, keep three pieces of state: `loading`, `error` and the data.",
    "**Loading:** show a spinner or grey placeholder cards.",
    "**Empty:** a friendly message and a next step, e.g. “Your cart is empty. Browse restaurants.”",
    "**Error:** show the message from the API and a **Try again** button.",
    "Disable buttons while a request is running so a double click doesn't send it twice.",
    "Test it: turn off the backend or set the network to Offline in dev tools, and check each state.",
  ],
);

const documentEndpoints = (area: string): Guide => g(
  `Your ${area} endpoints are documented with examples that really work.`,
  [
    "For each endpoint write: method, path, whether login is needed, the request body (with an example), the success response (with an example), and the possible errors.",
    "Use one table or one short section per endpoint in `API.md` in the backend repo.",
    "Run every example against your API so the docs match what it really does.",
    "Send your section to Anobea, who combines the full API docs.",
  ],
);

const README = (side: "frontend" | "backend"): Guide => g(
  `Someone new could run the ${side} using only the README.`,
  [
    "Start with what Choply does, the team members and their features, and the live links.",
    `List the tech stack (${side === "frontend" ? "React, Vite, TypeScript, Tailwind" : "Node, Express, TypeScript, Mongoose, MongoDB Atlas"}).`,
    "Setup steps: clone, `npm install`, copy `.env.example` to `.env`, fill it in, `npm run dev`.",
    `Explain **every** environment variable and what it's for (${side === "frontend" ? "e.g. `VITE_API_URL`" : "e.g. `MONGODB_URI`, `JWT_SECRET`, `PORT`"}). Never put real values in the README.`,
    side === "frontend" ? "Add screenshots of the main pages and the folder structure." : "Link to `API.md` and describe the folder structure and the seeds (`npm run seed`, the menu seed and the admin account).",
  ], "README-only commits don't count toward your 8 commits, so make sure your real code commits get you there.",
);

/* ---------------------------------------------------------------- per-task guides */

const GUIDES: Record<string, Guide> = {
  "Link your Git email to your GitHub account": GITLINK,
  "Open PR #1 (backend) for review": PR("backend"),
  "Open PR #2 (frontend)": PR("frontend"),
  "Review and merge a teammate's PR (1 of 2)": REVIEW,
  "Review and merge a teammate's PR (2 of 2)": REVIEW,
  "Write and upload your handwritten reflection": REFLECTION,
  "Prepare your part of the presentation": PREPARE,
  "Present your contribution in Week 11 or 12": PRESENT,
  "Clone both repos and run them": CLONE,
  "Check no .env file is committed in either repo": NOENV,

  /* ---- Wendy: leader + cart, checkout & ordering ---- */
  "Accept the LabClassroom assignment": g("Both repos exist on GitHub and all five members can push to them.", [
    "Open the assignment link from the lecturer and sign in with GitHub.",
    "Create the team (G27) when asked and accept the assignment. This creates the repos.",
    "Share the join link in the group chat and check that all five members have joined.",
    "Open both repos and confirm everyone has write access.",
  ]),
  "Set up the task board and WhatsApp group": g("Everyone is in the WhatsApp group and registered on this hub.", [
    "Create the WhatsApp group with all five members, and pin the hub link and both repo links.",
    "Ask everyone to register on this hub (Log in → Create an account) and tick their tasks here as they finish them.",
    "Set a weekly check-in time and add it on the **Meetings** page so everyone gets reminders.",
    "Post the main decisions as announcements on the hub's **Chat** page.",
  ]),
  "Agree menu-item fields with Marcia, and order IDs and statuses with Anobea": agree("the menu-item fields the cart reads (id, name, price, isAvailable, restaurantId) with Marcia, and the order id, reference and status values with Anobea"),
  "Cart model (user, items with menu item and quantity)": g("A cart document holds one user's items.", [
    "Create `src/models/Cart.ts`.",
    "Fields: `userId` (ObjectId, ref `User`, required, **unique**: one cart per user), `restaurantId` (ObjectId, ref `Restaurant`; simplest is one restaurant per cart), `items: [{ menuItemId: ObjectId (ref MenuItem), quantity: Number (min 1, max 20) }]`, and `{ timestamps: true }`.",
    "Add a TypeScript interface `ICart` for the document.",
    "Don't store prices in the cart: they're read from the menu items when the cart is shown, so they're always current.",
  ]),
  "Order model (items snapshot, address, phone, subtotal, delivery fee, total, status)": g("Orders keep everything they need even if menus change later.", [
    "Create `src/models/Order.ts`.",
    "Fields: `userId`, `restaurantId`, `items: [{ menuItemId, name, unitPrice, quantity }]` (copies of the name and price at ordering time), `deliveryAddress`, `phone`, `subtotal`, `deliveryFee`, `total`, `status` (enum agreed with Anobea, default `Pending`), `{ timestamps: true }`.",
    "Add a short readable `reference` such as `CH-2041` so customers can quote it.",
    "Add an index on `userId` and `createdAt` for the order history.",
  ]),
  "Cart endpoints: view, add, update and remove items": g("A logged-in user can view and change their cart through the API.", [
    "All cart routes use Roland's auth middleware.",
    "`GET /api/cart`: return the items with each item's current name, price and availability (use `populate`), plus the subtotal worked out on the server.",
    "`POST /api/cart/items` with `{ menuItemId, quantity }`: check the item exists and is available. If it's already in the cart, add to its quantity.",
    "`PATCH /api/cart/items/:itemId` with `{ quantity }`, and `DELETE /api/cart/items/:itemId`.",
    "Validate quantities (whole numbers 1–20). Return 404 for unknown items and 400 for bad input.",
  ]),
  "Place-order endpoint: check availability and prices, total on the server, clear the cart": g("Orders are created with totals worked out on the server, and the cart is emptied.", [
    "`POST /api/orders` with `{ deliveryAddress, phone }` (logged in).",
    "Load the user's cart. Return 400 if it's empty.",
    "Load every menu item again from the database. If any is unavailable, return 400 naming it. Use the **database** price, never a price sent by the browser.",
    "Work out the subtotal on the server, take the delivery fee from the restaurant's `deliveryFee` (Joseph's model), and total = subtotal + delivery fee.",
    "Create the order with snapshots of each item's name and price and status `Pending`, then clear the cart.",
    "Return 201 with the new order.",
  ]),
  "Order history and order details endpoints": g("Users can see their own orders and nobody else's.", [
    "`GET /api/orders/my-orders`: the logged-in user's orders, newest first.",
    "`GET /api/orders/:orderId`: return 400 for an invalid id, 404 if it doesn't exist, and 403 if it belongs to someone else (admins may see all).",
  ]),
  "Add-to-cart button on menu items": g("Users can add menu items and see the cart count change.", [
    "Agree with Marcia where the button goes on her `MenuItemCard`.",
    "Clicking **+ Add** calls `POST /api/cart/items`. If the user is logged out, send them to log in and bring them back.",
    "Show quick feedback (“Added”) and update the cart count in the navbar, using a small cart context.",
    "Disable the button for unavailable items.",
    "A cart holds one restaurant's food. If the user adds from a different restaurant, ask “Start a new cart?” before replacing it.",
  ]),
  "Cart page: quantities, unit prices, subtotal, remove": g("Users can change quantities, remove items and see the correct totals.", [
    "Make `/cart` a protected page that loads `GET /api/cart`.",
    "Each row shows the name, unit price, − quantity + buttons, line total and **Remove**.",
    "Show the subtotal, delivery fee and total from the server's response, not worked out in the browser.",
    "Empty state with a link to restaurants, and a **Checkout** button.",
  ]),
  "Checkout page: delivery address and phone": g("Users can place an order with valid details.", [
    "Form fields: delivery address (hall and room, or area) and phone. Check the phone is a Ghana number, e.g. 10 digits starting with 0.",
    "Show the order summary from the cart.",
    "**Place order** calls `POST /api/orders`. Disable the button while it's sending.",
    "On success, go to the confirmation page. On error, show the message.",
  ]),
  "Order confirmation page with reference and summary": g("After ordering, users see a clear confirmation with their order reference.", [
    "Show the order reference, items, totals, address and current status.",
    "Add a **Track order** button that goes to Anobea's tracking page, and **Back to restaurants**.",
  ]),
  "My orders page (order history)": g("Customers can see all their past orders and open any of them.", [
    "A protected `/orders` page that loads `GET /api/orders/my-orders`.",
    "Show each order newest first: reference, restaurant, date, total and its status as a coloured badge.",
    "Each order links to its details (`/orders/:id`) and to **Track** (Anobea's `/orders/:id/track`). Delivered orders also show **Rate this order**.",
    "Empty state: “No orders yet” with a link to restaurants. Add **My orders** to the navbar for logged-in users.",
  ]),
  "Test cart and checkout with valid and invalid inputs": testing("the cart, checkout and orders"),
  "Loading, empty and error states for cart and checkout": states("the cart, checkout and orders"),
  "Document the cart and order endpoints": documentEndpoints("cart and order"),

  /* ---- Joseph: restaurant discovery ---- */
  "Scaffold the frontend: Vite + React + TypeScript + Tailwind": g("`npm run dev` shows a Tailwind-styled page, and the team can pull and run it.", [
    "In the frontend repo: `npm create vite@latest . -- --template react-ts`, then `npm install`.",
    "Add Tailwind with the official Vite guide: `npm install tailwindcss @tailwindcss/vite`, add the plugin in `vite.config.ts`, and put `@import \"tailwindcss\";` in `src/index.css`.",
    "Install the router: `npm install react-router`.",
    "Create folders `src/pages`, `src/components`, `src/api` (one fetch helper) and `src/types`.",
    "Add `VITE_API_URL` to `.env.example` and use it in the fetch helper.",
    "Commit, push and tell the team so they can start their pages.",
  ]),
  "Routing, navbar and footer": g("Every route loads its page inside the shared navbar and footer.", [
    "Wrap the app in `<BrowserRouter>` and add `<Routes>` for `/`, `/restaurants`, `/restaurants/:id`, `/cart`, `/checkout`, `/orders` (Wendy's order history), `/orders/:id` (confirmation), `/orders/:id/track` (Anobea's tracking), `/admin/orders` (Anobea's admin page), `/login`, `/register` and `/profile`.",
    "Create a simple placeholder page for each route so teammates can fill in their own.",
    "Build `Navbar` (logo, links, cart count, login or profile) and `Footer`, and a `Layout` that uses `<Outlet />`.",
    "Make the navbar collapse into a menu on phones.",
  ]),
  "Agree restaurant IDs and the restaurant–menu link with Marcia": agree("how menu items point to restaurants (`restaurantId`), the restaurant fields her pages need, and the URL for a restaurant's menu"),
  "Restaurant model (name, description, address, area, cuisine, image, opening hours, active)": g("Restaurants save in Atlas with all the agreed fields.", [
    "Create `src/models/Restaurant.ts`.",
    "Fields: `name` (required), `description`, `address`, `area` (e.g. Legon campus, East Legon, Okponglo, Madina), `cuisine` (the agreed list), `imageUrl`, `openingHours` (e.g. `{ open: \"07:00\", close: \"21:00\" }`), `isActive` (default true), `deliveryFee` (GH₵, e.g. 10: Wendy's order totals use it), `estimatedDeliveryMinutes` (shown on the cards) and optionally `phone`. Add `{ timestamps: true }`.",
    "Add an index for search on `name`.",
    "Add a TypeScript interface `IRestaurant`.",
  ]),
  "List and detail endpoints with search and filters": g("Search and filters return the right restaurants, and the details endpoint works.", [
    "`GET /api/restaurants` accepts query parameters: `search` (name contains, ignoring case), `cuisine`, `area` and `open=true`.",
    "Build the Mongo filter only from the parameters that were sent, and validate them.",
    "`GET /api/restaurants/:restaurantId`: 400 for an invalid id, 404 if not found.",
    "Work out “open now” from `openingHours` in Ghana time (GMT) and return it as `isOpen`.",
    "Test with no filters, each filter alone, combinations, and a bad id.",
  ]),
  "Seed sample restaurants around Legon": g("`npm run seed` loads real restaurants into Atlas, and it's safe to run again.", [
    "Collect 15–30 real places around Legon with Marcia: name, area, cuisine, hours and a photo.",
    "Write `src/seed.ts` that clears the restaurants collection and inserts them. Add `\"seed\": \"tsx src/seed.ts\"` to `package.json`.",
    "Share the restaurant ids or names with Marcia so menu items link to the right restaurant. Her menu seed runs after yours and finds each restaurant by name.",
  ]),
  "Restaurant listing page with restaurant cards": g("All restaurants show as cards that open their details page.", [
    "`src/pages/Restaurants.tsx` loads `GET /api/restaurants`.",
    "Build a `RestaurantCard` component: image, name, area, cuisine, delivery time or fee, and an Open or Closed badge. The whole card links to `/restaurants/:id`.",
    "Use a responsive grid: 1 column on phones, 2 on tablets, 3–4 on desktop.",
  ]),
  "Search by name and filter by cuisine or area": g("Searching and filtering update the list and survive a refresh.", [
    "Add a search box (wait ~300 ms after typing before searching), chips or selects for cuisine and area, and an **Open now** toggle.",
    "Keep the filters in the URL with `useSearchParams`, so refresh and shared links keep them.",
    "Send them to the API as query parameters.",
    "When nothing matches, show “No restaurants match” with a **Clear filters** button.",
  ]),
  "Restaurant details page: address, description, hours, open now": g("Every restaurant has a working details page.", [
    "`/restaurants/:id` loads one restaurant.",
    "Show the image, name, description, address, area, hours and an Open now badge.",
    "Leave clear spots for Marcia's menu and Anobea's reviews (agree the component names).",
    "Show a “Restaurant not found” page for ids that don't exist.",
  ]),
  "Make every page responsive": g("Every page works on phone, tablet and desktop.", [
    "Design for phone first and add Tailwind breakpoints (`sm:`, `md:`, `lg:`) for bigger screens.",
    "Check every page at 375 px, 768 px and 1280 px wide in the browser's dev tools.",
    "Grids become one column on phones, images scale (`w-full object-cover`), and buttons are at least 44 px tall.",
    "Fix anything that scrolls sideways.",
  ]),
  "Loading, empty and error states for restaurants": states("restaurants"),
  "Deploy the frontend to Vercel or Netlify": g("The live frontend loads, every route works after a refresh, and it talks to the live backend.", [
    "Make sure `npm run build` works on your computer and main is up to date.",
    "On Vercel or Netlify, import the frontend repo. Framework: Vite, build command `npm run build`, output folder `dist`.",
    "Add the environment variable `VITE_API_URL` with the live backend URL.",
    "Add a rewrite so refreshing `/restaurants/123` works: on Vercel a `vercel.json` rewrite to `/index.html`, on Netlify a `public/_redirects` file containing `/* /index.html 200`.",
    "Ask Roland to allow the frontend address in the backend's CORS settings, then test the full journey on the live link.",
  ]),
  "Frontend README: setup steps and env variables": README("frontend"),
  "Document the restaurant endpoints": documentEndpoints("restaurant"),

  /* ---- Gaps closed on 2026-12-04: Home page, shared setup, delivery fee, one-restaurant cart, availability switch, review edits, end-to-end test ---- */
  "Shared API helper for everyone: base URL from VITE_API_URL, sends the login token": g("Every teammate calls the backend through one helper, and it works locally and on the live site.", [
    "Create `src/lib/api.ts` with `const BASE = import.meta.env.VITE_API_URL ?? \"http://localhost:4000\"`.",
    "Export `api<T>(path, options)` that calls `fetch(BASE + path)`, sends JSON, and adds `Authorization: Bearer <token>` when a token is saved (read it from `localStorage` under the key Roland agrees, e.g. `choply_token`).",
    "If the response isn't OK, throw an `Error` with the API's `message`, so every page shows the same kind of error.",
    "If the API answers 401, clear the saved token and send the user to `/login`.",
    "Add `VITE_API_URL=http://localhost:4000` to `.env.example`, push it to main early, and post in the group chat: “Use `api()` from `src/lib/api.ts` for every request.”",
  ], "Roland's AuthContext saves the token; your helper reads it. Agree the localStorage key together so nobody's pages break."),
  "Delivery fee, delivery time and price level on each restaurant (fee agreed with Wendy)": g("Every restaurant has a delivery fee, a delivery time range and a price level, and Wendy's order totals use the same fee.", [
    "Add to the Restaurant model: `deliveryFee` (GH₵, number, e.g. 8), `deliveryMinutes` (`{ min: 25, max: 35 }`, shown as “25–35 min”) and `priceLevel` (`budget`, `mid` or `premium`).",
    "Validate them: fee 0 or more, min ≤ max, price level one of the three values.",
    "Fill them in for every seeded restaurant.",
    "Agree with Wendy in the group chat: the order's delivery fee is read from `restaurant.deliveryFee` on the server when the order is placed, never sent by the browser.",
    "Accept `priceLevel` as a filter on `GET /api/restaurants`.",
  ]),
  "Home endpoint: open now in your area, and restaurants with dishes under GH₵30": g("`GET /api/restaurants/home?area=East%20Legon` returns the open-now list and the under-GH₵30 list.", [
    "“Near you” means the same area, not GPS: the user picks their area (Legon campus, East Legon, Okponglo) and the app remembers it.",
    "Open now near you: active restaurants in that area that are open now in Ghana time (reuse your `isOpen` check), up to 8.",
    "Under GH₵30: restaurants that have at least one available menu item priced under 30. Use Marcia's MenuItem collection: `MenuItem.distinct(\"restaurant\", { price: { $lt: 30 }, isAvailable: true })`, then load those restaurants. Include the cheapest price so the card can say “from GH₵18”.",
    "Return `{ openNow: [...], underThirty: [...] }` and test it with each area and with no area.",
  ], "If you want real distance sorting later, add a `location` (GeoJSON point) and a `2dsphere` index. For a Legon-only app the area filter is enough."),
  "Home page: search, cuisine buttons, Open now near you, Under GH₵30": g("The Home page matches the design and every part of it leads to the right restaurants.", [
    "Build `src/pages/Home.tsx` at `/`.",
    "Search box: pressing Enter goes to `/restaurants?search=<text>`.",
    "Cuisine buttons (Local, Rice dishes, Fast food, Drinks, …): each goes to `/restaurants?cuisine=<name>`.",
    "An area picker (Legon campus, East Legon, Okponglo) saved in `localStorage`, then the **Open now near you** row from the home endpoint, using your `RestaurantCard`.",
    "The **Under GH₵30** row, with “from GH₵18” on each card.",
    "Loading placeholders, an empty message for each row, and a phone layout where the rows scroll sideways.",
  ]),
  "Price filter and delivery fee and time on restaurant cards": g("Users can filter by price, and every card shows the delivery fee and time.", [
    "Add price chips to the listing page (Budget, Mid, Premium) and send `priceLevel` to the API. Keep it in the URL with the other filters.",
    "Show “GH₵8 delivery · 25–35 min” on every `RestaurantCard` and on the details page.",
    "Check the numbers match the ones Wendy's checkout charges.",
  ]),
  "Agree with Joseph that the delivery fee comes from the restaurant": agree("the delivery fee: each restaurant stores `deliveryFee` (GH₵), the place-order endpoint reads it from the database, and the cart and checkout pages show it from the restaurant"),
  "One restaurant per cart: adding food from a second restaurant asks to start a new cart": g("A cart only ever holds food from one restaurant, and the user is asked before it's emptied.", [
    "Store `restaurant` on the Cart (set by the first item added).",
    "In `POST /api/cart/items`, look up the menu item's restaurant. If the cart has items from a different restaurant, return **409** with `{ message: \"Your cart has food from <name>. Start a new cart?\", code: \"OTHER_RESTAURANT\" }`.",
    "Accept `replace: true` in the body to empty the cart and add the new item.",
    "On the frontend, when add-to-cart gets that 409, show a confirm box: **Start new cart** (send again with `replace: true`) or **Keep my cart**.",
    "Show “From <restaurant name>” at the top of the Cart page, as in the design.",
  ]),
  "Run the full journey end to end with the team: sign up to review": g("A brand-new account can go from sign-up to a posted review on main, with nothing broken.", [
    "Book a team meeting on the hub and share your screen.",
    "With a new account: sign up → Home → pick a restaurant → menu → add 2 items → cart (try a second restaurant) → checkout → confirmation → My orders → tracking.",
    "Log in as the admin: switch a menu item off and check it shows Unavailable; move the order to Delivered.",
    "Back as the customer: the tracking page shows Delivered; write a review, edit it, delete it, write it again.",
    "Log out and check protected pages send you to login.",
    "Write each problem in the team chat with the owner's name, and check them off as they're fixed.",
  ], "This is the test that proves M3 (Integrated). Every part works alone, but this is where gaps between people's parts show up."),
  "Run the full journey again on the live links before the deadline": g("The whole journey works on the live frontend with the live backend.", [
    "Open the live frontend in a private window on a phone and on a laptop.",
    "Repeat the full journey from the end-to-end test, including the admin steps and the review edit and delete.",
    "Check for CORS errors and wrong API addresses in the browser console (F12).",
    "Tell the owner of anything that breaks and test again once it's fixed.",
  ]),
  "CORS: allow the local and live frontend addresses": g("The frontend can call the API from `localhost:5173` and from the live address, and other sites can't.", [
    "`npm install cors` (and `@types/cors`).",
    "Add `CLIENT_URLS` to `.env` and `.env.example`, e.g. `http://localhost:5173,https://choply.vercel.app`.",
    "In `app.ts`: `app.use(cors({ origin: process.env.CLIENT_URLS!.split(\",\"), credentials: true }))` before the routes.",
    "When Joseph's frontend is live, add its address to `CLIENT_URLS` on Render too.",
    "Test from the frontend: no “blocked by CORS policy” errors in the console.",
  ]),
  "Keep the login token and share the user with every page (AuthContext)": g("Every teammate's page can read the logged-in user and the token, and staying logged in survives a refresh.", [
    "In `AuthContext`, save the token in `localStorage` under the key agreed with Joseph (e.g. `choply_token`) on login and register, and remove it on log out.",
    "On start-up, if a token is saved, call `GET /api/users/me` to load the user; if that returns 401, clear it.",
    "Export `useAuth()` returning `{ user, token, isAdmin, login, logout }`.",
    "Post a short example in the group chat: `const { user, isAdmin } = useAuth()`, and that Joseph's `api()` helper sends the token for them.",
  ]),
  "Edit and delete your own review (PATCH and DELETE /api/reviews/:id)": g("Users can change or remove only their own reviews, and the restaurant's average updates.", [
    "`PATCH /api/reviews/:id` with `{ rating?, comment? }`: logged in, 404 if missing, 403 if it isn't yours, validate rating 1–5.",
    "`DELETE /api/reviews/:id`: same checks; an admin may also delete.",
    "Recalculate the restaurant's average rating and count after each change.",
    "Test: edit your review, edit someone else's (403), delete twice (404 the second time).",
  ]),
  "Edit and delete buttons on your own reviews": g("Your own reviews show Edit and Delete, and the list updates straight away.", [
    "Show **Edit** and **Delete** only on reviews where `review.user` is the logged-in user.",
    "Edit opens the same star form filled in; saving calls PATCH.",
    "Delete asks “Delete your review?” and calls DELETE.",
    "Refresh the rating summary after either change.",
  ]),
  "Admin screen to switch menu items Available / Unavailable": g("Logged in as admin, you can switch any dish on or off, and the menu page follows.", [
    "Add `/admin/menu` (admin only, using Roland's `isAdmin`), next to Anobea's `/admin/orders`, and a link between the two.",
    "Pick a restaurant, then list its menu items with a switch for each.",
    "Flipping a switch calls your availability endpoint (`PATCH /api/menu-items/:id/availability`) and shows a short “Saved” message; undo it if the call fails.",
    "Check the customer menu page shows **Unavailable** and Wendy's add-to-cart refuses it.",
  ], "This is the in-app CRUD for menu availability that the Requirements page asks for."),

  /* ---- Roland: authentication & user profiles ---- */
  "Scaffold the backend: Express + TypeScript": g("`npm run dev` starts the API and `/api/health` returns `{ status: \"ok\" }`.", [
    "In the backend repo: `npm init -y`, `npm install express mongoose cors dotenv`, then `npm install -D typescript tsx @types/express @types/node @types/cors`.",
    "Run `npx tsc --init` and set `rootDir: \"src\"` and `outDir: \"dist\"`. Scripts: `\"dev\": \"tsx watch src/index.ts\"`, `\"build\": \"tsc\"`, `\"start\": \"node dist/index.js\"`.",
    "In `src/index.ts`: create the app, add `cors()` and `express.json()`, a `GET /api/health` route, connect Mongoose with `MONGODB_URI`, and listen on `process.env.PORT`.",
    "Create folders `src/models`, `src/routes`, `src/middleware` and `src/controllers`.",
    "Add a 404 handler for unknown routes and one error-handling middleware.",
    "Push to main and tell the team.",
  ]),
  "Create the Atlas cluster and allow 0.0.0.0/0": g("The backend connects to Atlas, and Render will be able to as well.", [
    "At cloud.mongodb.com create a free M0 cluster (region Frankfurt or Cape Town).",
    "**Database Access:** add a database user with a generated password.",
    "**Network Access → Add IP Address:** enter `0.0.0.0/0`, which Render needs. Leave “temporary” switched off.",
    "**Connect → Drivers:** copy the connection string, add the database name (e.g. `/choply`) and put it in `.env` as `MONGODB_URI`.",
    "Share the string with the team privately, never on GitHub.",
  ]),
  ".env file plus .gitignore (never commit .env)": g("`.env.example` is in the repo and `.env` is not.", [
    "Create `.env` with `MONGODB_URI`, `JWT_SECRET` and `PORT`.",
    "Add `.env` and `node_modules` to `.gitignore` **before** your first commit.",
    "Create `.env.example` with the same names but fake values, and commit that.",
    "Run `git status` and check `.env` isn't listed.",
  ]),
  "Share the auth method and protected-route approach with the team": g("Everyone knows how to protect their routes and read the logged-in user.", [
    "Write a short note: login returns `{ token, user }`; the frontend sends `Authorization: Bearer <token>`; how long the token lasts; where the frontend keeps it.",
    "Show how to protect a route: `router.post(\"/\", requireAuth, handler)`, and that `req.user` holds the logged-in user.",
    "Explain the roles (e.g. `customer`, `admin`) and how to use `requireRole(\"admin\")`.",
    "Post it as an announcement on the hub and in the group chat.",
  ]),
  "User model (name, email, phone, hashed password, role)": g("Users save in Atlas and duplicate emails are rejected.", [
    "Create `src/models/User.ts` with `name` (required), `email` (required, unique, lowercase), `phone` (unique if the team agrees), `passwordHash` (required), and `role` (enum `customer`, `admin`, default `customer`). Add `{ timestamps: true }`.",
    "Add a TypeScript interface `IUser`.",
    "Never send `passwordHash` back in a response: use `select: false` on the field or remove it before sending.",
  ]),
  "Register and login endpoints (bcrypt + JWT)": g("Register and login return a token, and bad input gets 400, 401 or 409.", [
    "`npm install bcryptjs jsonwebtoken` and `npm install -D @types/jsonwebtoken`.",
    "`POST /api/auth/register`: validate name, email, phone and password (8+ characters); return 409 if the email is taken; hash with `bcrypt.hash(password, 10)`; save; return 201 with `{ token, user }`.",
    "`POST /api/auth/login`: find the user by email or phone; check with `bcrypt.compare`; return 401 “Wrong email or password” if it fails.",
    "Create the token with `jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: \"7d\" })`.",
    "Test both in Thunder Client or Postman, including a wrong password and missing fields.",
  ]),
  "Auth middleware that protects routes": g("Protected routes return 401 without a token and work with one.", [
    "Create `src/middleware/auth.ts`. Read the `Authorization: Bearer <token>` header; return 401 if it's missing.",
    "Check the token with `jwt.verify` and `JWT_SECRET`, load the user, and put it on `req.user`. Return 401 if the token is invalid or expired.",
    "Add `requireRole(\"admin\")` for admin-only routes (403 for other roles).",
    "Protect a test route and try it with and without a token.",
  ]),
  "Seed an admin account for order status and menu availability": g("An admin can log in, and admin-only routes accept them and refuse customers.", [
    "Write `src/seedAdmin.ts`: if no user has `role: \"admin\"`, create one with the email and password from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` (hashed with bcrypt, like any user). Add `\"seed:admin\": \"tsx src/seedAdmin.ts\"` to `package.json`.",
    "Add `ADMIN_EMAIL` and `ADMIN_PASSWORD` to `.env.example` with fake values. Never commit the real password.",
    "Run it, log in as the admin, and check a `requireRole(\"admin\")` route works for the admin and returns 403 for a customer.",
    "Share the admin login privately with Anobea (order status) and Marcia (menu availability), and run it again on the live database after deploying.",
  ], "Without an admin, no order can reach Delivered, so nobody could leave a review. The whole journey depends on this."),
  "Profile endpoints: GET and PATCH /api/users/me": g("A logged-in user can read and change their own details, and nothing else.", [
    "`GET /api/users/me` (logged in): return `req.user` without the password hash.",
    "`PATCH /api/users/me`: allow only `name` and `phone` (and `email` if the team agrees). Validate them; return 409 if the new email or phone is taken.",
    "Return the updated user.",
  ]),
  "Registration page (name, email, phone, password)": g("A new user can sign up from the page and lands logged in.", [
    "`src/pages/Register.tsx` with inputs for name, email, phone and password.",
    "Check in the browser (required fields, email format, password 8+), but still show the server's error messages.",
    "On submit call `POST /api/auth/register`. On success save the token in the auth context and go to the home page.",
    "Show a loading state on the button.",
  ]),
  "Login page (email or phone, and password)": g("Users can log in and stay logged in after a refresh.", [
    "Form with “Email or phone” and password.",
    "Call `POST /api/auth/login`, then save the token and user in the auth context and in `localStorage`.",
    "Send the user back to the page they came from (or home), and link to Register.",
    "Show “Wrong email or password” from the API when it fails.",
  ]),
  "Profile page to view and edit your details": g("Users can view and edit their own details.", [
    "A protected `/profile` page that loads `GET /api/users/me`.",
    "Show the details with an **Edit** form that saves with `PATCH /api/users/me`.",
    "Show success and error messages, and a loading state while saving.",
  ]),
  "Log out and protected routes in React": g("Protected pages redirect to login when logged out, and Log out works everywhere.", [
    "Create an `AuthContext` with `user`, `token`, `login()` and `logout()`. Read the token from `localStorage` when the app starts.",
    "Make a `ProtectedRoute` that sends logged-out users to `/login` (remember where they were going).",
    "Wrap the Cart, Checkout, Orders and Profile routes with it, and tell the team how to use it.",
    "**Log out** clears the token and user and goes to the home page.",
    "Add the token to every request in the shared fetch helper.",
  ]),
  "Test auth with valid and invalid inputs": testing("register, login and profile"),
  "Input validation and consistent error responses": g("Bad requests get clear 4xx messages in the same format across every module.", [
    "Validate every request body on the server, e.g. with `zod` or `express-validator`. Never trust the frontend.",
    "Agree one response format with the team, e.g. `{ success, message, data }`, and use it in every route.",
    "Use one error-handling middleware so every error returns that format with the right status code.",
    "Handle Mongoose errors: duplicate key → 409, invalid ObjectId → 400 or 404.",
  ]),
  "Deploy the backend to Render": g("`https://<your-service>.onrender.com/api/health` works and the frontend can call the API.", [
    "Make sure `npm run build` and `npm start` work on your computer.",
    "On render.com: **New → Web Service** → the backend repo. Build command `npm install && npm run build`, start command `npm start`.",
    "Add the environment variables `MONGODB_URI`, `JWT_SECRET` and `NODE_ENV=production`, plus the frontend address for CORS.",
    "Check Atlas Network Access includes `0.0.0.0/0`.",
    "Open the health URL, then test login from the live frontend.",
  ]),
  "Backend README: setup steps and env variables": README("backend"),
  "Document the auth and profile endpoints": documentEndpoints("auth and profile"),
  "Wake the backend a few minutes before presenting": g("The app responds quickly when the presentations start.", [
    "5–10 minutes before presenting, open the backend's `/api/health` link. Free Render services sleep and take up to a minute to wake.",
    "Open the frontend and click through the main journey once.",
    "Keep the tab open until the team has finished presenting.",
  ]),

  /* ---- Gladys Anobea: delivery, ratings & reviews ---- */
  "Agree order IDs and status values with Wendy": agree("the order id and reference, the exact status values and which status changes are allowed"),
  "Delivery status on orders (Pending → Delivered or Cancelled)": g("Every order has a valid status and a history of status changes.", [
    "With Wendy, add `status` to the Order model with the enum `Pending`, `Confirmed`, `Preparing`, `Out for Delivery`, `Delivered`, `Cancelled`.",
    "Write the allowed moves as a map in code: Pending → Confirmed → Preparing → Out for Delivery → Delivered, and Pending or Confirmed → Cancelled.",
    "Add `statusHistory: [{ status, at }]` so the tracking page can show when each step happened.",
  ]),
  "Order status endpoints: GET, and PATCH for authorised users": g("Admins can move orders through the stages, and customers can read their order's status.", [
    "`GET /api/orders/:orderId/status` (order owner or admin): return `{ status, statusHistory }`.",
    "`PATCH /api/orders/:orderId/status` with `{ status }`, protected with `requireRole(\"admin\")`. Reject moves the map doesn't allow (400).",
    "Add an entry to `statusHistory` on every change.",
    "Test every allowed and every blocked move.",
  ]),
  "Review model (user, restaurant, order, rating, comment)": g("Reviews save, and each order can only be reviewed once.", [
    "Create `src/models/Review.ts` with `userId`, `restaurantId`, `orderId` (**unique**: one review per order), `rating` (whole number 1–5), `comment` (up to 500 characters) and `{ timestamps: true }`.",
    "Add an index on `restaurantId` for listing a restaurant's reviews.",
  ]),
  "Review endpoints: delivered orders only, no duplicates": g("Only delivered orders can be reviewed, once each, and restaurant reviews come with an average.", [
    "`POST /api/reviews` with `{ orderId, rating, comment }` (logged in).",
    "Check the order belongs to the user (403 if not) and its status is `Delivered` (400 if not). Return 409 if it has already been reviewed.",
    "Take `restaurantId` from the order, not from the request body.",
    "`GET /api/restaurants/:restaurantId/reviews`: the reviews (with the reviewer's first name), plus `averageRating` and `count`.",
  ]),
  "Order-tracking page with the current status": g("Customers can follow their order's progress.", [
    "A protected `/orders/:id/track` page that loads the order status.",
    "Show a step timeline: finished steps in green with their times, the current step highlighted, later steps grey. Show `Cancelled` clearly.",
    "Show the delivery details too: address, phone, the restaurant and its estimated delivery time.",
    "Refresh the status every 15–30 seconds, or add a **Refresh** button.",
  ]),
  "Rating and review form for completed orders": g("Customers can rate and review a delivered order.", [
    "On a delivered order, show 1–5 star buttons (each with a label like “4 stars” for screen readers) and a comment box.",
    "Submit to `POST /api/reviews`. Show errors such as “already reviewed”, and a thank-you message after.",
  ]),
  "Reviews and rating summary on restaurant pages": g("Every restaurant page shows its rating and reviews.", [
    "Build a reviews component for Joseph's restaurant details page: average stars, number of reviews and the latest reviews.",
    "Show “No reviews yet” when there are none.",
  ]),
  "Admin page to move orders through the delivery stages": g("Logged in as admin, you can move an order from Pending to Delivered, and the customer's tracking page follows.", [
    "A `/admin/orders` page that only admins can open: wrap it in Roland's `ProtectedRoute` and also check `user.role === \"admin\"` (the API checks again with `requireRole`).",
    "List recent orders (add `GET /api/orders` for admins, newest first) with reference, customer, total and status.",
    "Each order gets a button for its next allowed step (e.g. **Confirm**, **Start preparing**, **Out for delivery**, **Delivered**) and **Cancel** while allowed. Each calls `PATCH /api/orders/:orderId/status`.",
    "Use it in the demo: place an order as a customer, move it to Delivered as admin, then leave a review as the customer.",
  ]),
  "Test reviews and status changes with valid and invalid inputs": testing("order status and reviews"),
  "Loading, empty and error states for tracking and reviews": states("order tracking and reviews"),
  "Document the delivery and review endpoints": documentEndpoints("delivery and review"),
  "Full API docs: method, path, body, response, auth": g("One complete, checked API document is in the backend repo and linked from both READMEs.", [
    "Collect every member's endpoint section.",
    "Combine them into one `API.md`, grouped by module: Auth & profiles, Restaurants, Menus, Cart & orders, Delivery & reviews.",
    "Use the same format everywhere: method, path, login needed, body, response, errors.",
    "Start with the base URL, how to send the token, the response format and the status codes.",
    "Check every endpoint against the live backend, then link `API.md` from both READMEs.",
  ]),

  /* ---- Marcia: menus & food availability ---- */
  "Agree restaurant IDs with Joseph, and menu-item fields with Wendy": agree("how menu items point to restaurants (`restaurantId`) with Joseph, and the menu-item fields the cart reads (id, name, price, isAvailable) with Wendy"),
  "Collect real menus and prices from eateries around Legon": g("The shared sheet has real menus ready to load into the database.", [
    "Visit, call or check the social pages of eateries around Legon. Note each dish, its price in GH₵, its category and whether it's usually available.",
    "Use one shared Google Sheet with columns that match the MenuItem model.",
    "Take food photos, or get permission to use the eatery's photos.",
    "Aim for 5–10 items for each of at least 10 restaurants (the ones Joseph is adding).",
  ]),
  "Figma wireframes from the styling meeting (bonus)": g("Wireframes for every page are shared with the team (bonus mark).", [
    "In Figma create frames for phone (390×844) and desktop (1440×900).",
    "Wireframe each page from the hub's **Page designs**: Home, Restaurants, Menu, Cart & checkout, Order tracking, Log in.",
    "Apply the styling agreed at the meeting: colours, fonts, spacing, buttons and cards as reusable components.",
    "Share the Figma link with view access and post it as an announcement on the hub.",
  ]),
  "MenuItem model (restaurant, name, description, category, price, image, available)": g("Menu items save, linked to their restaurant.", [
    "Create `src/models/MenuItem.ts` with `restaurantId` (ObjectId, ref `Restaurant`, required, indexed), `name`, `description`, `category` (enum, e.g. `rice-meals`, `sides`, `drinks`, `snacks`), `price` (number, min 0), `imageUrl`, `isAvailable` (default true) and `{ timestamps: true }`.",
    "Add a TypeScript interface `IMenuItem`.",
  ]),
  "Menu endpoint per restaurant, with category and availability filters": g("Each restaurant's menu comes back with working filters.", [
    "`GET /api/restaurants/:restaurantId/menu?category=&available=true`.",
    "Return 404 if the restaurant doesn't exist. Build the filter only from the parameters sent.",
    "`GET /api/menu-items/:itemId` for one item (Wendy's cart uses it).",
    "Sort by category, then name.",
  ]),
  "Availability update endpoint for authorised users": g("Only authorised users can switch an item between available and unavailable.", [
    "`PATCH /api/menu-items/:itemId/availability` with `{ isAvailable: true | false }`.",
    "Protect it with Roland's auth middleware and `requireRole(\"admin\")` (or restaurant owner, if that's in scope).",
    "Validate the body, return 404 for unknown items, and return the updated item.",
  ]),
  "Validate prices and that items belong to the restaurant": g("Bad prices and items from the wrong restaurant are rejected.", [
    "A price must be a positive number with at most 2 decimal places.",
    "When creating or changing an item, check `restaurantId` points to a real restaurant.",
    "When an item is changed through a restaurant's route, check it belongs to that restaurant (403 or 404 if not).",
  ]),
  "Menu page for each restaurant": g("Each restaurant shows its real menu.", [
    "On the restaurant details page (or `/restaurants/:id/menu`), load the menu from your API.",
    "Group the items by category under headings.",
    "Leave the **+ Add** button spot for Wendy's add-to-cart.",
  ]),
  "Food item cards with image, description and price": g("Food cards look consistent on every screen size.", [
    "Build `MenuItemCard`: image, name, short description and price formatted like `GH₵20.00`.",
    "Keep the sizes consistent and show a placeholder image when one is missing.",
  ]),
  "Available / Unavailable labels and category filters": g("Users can filter by category and can clearly see what's available.", [
    "A badge on each card: green “Available” or grey “Unavailable”. Turn off **+ Add** when unavailable.",
    "Category chips (All, Rice meals, Sides, Drinks, Snacks) that filter the menu.",
    "Optionally an “Available only” toggle.",
  ]),
  "Seed the menu items for every restaurant": g("`npm run seed:menu` loads the real menus, and every restaurant page shows food.", [
    "Turn the shared menu sheet into `src/data/menus.ts` (or a JSON file): restaurant name, dish, description, category, price, image and availability.",
    "Write `src/seedMenu.ts`: find each restaurant by name (Joseph's seed runs first), delete its old menu items, and insert the new ones with its `restaurantId`. Stop with a clear message if a restaurant isn't found.",
    "Add `\"seed:menu\": \"tsx src/seedMenu.ts\"` to `package.json`, run it, and open a few restaurants to check their menus.",
    "Run it on the live database too after the backend is deployed, so the live app has real menus.",
  ]),
  "Test menus with valid and invalid inputs": testing("menus and availability"),
  "Check phone, tablet and desktop against the designs": g("Every page matches the agreed designs at every size.", [
    "Open the Figma designs next to the app.",
    "Check each page at 375 px, 768 px and 1280 px wide in dev tools: colours, fonts, spacing and components should match.",
    "List the differences, fix your own, and send the rest to the page's owner.",
  ]),
  "Document the menu endpoints": documentEndpoints("menu"),
  "Add screenshots to the READMEs": g("Both READMEs show the main screens.", [
    "Take clean screenshots of each main page at desktop and phone widths (dev tools device mode).",
    "Save them in `docs/screenshots/` with clear names, e.g. `menu-phone.png`.",
    "Add them to the README: `![Menu page](docs/screenshots/menu-phone.png)` with a short caption.",
  ]),
};

const FALLBACK = g("The task is finished, tested and pushed.", [
  "Re-read the task and agree the details with any teammate it affects.",
  "Build it on your feature branch in small commits.",
  "Test the normal case and the error cases.",
  "Push and include it in your next pull request.",
]);

export function guideFor(text: string): Guide {
  return GUIDES[text] ?? FALLBACK;
}
export const hasGuide = (text: string) => text in GUIDES;

/* ---------------------------------------------------------------- milestones */

export interface MilestoneGuide extends Guide { goal: string }

export const MILESTONE_GUIDES: MilestoneGuide[] = [
  {
    goal: "Everyone agrees what we're building, and both projects run on everyone's computer.",
    steps: [
      "At the styling meeting, agree the colours, fonts and component names. Post them as an announcement on the hub.",
      "Each module owner writes their API contract (endpoints, fields, statuses) and agrees it with the teammates they depend on.",
      "Roland sets up the backend repo and Atlas; Joseph sets up the frontend repo with routing. Both push to main.",
      "Everyone clones both repos, runs them, and links their Git email to GitHub.",
      "Everyone creates their branch `feat/<module>-<your-name>` in both repos (e.g. `feat/cart-orders-wendy`).",
      "Everyone agrees the team rule: make every commit yourself, from your own GitHub account. No Claude, Copilot or other AI tool commits, pushes, opens or merges PRs for anyone.",
    ],
    doneWhen: "Every M1 task is ticked on the roadmap.",
  },
  {
    goal: "Each module works on its own, frontend and backend, with sample data.",
    steps: [
      "Build your models and endpoints first, and test them with Thunder Client or Postman.",
      "Build your pages using sample data or your real endpoints.",
      "Commit small and often in both repos (aim for 4+ real commits in this phase). Make every commit yourself: no AI tool commits for you.",
      "Put `Done: <task code>` in each PR description for the tasks it finishes. The hub ticks them when the PR is merged.",
      "Load the data: Joseph seeds the restaurants, then Marcia seeds the menus, and Roland seeds the admin account.",
      "Open PR #1 (backend) and ask a teammate to review it.",
      "Use the hub's Chat or a meeting if you're blocked. Don't wait until the deadline.",
    ],
    doneWhen: "Every M2 task is ticked and each module works on its own.",
  },
  {
    goal: "The whole customer journey works on main.",
    steps: [
      "Review and merge open PRs into main (never your own), frontend and backend.",
      "Connect your pages to the real API and remove the sample data.",
      "Hold a meeting and walk through the journey together: sign up → restaurants → menu → add to cart → checkout → my orders → track. Then, as admin, move the order to Delivered, and as the customer leave a review. Note what breaks and fix it.",
      "Open PR #2 (frontend) and merge your first teammate PR.",
    ],
    doneWhen: "Every M3 task is ticked and the full journey works on main.",
  },
  {
    goal: "Everything is tested with good and bad inputs, and looks right on every screen size.",
    steps: [
      "Test your module with valid and invalid inputs and keep a test log.",
      "Add loading, empty and error states to your pages.",
      "Check phone, tablet and desktop.",
      "Review and merge your second teammate PR.",
    ],
    doneWhen: "Everyone has opened 2 PRs and merged 2 teammate PRs, and there are no known bugs in the journey.",
  },
  {
    goal: "Both apps are online and fully documented.",
    steps: [
      "Roland deploys the backend to Render; Joseph deploys the frontend to Vercel or Netlify.",
      "Run the restaurant, menu and admin seeds on the live database, then test the whole journey on the live links.",
      "Everyone documents their endpoints; Anobea combines them into the API docs. Finish both READMEs with setup steps, environment variables and screenshots.",
      "Final checks: no `.env` committed, Atlas allows `0.0.0.0/0`, every item on the Requirements page ticked.",
    ],
    doneWhen: "Both apps are live and every requirement is ticked.",
  },
  {
    goal: "Everyone presents their part and hands in their reflection.",
    steps: [
      "Write and upload your handwritten reflection to LabClassroom.",
      "Prepare your slides and demo, and rehearse with the team in a meeting.",
      "Wake the backend before presenting, then present your contribution.",
    ],
    doneWhen: "Everyone has presented and uploaded their reflection.",
  },
];
