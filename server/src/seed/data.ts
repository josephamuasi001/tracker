/*
 * Data for Choply Team Hub.
 * V and END are copied verbatim from the <script> in choply-hub-reference.html.
 * M, PH, MILES, REQS, MODELS and GT were updated on 2026-12-02 for the five-module food delivery plan
 * (every member works full stack on one feature, makes 8+ commits, and reviews and merges 2+ teammates' PRs):
 *   Restaurant discovery: Joseph · Auth & user profiles: Roland · Menus & availability: Marcia
 *   Cart, checkout & ordering: Wendy · Delivery, ratings & reviews: Gladys Anobea
 */

export interface StudyItem { t: string; m: string; u: string; why?: string; search?: boolean }
export type Check = [number, string];
export interface MemberData {
  id: string; name: string; init: string; sid: string; role: string; lead?: boolean; github?: string;
  feature: string; models: string[]; branches: string[]; tasks: string[];
  study: StudyItem[]; checks: Check[];
}

const S = (q: string) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
export const V: Record<string, StudyItem> = {
  react:{t:"React Course – Beginner's Tutorial for React",m:"freeCodeCamp · 11 h 55 min",u:"https://www.youtube.com/watch?v=bMknfKXIFA8"},
  reactts:{t:"React & TypeScript – Course for Beginners",m:"freeCodeCamp · 1 h 33 min",u:"https://www.youtube.com/watch?v=FJDVKeh7RJI"},
  ts:{t:"Learn TypeScript – Full Course for Beginners",m:"freeCodeCamp · 2 h 6 min",u:"https://www.youtube.com/watch?v=SpwzRDUQ1GI"},
  mern:{t:"MERN Stack Course (MongoDB, Express, React, Node)",m:"freeCodeCamp · 2 h 43 min",u:"https://www.youtube.com/watch?v=mrHNSanmqQ4"},
  node:{t:"Node.js and Express.js – Full Course",m:"freeCodeCamp",u:"https://www.youtube.com/watch?v=Oe421EPjeBE"},
  fullstack:{t:"Full Stack Web Development for Beginners (Node, Express, MongoDB)",m:"freeCodeCamp · 7 h 29 min",u:"https://www.youtube.com/watch?v=nu_pCVPKzTk"},
  git:{t:"Git and GitHub for Beginners – Crash Course",m:"freeCodeCamp · 1 h 8 min",u:"https://www.youtube.com/watch?v=RGOj5yH7evk"},
  figma:{t:"Introduction to Figma – Free Course",m:"Envato Tuts+ · 1 h 50 min",u:"https://www.youtube.com/watch?v=g6rQFP9zCAM"},
  whatfigma:{t:"What is Figma? (short intro)",m:"Quick overview",u:"https://www.youtube.com/watch?v=_d8GG2QZYAM"}
};
/**
 * Fixed videos for each study topic, picked from YouTube's results for the topic and checked on
 * 2026-12-02: each video exists, may be embedded, and has this length (used to verify watch time).
 */
