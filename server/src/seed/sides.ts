/**
 * Which side of the app a checklist task is on, so every member's list visibly covers both:
 *   be = backend repo (Express, models, endpoints, seeds, Render)
 *   fe = frontend repo (React pages, components, Vercel/Netlify)
 *   both = done in both repos (PRs, testing, Git set-up)
 *   "" = not code (meetings, Figma, reflection, presenting)
 */
export type Side = "be" | "fe" | "both" | "";

const NONE = /^Agree|^Share the auth|Wake the backend/;
const BOTH = /Link your Git email|Clone both repos|Check no \.env|^Test |Run the full journey|Review and merge a teammate|screenshots to the READMEs/;
const FE = /\(frontend\)|Scaffold the frontend|Routing|Shared API helper|page|Page|button|cards|Food item|labels and category filters|Admin screen|Price filter|Make every page responsive|Loading, empty and error states|Check phone, tablet|Log out and protected routes|Keep the login token|Deploy the frontend|Frontend README|Add-to-cart|Search by name and filter|review form/;
const BE = /\(backend\)|Scaffold the backend|Atlas|\.env file|CORS|model|Model|endpoint|Endpoint|API|middleware|Seed|seed|Validate|validation|Delivery status on orders|Delivery fee, delivery time|Deploy the backend|Backend README|Document|One restaurant per cart|Edit and delete your own review/;

export function sideOf(text: string): Side {
  if (NONE.test(text)) return "";
  if (BOTH.test(text)) return "both";
  if (FE.test(text)) return "fe";
  if (BE.test(text)) return "be";
  return "";
}
