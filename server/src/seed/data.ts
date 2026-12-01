/*
 * Data for Choply Team Hub.
 * V, PH, MILES, REQS, GT and END are copied verbatim from the <script> in choply-hub-reference.html.
 * M (members) and the MODELS owners were updated on 2026-12-01 for the final roles:
 *   Frontend: Joseph, Wendy · Backend: Roland, Joseph · UI/UX & QA: Marcia, Wendy · Research & docs: Gladys
 */

export interface StudyItem { t: string; m: string; u: string; why?: string; search?: boolean }
export type Check = [number, string];
export interface MemberData {
  id: string; name: string; init: string; sid: string; role: string; lead?: boolean;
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
const s = (t: string, q: string, why: string): StudyItem => ({t,m:why,u:S(q),search:true});
const v = (k: string, why: string): StudyItem => Object.assign({},V[k],{why});
const GITLINK = "Link your Git email to your GitHub account";
export const END: Check[] = [[6,"Write and upload your handwritten reflection"],[6,"Prepare your part of the presentation"],[6,"Present your contribution in Week 11 or 12"]];

export const M: MemberData[] = [
 {id:"wendy",name:"Wendy Afi Adeti",init:"WA",sid:"22392509",role:"Group Leader · Frontend, UI/UX & QA",lead:true,
  feature:"Accounts and vendor screens: Log in, Sign up, Saved and the vendor dashboard",models:[],branches:["feat/api-tests-wendy (backend)","feat/auth-pages-wendy (frontend)"],
  tasks:["Accepts the assignment on LabClassroom as group leader","Runs meetings and keeps the team on each milestone","Builds the Login and Sign-up pages, auth context and protected routes","Builds the vendor dashboard and the Saved page with Joseph","Works with Marcia on UI/UX and tests the app on phone, tablet and desktop","Writes API tests for the auth and menu endpoints"],
  study:[v("react","Components, state, effects, routing"),v("reactts","Typing props and state in React"),s("Testing an Express API with Jest and Supertest","jest supertest express api testing tutorial","API tests for auth and menus"),v("git","Branches and pull requests"),s("Scrum for beginners","scrum for beginners explained","Run weekly check-ins")],
  checks:[[1,"Accept the LabClassroom assignment"],[1,"Set up the task board and WhatsApp group"],[1,GITLINK],[1,"Clone both repos and run them"],[2,"Set up Jest + Supertest in the backend repo"],[2,"API tests for register, login and logout"],[2,"Open PR #1 (backend) for review"],[3,"Login and Sign-up pages"],[3,"Auth context and protected routes in React"],[3,"Vendor dashboard: add, edit, delete menu items"],[3,"Review and merge a teammate's PR"],[4,"Saved page and heart button"],[4,"Test on phone, tablet and desktop"],[4,"Share the bug list with the team"],[4,"Open PR #2 (frontend)"],[5,"API tests for the menu endpoints"],[5,"Check no .env file is committed in either repo"],...END]},
 {id:"joseph",name:"Joseph Amuasi",init:"JA",sid:"22398083",role:"Frontend & Backend · Eateries",
  feature:"Browsing eateries: Home, Explore and Eatery pages, plus their API",models:["Eatery","Category","Favorite"],branches:["feat/eateries-joseph (backend)","feat/explore-joseph (frontend)"],
  tasks:["Sets up the React + TypeScript + Tailwind app (Vite), routing and layout","Builds the Eatery, Category and Favorite models and their CRUD APIs","Builds Home, Explore (search and filters) and the Eatery page","Deploys the frontend and writes the frontend README"],
  study:[v("react","Components, state, effects, routing"),v("reactts","Typing props and state in React"),v("node","Express routes, middleware, MongoDB"),s("Tailwind CSS for beginners","tailwind css tutorial for beginners","Styling every page"),v("git","Branches and pull requests")],
  checks:[[1,"Scaffold the frontend: Vite + React + TypeScript + Tailwind"],[1,"Routing, navbar and footer"],[1,GITLINK],[2,"Eatery model (name, location, hours, phone, category, price range, images)"],[2,"Category and Favorite models"],[2,"Eatery CRUD endpoints"],[2,"Open PR #1 (backend) for review"],[3,"Category and Favorite endpoints"],[3,"Home page"],[3,"Explore page with search and filters"],[3,"Eatery page connected to the API"],[3,"Review and merge a teammate's PR"],[4,"Make every page responsive"],[4,"Open PR #2 (frontend)"],[5,"Deploy the frontend to Vercel or Netlify"],[5,"Frontend README: setup steps and env variables"],[5,"Document the eatery, category and favourite endpoints"],...END]},
 {id:"roland",name:"Roland Yeboah Tenkorang",init:"RY",sid:"22307097",role:"Backend Lead · Auth, Menus & Deployment",
  feature:"The API core: accounts, menus and reviews",models:["User","MenuItem","Review"],branches:["feat/auth-menu-roland (backend)","feat/api-client-roland (frontend)"],
  tasks:["Sets up the Express + TypeScript backend and the MongoDB Atlas cluster","Builds the User model and register, login and logout API (JWT + bcrypt)","Builds the MenuItem and Review models and their CRUD APIs","Builds the frontend API client and auth token handling","Deploys the backend to Render and writes the backend README"],
  study:[v("node","Express routes, middleware, MongoDB"),s("JWT authentication with Express","mern stack jwt authentication tutorial","Register, log in and log out"),v("ts","TypeScript basics"),s("Mongoose with TypeScript","mongoose typescript express tutorial","Typed models and schemas"),s("Deploy an Express API to Render","deploy express api render mongodb atlas","Get the backend live")],
  checks:[[1,"Scaffold the backend: Express + TypeScript"],[1,"Create the Atlas cluster and allow 0.0.0.0/0"],[1,".env file plus .gitignore (never commit .env)"],[1,GITLINK],[2,"User model (name, email, hashed password, role)"],[2,"Register, login and logout endpoints (JWT + bcrypt)"],[2,"Auth middleware that protects routes"],[2,"MenuItem model (eatery, name, price, available)"],[2,"Open PR #1 (backend) for review"],[3,"Menu item CRUD endpoints"],[3,"Review model and CRUD endpoints (author-only edit and delete)"],[3,"Only vendors and admins can change menus"],[3,"Review and merge a teammate's PR"],[4,"Frontend API client: fetch helpers and auth token handling"],[4,"Input validation and error handling"],[4,"Open PR #2 (frontend)"],[5,"Deploy the backend to Render"],[5,"Backend README: setup steps and env variables"],[5,"Document the auth, menu and review endpoints"],[6,"Wake the backend a few minutes before presenting"],...END]},
 {id:"gladys",name:"Gladys Anobea Antwi",init:"GA",sid:"22376230",role:"Research & Documentation",
  feature:"Real eatery data, the About page and the project documentation",models:[],branches:["feat/seed-data-gladys (backend)","feat/about-page-gladys (frontend)"],
  tasks:["Researches and collects real data on eateries around Legon","Writes the seed script that loads the real data into Atlas","Builds the About / Help page and adds real eatery photos and text","Compiles the full API documentation and the READMEs"],
  study:[v("mern","How the whole stack fits together"),s("MongoDB Atlas setup","mongodb atlas tutorial for beginners","Cloud database basics"),s("Seed a MongoDB database with Mongoose","mongoose seed database script node","Load the real eatery data"),v("react","Building the About page"),s("Writing REST API documentation","how to write rest api documentation","The API docs we submit")],
  checks:[[1,"Make the shared Google Sheet for eatery data"],[1,"Collect data on 20–30 eateries"],[1,GITLINK],[2,"Seed script that loads the real data"],[2,"Add the real categories to the seed data"],[2,"Open PR #1 (backend) for review"],[3,"About / Help page"],[3,"Add real eatery photos and descriptions"],[3,"Review and merge a teammate's PR"],[4,"Survey 10+ students about the app"],[4,"Open PR #2 (frontend)"],[5,"Full API docs: method, path, body, response, auth"],[5,"Add screenshots to the READMEs"],...END]},
 {id:"marcia",name:"Marcia Salifu",init:"MS",sid:"22306513",role:"UI/UX Designer & QA",
  feature:"The app's look, ratings and reviews on screen, and testing",models:[],branches:["feat/api-tests-marcia (backend)","feat/ui-components-marcia (frontend)"],
  tasks:["Designs the app in Figma (a bonus mark)","Sets up the Tailwind theme and shared UI components","Builds the star rating and reviews on the Eatery page","Writes API tests for the eatery, review and favourite endpoints","Tests the app with 10+ students with Wendy"],
  study:[v("whatfigma","Start here if Figma is new"),v("figma","Frames, components and prototypes"),s("Tailwind CSS for beginners","tailwind css tutorial for beginners","Theme, spacing, responsive classes"),v("react","Building the review components"),s("Testing an Express API with Jest and Supertest","jest supertest express api testing tutorial","API tests for eateries and reviews")],
  checks:[[1,"Wireframes in Figma"],[1,"Tailwind theme: colours and fonts"],[1,GITLINK],[2,"High-fidelity Figma mockups"],[2,"API tests for the eatery endpoints"],[2,"Open PR #1 (backend) for review"],[3,"Star rating and reviews on the Eatery page"],[3,"Shared components: buttons, cards, modals"],[3,"Review and merge a teammate's PR"],[4,"Check phone, tablet and desktop against the designs"],[4,"Test with 10+ students"],[4,"Open PR #2 (frontend)"],[5,"API tests for the review and favourite endpoints"],[5,"Share the final bug list and fixes"],...END]}
];
export const PH = ["Setup","Models & auth","Core features","Polish & responsive","Deploy & document","Present"];
export const MILES: [string, string][] = [
  ["Setup done","Assignment accepted, both repos scaffolded, Atlas cluster ready, everyone's Git linked"],
  ["Models & auth work","All 6 models built; register, log in, log out work"],
  ["Core CRUD end to end","Eateries, menus, reviews and favourites work from the UI"],
  ["Polished & responsive","Phone, tablet and desktop; everyone has opened 2 PRs"],
  ["Live & documented","Frontend and backend online; READMEs and API docs done"],
  ["Presented","Reflections uploaded; everyone presents their part"]
];
export const REQS: [string, string][] = [
  ["crud","Full CRUD on our main data (eateries, menus)"],["auth","Authentication: register, log in, log out"],["models","At least 5 models, each with real data"],["resp","Clean UI on phone, tablet and desktop"],
  ["live-fe","Frontend live (Vercel or Netlify)"],["live-be","Backend live (Render)"],["readme-fe","README in the frontend repo, with env variables"],["readme-be","README in the backend repo, with env variables"],
  ["api","API docs: method, path, request body, response, auth needed"],["env","No .env file committed; secrets in environment variables"],["atlas","Atlas Network Access allows 0.0.0.0/0"],["figma","Figma design (bonus)"]
];
export const MODELS: [string, string, string][] = [["User","Accounts: name, email, hashed password, role","roland"],["Eatery","Name, location, hours, phone, price range, images","joseph"],["MenuItem","Dish, price and availability for an eatery","roland"],["Review","Rating and comment from a user on an eatery","roland"],["Category","Local, continental, snacks, drinks…","joseph"],["Favorite","An eatery a user has saved","joseph"]];
export const GT = {fe:3, be:3, total:8, pro:2, prr:1};

export const CURRENT_WEEK = 6;