const FIXED: Record<string, Omit<StudyItem, "why">> = {
  "React Context and useReducer for a shopping cart": {t:"React Shopping Cart Tutorial | Context API with useReducer Hook in React JS",m:"RoadsideCoder · 1 h 18 min",u:"https://www.youtube.com/watch?v=HptuMAUaNGk"},
  "Mongoose embedded documents vs references": {t:"Data Modeling for Beginners in MongoDB | Core Principles, Relationships, Referencing vs. Embedding",m:"MongoDB for Developers · 5 min",u:"https://www.youtube.com/watch?v=TmI8LVWIB9I"},
  "Order API with Express: totals on the server": {t:"Node.js E-Commerce App REST API with MongoDB | Shopping API with Stripe & JWT",m:"Lama Dev · 2 h 7 min",u:"https://www.youtube.com/watch?v=rMiRZ1iRC0A"},
  "Reviewing and merging a pull request on GitHub": {t:"How to Review a Pull Request in GitHub the RIGHT Way",m:"CoderDave · 4 min",u:"https://www.youtube.com/watch?v=lSnbOtw4izI"},
  "Search and filter API with Express and MongoDB": {t:"Implement Search, Sort, Filter and Pagination Rest API With Node JS | Express | MongoDB",m:"CyberWolves · 13 min",u:"https://www.youtube.com/watch?v=0T4GsMYnVN4"},
  "React Router for beginners": {t:"Learn React Router v6 In 45 Minutes",m:"Web Dev Simplified · 46 min",u:"https://www.youtube.com/watch?v=Ul3y1LXxzdU"},
  "Tailwind CSS for beginners": {t:"Tailwind CSS v4 Full Course 2026 | Master Tailwind in One Hour",m:"JavaScript Mastery · 54 min",u:"https://www.youtube.com/watch?v=6biMWgD6_JY"},
  "JWT authentication with Express": {t:"Learn The MERN Stack - JWT Authentication",m:"Traversy Media · 52 min",u:"https://www.youtube.com/watch?v=enopDSs3DRw"},
  "Hashing passwords with bcrypt": {t:"Hashing Passwords in Node and Express using bcrypt",m:"Sam Meech-Ward · 18 min",u:"https://www.youtube.com/watch?v=AzA_LTDoFqY"},
  "Protected routes and auth context in React": {t:"React Protected Routes | Role-Based Authorization | React Router v6",m:"Dave Gray · 31 min",u:"https://www.youtube.com/watch?v=oUZjO00NkhY"},
  "Deploy an Express API to Render": {t:"Deploy MERN Stack app using Render, Vercel and mongoDB Atlas",m:"Code With Arjun · 18 min",u:"https://www.youtube.com/watch?v=uGH7M2NEu3Q"},
  "Role-based authorization in Express": {t:"How to Authorize User Roles and Permissions | Node.js & Express Authorization Tutorial",m:"Dave Gray · 29 min",u:"https://www.youtube.com/watch?v=fUWkVxCv4IQ"},
  "Order status tracking with MERN": {t:"Delivery Tracking MERN Project",m:"Geeky Shows · 19 min",u:"https://www.youtube.com/watch?v=KCQCcReXgwU"},
  "Star rating component in React": {t:"How to Make a Star Rating Component in React",m:"Eric Murphy · 16 min",u:"https://www.youtube.com/watch?v=eDw46GYAIDQ"},
  "Writing REST API documentation": {t:"How to Create API Documentation in Postman (Step-by-Step Guide)",m:"Postman · 9 min",u:"https://www.youtube.com/watch?v=XNVo9WkCoak"},
  "Mongoose references and populate": {t:"Populating Queries with Mongoose | Creating a REST API with Node.js",m:"Academind · 3 min",u:"https://www.youtube.com/watch?v=3p0wmR973Fw"},
  "Filtering with query params in Express": {t:"#74 Filtering | Using MongoDB with Express| A Complete NODE JS Course",m:"procademy · 14 min",u:"https://www.youtube.com/watch?v=CLUd0ptHYTU"},
  "Tailwind CSS cards and badges": {t:"Tailwind CSS v4 Full Course 2026 | Master Tailwind in One Hour",m:"JavaScript Mastery · 54 min",u:"https://www.youtube.com/watch?v=6biMWgD6_JY"},
};
/** A study topic plays its fixed video; it falls back to a YouTube search only if none is set. */
const s = (t: string, q: string, why: string): StudyItem => FIXED[t] ? { ...FIXED[t], why } : ({t,m:why,u:S(q),search:true});
const v = (k: string, why: string): StudyItem => Object.assign({},V[k],{why});
const GITLINK = "Link your Git email to your GitHub account";
const REVIEWVID = s("Reviewing and merging a pull request on GitHub","how to review and merge a pull request on github","You must review and merge 2 teammates' PRs");
export const END: Check[] = [[6,"Write and upload your handwritten reflection"],[6,"Prepare your part of the presentation"],[6,"Present your contribution in Week 11 or 12"]];

export const M: MemberData[] = [
 {id:"wendy",name:"Wendy Afi Adeti",init:"WA",sid:"22392509",github:"Afi-1",role:"Group Leader · Cart, Checkout & Ordering",lead:true,
  feature:"Cart, checkout and ordering",models:["Cart","Order"],branches:["feat/cart-orders-wendy (backend repo)","feat/cart-orders-wendy (frontend repo)"],
  tasks:["Accepts the assignment on LabClassroom as group leader","Runs meetings and keeps the team on each milestone","Builds the Cart and Order models","Builds the cart and order API: add, update and remove items, totals worked out on the server, place an order, order history","Builds add-to-cart, the Cart, Checkout, Order confirmation and My orders pages","Decides the one-restaurant cart rule and runs the full journey end to end before the deadline"],
  study:[v("react","Components, state and effects for the cart"),s("React Context and useReducer for a shopping cart","react context usereducer shopping cart tutorial","Keep the cart in one place"),v("mern","Connecting React pages to your Express API"),s("Mongoose embedded documents vs references","mongoose embedded documents vs references","Cart items and order snapshots"),s("Order API with Express: totals on the server","node express ecommerce order api tutorial","Place orders safely"),REVIEWVID],
  checks:[[1,"Accept the LabClassroom assignment"],[1,"Set up the task board and WhatsApp group"],[1,GITLINK],[1,"Agree menu-item fields with Marcia, and order IDs and statuses with Anobea"],[1,"Agree with Joseph that the delivery fee comes from the restaurant"],
    [2,"Cart model (user, items with menu item and quantity)"],[2,"Order model (items snapshot, address, phone, subtotal, delivery fee, total, status)"],[2,"Cart endpoints: view, add, update and remove items"],[2,"Place-order endpoint: check availability and prices, total on the server, clear the cart"],[2,"Order history and order details endpoints"],[2,"One restaurant per cart: adding food from a second restaurant asks to start a new cart"],[2,"Open PR #1 (backend) for review"],
    [3,"Add-to-cart button on menu items"],[3,"Cart page: quantities, unit prices, subtotal, remove"],[3,"Checkout page: delivery address and phone"],[3,"Order confirmation page with reference and summary"],[3,"My orders page (order history)"],[3,"Run the full journey end to end with the team: sign up to review"],[3,"Open PR #2 (frontend)"],[3,"Review and merge a teammate's PR (1 of 2)"],
    [4,"Test cart and checkout with valid and invalid inputs"],[4,"Loading, empty and error states for cart and checkout"],[4,"Review and merge a teammate's PR (2 of 2)"],
    [5,"Run the full journey again on the live links before the deadline"],[5,"Document the cart and order endpoints"],[5,"Check no .env file is committed in either repo"],...END]},
 {id:"joseph",name:"Joseph Amuasi",init:"JA",sid:"22398083",github:"josephamuasi001",role:"Restaurant Discovery",
  feature:"Restaurant discovery: browse, search and open restaurants around Legon",models:["Restaurant"],branches:["feat/restaurant-discovery-joseph (backend repo)","feat/restaurant-discovery-joseph (frontend repo)"],
  tasks:["Sets up the React + TypeScript + Tailwind app (Vite), routing and layout","Builds the Restaurant model and the list and detail API with search and filters","Seeds sample restaurants around Legon","Builds the Home page (search, cuisine buttons, Open now near you, Under GH₵30), the restaurant listing page, restaurant cards and the restaurant details page","Builds the shared API helper every page uses to call the backend","Deploys the frontend and writes the frontend README"],
  study:[v("react","Components, state, effects, routing"),v("reactts","Typing props and state in React"),s("Search and filter API with Express and MongoDB","express mongodb search filter query params tutorial","Search by name, filter by cuisine and area"),s("React Router for beginners","react router tutorial for beginners","Listing and details pages"),s("Tailwind CSS for beginners","tailwind css tutorial for beginners","Restaurant cards and responsive grids"),REVIEWVID],
  checks:[[1,"Scaffold the frontend: Vite + React + TypeScript + Tailwind"],[1,"Routing, navbar and footer"],[1,"Shared API helper for everyone: base URL from VITE_API_URL, sends the login token"],[1,GITLINK],[1,"Agree restaurant IDs and the restaurant–menu link with Marcia"],
    [2,"Restaurant model (name, description, address, area, cuisine, image, opening hours, active)"],[2,"Delivery fee, delivery time and price level on each restaurant (fee agreed with Wendy)"],[2,"List and detail endpoints with search and filters"],[2,"Home endpoint: open now in your area, and restaurants with dishes under GH₵30"],[2,"Seed sample restaurants around Legon"],[2,"Open PR #1 (backend) for review"],
    [3,"Home page: search, cuisine buttons, Open now near you, Under GH₵30"],[3,"Restaurant listing page with restaurant cards"],[3,"Search by name and filter by cuisine or area"],[3,"Price filter and delivery fee and time on restaurant cards"],[3,"Restaurant details page: address, description, hours, open now"],[3,"Open PR #2 (frontend)"],[3,"Review and merge a teammate's PR (1 of 2)"],
    [4,"Make every page responsive"],[4,"Loading, empty and error states for restaurants"],[4,"Review and merge a teammate's PR (2 of 2)"],
    [5,"Deploy the frontend to Vercel or Netlify"],[5,"Frontend README: setup steps and env variables"],[5,"Document the restaurant endpoints"],...END]},
 {id:"roland",name:"Roland Yeboah Tenkorang",init:"RY",sid:"22307097",github:"Rolie-CODE",role:"Authentication & User Profiles",
  feature:"Accounts: register, log in, profile and log out",models:["User"],branches:["feat/auth-profiles-roland (backend repo)","feat/auth-profiles-roland (frontend repo)"],
  tasks:["Sets up the Express + TypeScript backend and the MongoDB Atlas cluster","Builds the User model and the register and login API (bcrypt + JWT)","Sets up CORS for the live frontend, and shares the login token with every page through an auth context","Builds the auth middleware (with an admin role), a seeded admin account and the profile API (view and edit your details)","Builds the Registration, Login and Profile pages, log out and protected routes","Deploys the backend to Render and writes the backend README"],
  study:[v("node","Express routes, middleware, MongoDB"),s("JWT authentication with Express","mern stack jwt authentication tutorial","Register, log in, protect routes"),s("Hashing passwords with bcrypt","bcrypt password hashing node js tutorial","Store passwords safely"),s("Protected routes and auth context in React","react protected routes authentication context tutorial","Log in, log out, guard pages"),s("Deploy an Express API to Render","deploy express api render mongodb atlas","Get the backend live"),REVIEWVID],
  checks:[[1,"Scaffold the backend: Express + TypeScript"],[1,"Create the Atlas cluster and allow 0.0.0.0/0"],[1,".env file plus .gitignore (never commit .env)"],[1,"CORS: allow the local and live frontend addresses"],[1,GITLINK],[1,"Share the auth method and protected-route approach with the team"],
    [2,"User model (name, email, phone, hashed password, role)"],[2,"Register and login endpoints (bcrypt + JWT)"],[2,"Auth middleware that protects routes"],[2,"Seed an admin account for order status and menu availability"],[2,"Profile endpoints: GET and PATCH /api/users/me"],[2,"Open PR #1 (backend) for review"],
    [3,"Registration page (name, email, phone, password)"],[3,"Login page (email or phone, and password)"],[3,"Profile page to view and edit your details"],[3,"Log out and protected routes in React"],[3,"Keep the login token and share the user with every page (AuthContext)"],[3,"Open PR #2 (frontend)"],[3,"Review and merge a teammate's PR (1 of 2)"],
    [4,"Test auth with valid and invalid inputs"],[4,"Input validation and consistent error responses"],[4,"Review and merge a teammate's PR (2 of 2)"],
    [5,"Deploy the backend to Render"],[5,"Backend README: setup steps and env variables"],[5,"Document the auth and profile endpoints"],[6,"Wake the backend a few minutes before presenting"],...END]},
 {id:"gladys",name:"Gladys Anobea Antwi",init:"GA",sid:"22376230",github:"anobea",role:"Delivery Management, Ratings & Reviews",
  feature:"Order tracking after checkout, plus ratings and reviews",models:["Review"],branches:["feat/delivery-reviews-anobea (backend repo)","feat/delivery-reviews-anobea (frontend repo)"],
  tasks:["Builds delivery status on orders: Pending, Confirmed, Preparing, Out for Delivery, Delivered, Cancelled","Builds the order-status API (updates restricted to authorised users)","Builds the Review model and API: only delivered orders, one review per order, and edit or delete your own review","Builds the order-tracking page, the rating and review form, reviews on restaurant pages, and a small admin page to update order status","Compiles the full API documentation"],
  study:[v("fullstack","Builds a movie-review API, close to ours"),s("Role-based authorization in Express","express role based authorization middleware tutorial","Only admins change order status"),s("Order status tracking with MERN","mern order tracking status tutorial","Order status stages"),s("Star rating component in React","react star rating component tutorial","The rating form"),s("Writing REST API documentation","how to write rest api documentation","The API docs we submit"),REVIEWVID],
  checks:[[1,"Agree order IDs and status values with Wendy"],[1,GITLINK],[1,"Clone both repos and run them"],
    [2,"Delivery status on orders (Pending → Delivered or Cancelled)"],[2,"Order status endpoints: GET, and PATCH for authorised users"],[2,"Review model (user, restaurant, order, rating, comment)"],[2,"Review endpoints: delivered orders only, no duplicates"],[2,"Edit and delete your own review (PATCH and DELETE /api/reviews/:id)"],[2,"Open PR #1 (backend) for review"],
    [3,"Order-tracking page with the current status"],[3,"Rating and review form for completed orders"],[3,"Reviews and rating summary on restaurant pages"],[3,"Edit and delete buttons on your own reviews"],[3,"Admin page to move orders through the delivery stages"],[3,"Open PR #2 (frontend)"],[3,"Review and merge a teammate's PR (1 of 2)"],
    [4,"Test reviews and status changes with valid and invalid inputs"],[4,"Loading, empty and error states for tracking and reviews"],[4,"Review and merge a teammate's PR (2 of 2)"],
    [5,"Document the delivery and review endpoints"],[5,"Full API docs: method, path, body, response, auth"],...END]},
 {id:"marcia",name:"Marcia Salifu",init:"MS",sid:"22306513",github:"MCSalifu",role:"Restaurant Menus & Food Availability",
  feature:"Menus: food items, prices, categories and availability",models:["MenuItem"],branches:["feat/menu-availability-marcia (backend repo)","feat/menu-availability-marcia (frontend repo)"],
  tasks:["Builds the MenuItem model, linked to its restaurant","Builds the menu API with category and availability filters, and availability updates for authorised users","Builds the menu page, food item cards, Available / Unavailable labels and category filters, and an admin screen to switch items on or off","Collects real menus and prices from eateries around Legon and seeds them into the database","Leads the Figma design (a bonus mark) agreed at the styling meeting"],
  study:[v("whatfigma","Start here if Figma is new"),v("figma","Frames, components and prototypes"),s("Mongoose references and populate","mongoose populate ref tutorial","Link menu items to restaurants"),s("Filtering with query params in Express","express query parameters filter mongodb tutorial","Category and availability filters"),s("Tailwind CSS cards and badges","tailwind css card component tutorial","Food cards and Available labels"),REVIEWVID],
  checks:[[1,"Agree restaurant IDs with Joseph, and menu-item fields with Wendy"],[1,GITLINK],[1,"Collect real menus and prices from eateries around Legon"],[1,"Figma wireframes from the styling meeting (bonus)"],
    [2,"MenuItem model (restaurant, name, description, category, price, image, available)"],[2,"Menu endpoint per restaurant, with category and availability filters"],[2,"Availability update endpoint for authorised users"],[2,"Validate prices and that items belong to the restaurant"],[2,"Seed the menu items for every restaurant"],[2,"Open PR #1 (backend) for review"],
    [3,"Menu page for each restaurant"],[3,"Food item cards with image, description and price"],[3,"Available / Unavailable labels and category filters"],[3,"Admin screen to switch menu items Available / Unavailable"],[3,"Open PR #2 (frontend)"],[3,"Review and merge a teammate's PR (1 of 2)"],
    [4,"Test menus with valid and invalid inputs"],[4,"Check phone, tablet and desktop against the designs"],[4,"Review and merge a teammate's PR (2 of 2)"],
    [5,"Document the menu endpoints"],[5,"Add screenshots to the READMEs"],...END]}
];
export const PH = ["Planning & setup","Module development","Integration","Testing & refinement","Deploy & document","Present"];
export const MILES: [string, string][] = [
  ["Planned & set up","Roles, pages, fields and API contracts agreed; repos, React app, Express API and Atlas ready; everyone's Git linked"],
  ["Modules built","Each module's models, endpoints and pages work with sample data"],
  ["Integrated","The full journey works: sign up, find a restaurant, menu, cart, order, track, review"],
  ["Tested & responsive","Valid and invalid inputs tested on phone, tablet and desktop; everyone has merged 2 PRs"],
  ["Live & documented","Frontend and backend online; READMEs and API docs done"],
  ["Presented","Reflections uploaded; everyone presents their part"]
];
export const REQS: [string, string][] = [
  ["crud","Full CRUD in the app: cart items (create, read, update, delete), reviews (write, edit, delete), plus orders and the admin availability switch for menu items"],["auth","Authentication: register, log in, log out"],["models","At least 5 models, each with real data"],["resp","Clean UI on phone, tablet and desktop"],
  ["live-fe","Frontend live (Vercel or Netlify)"],["live-be","Backend live (Render)"],["readme-fe","README in the frontend repo, with env variables"],["readme-be","README in the backend repo, with env variables"],
  ["api","API docs: method, path, request body, response, auth needed"],["env","No .env file committed; secrets in environment variables"],["atlas","Atlas Network Access allows 0.0.0.0/0"],["figma","Figma design (bonus)"]
];
export const MODELS: [string, string, string][] = [["User","Accounts: name, email, phone, hashed password, role","roland"],["Restaurant","Name, description, address, area, cuisine, image, opening hours, delivery fee and time, price level","joseph"],["MenuItem","Dish, category, price and availability for a restaurant","marcia"],["Cart","A user's chosen menu items and quantities","wendy"],["Order","Items snapshot, address, totals and delivery status","wendy"],["Review","Rating and comment on a delivered order","gladys"]];
export const GT = {fe:3, be:3, total:8, pro:2, prr:2};

export const CURRENT_WEEK = 6;

/** The Choply app repos the hub reads (owner/name). "-frontend" in the name counts as frontend commits. */
export const GITHUB_REPOS = [
  "DCIT323-MULTIMEDIA-AND-WEB-DESIGN-26-27/dcit323-project-g27-backend",
  "DCIT323-MULTIMEDIA-AND-WEB-DESIGN-26-27/dcit323-project-g27-frontend",
];

/** Tasks GitHub works out by itself, without a code in a PR. */
export const AUTO_TASKS = {
  link: "Link your Git email to your GitHub account",
  prBackend: "Open PR #1 (backend) for review",
  prFrontend: "Open PR #2 (frontend)",
  review1: "Review and merge a teammate's PR (1 of 2)",
  review2: "Review and merge a teammate's PR (2 of 2)",
} as const;

/** Tasks that leave no trace in the code (meetings, agreements, Figma, deploying, testing, presenting). Members tick these by hand. */
export const NON_CODE = /LabClassroom|task board|WhatsApp|^Agree|^Share the auth|Collect real menus|Figma|Create the Atlas|Clone both repos|Check no \.env|^Test |^Check phone|^Deploy|Run the full journey|Wake the backend|reflection|Prepare your part|Present your contribution/;

/**
 * Events loaded by the seed. Empty: members add events on the Meetings page.
 * (Ghana is on GMT, so 8:00 pm in Accra is "20:00Z".)
 */
export const EVENTS: { title: string; details: string; startsAt: string; durationMinutes: number; kind: "meeting" | "deadline" | "other"; online: boolean; room: string }[] = [];
