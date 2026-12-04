import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { useHub } from "../lib/hub";
import { first } from "../lib/logic";
import type { Item, Member } from "../lib/types";
import { Avatar } from "./Avatar";
import { colorOf, SideTruck } from "./Truck";

/**
 * The customer journey, stop by stop, and which member's tasks build each stop.
 * A task belongs to a stop when its owner and text match. Tasks that aren't about a stop
 * (meetings, reviews of PRs, presenting) still move the member's truck but aren't parts.
 */
const STOPS: { key: string; icon: string; name: string; what: string; parts: [string, RegExp][] }[] = [
  { key: "accounts", icon: "🔐", name: "Sign up & log in", what: "Accounts, the admin role, and the login token every page uses",
    parts: [["roland", /Scaffold the backend|Atlas cluster|\.env file|CORS|User model|Register and login|Auth middleware|admin account|Profile endpoints|Registration page|Login page|Profile page|Log out|login token/]] },
  { key: "home", icon: "🏠", name: "Home & find food", what: "Home page, search, cuisines, open now near you, under GH₵30",
    parts: [["joseph", /Scaffold the frontend|Routing|Shared API helper|Restaurant model|Delivery fee, delivery time|List and detail|Home endpoint|Seed sample|Home page|listing page|Search by name|Price filter/]] },
  { key: "restaurant", icon: "🍲", name: "Restaurant page", what: "Details, opening hours, rating and reviews",
    parts: [["joseph", /details page/], ["gladys", /rating summary/]] },
  { key: "menu", icon: "📋", name: "Menu", what: "Dishes, prices, categories, and switching items on or off",
    parts: [["marcia", /MenuItem model|Menu endpoint|Availability update|Validate prices|Seed the menu|Menu page|Food item cards|Available \/ Unavailable|Admin screen|Collect real menus/]] },
  { key: "cart", icon: "🛒", name: "Cart & checkout", what: "One restaurant per cart, totals on the server, place the order",
    parts: [["wendy", /Cart model|Order model|Cart endpoints|Place-order|One restaurant|Add-to-cart|Cart page|Checkout page|confirmation page|delivery fee comes/]] },
  { key: "track", icon: "🛵", name: "Track the order", what: "Delivery stages, the admin order page, My orders",
    parts: [["gladys", /Delivery status|Order status endpoints|tracking page|Admin page to move/], ["wendy", /Order history|My orders/]] },
  { key: "review", icon: "⭐", name: "Rate & review", what: "Review delivered orders, then edit or delete your review",
    parts: [["gladys", /Review model|Review endpoints|review form|Edit and delete/]] },
  { key: "live", icon: "🚀", name: "Live & documented", what: "Both apps online, the full journey tested, READMEs and API docs",
    parts: [["roland", /Deploy the backend|Backend README|Document the auth/], ["joseph", /Deploy the frontend|Frontend README|Document the restaurant/],
      ["wendy", /full journey|Document the cart/], ["gladys", /Document the delivery|Full API docs/], ["marcia", /Document the menu|screenshots/]] },
];

interface StopStat { key: string; list: Item[]; done: number; pct: number; by: string[] }

export default function BuildMap() {
  const { items, done, members, miles, user, ready } = useHub();
  const [open, setOpen] = useState<string | null>(null);
  const [flash, setFlash] = useState<Record<string, number>>({});
  const prevDone = useRef<Record<string, number> | null>(null);

  const stops: StopStat[] = STOPS.map(s => {
    const list = items.filter(i => s.parts.some(([who, re]) => i.m.slug === who && re.test(i.t)));
    const d = list.filter(i => done[i.id]).length;
    return { key: s.key, list, done: d, pct: list.length ? Math.round((100 * d) / list.length) : 0, by: [...new Set(s.parts.map(p => p[0]))] };
  });
  const partsTotal = stops.reduce((t, s) => t + s.list.length, 0);
  const partsDone = stops.reduce((t, s) => t + s.done, 0);
  const appPct = partsTotal ? Math.round((100 * partsDone) / partsTotal) : 0;

  // Live: when anyone ticks a part (the hub refreshes every 10 s), that stop flashes "+1".
  const doneKey = stops.map(s => s.done).join(",");
  useEffect(() => {
    if (!ready) return;
    const now = Object.fromEntries(stops.map(s => [s.key, s.done]));
    const was = prevDone.current;
    prevDone.current = now;
    if (!was) return;
    const up = Object.fromEntries(Object.entries(now).filter(([k, v]) => v > (was[k] ?? 0)).map(([k, v]) => [k, v - (was[k] ?? 0)]));
    if (!Object.keys(up).length) return;
    setFlash(up);
    const t = setTimeout(() => setFlash({}), 2600);
    return () => clearTimeout(t);
  }, [doneKey, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || !members.length) return <div className="build" aria-busy="true" />;
  const sel = STOPS.find(s => s.key === open);
  const selStat = stops.find(s => s.key === open);

  return (
    <div className="build">
      <div className="build-head">
        <span className="livepill"><i aria-hidden="true" /> Live</span>
        <b>Choply is {appPct}% built</b>
        <span className="build-bar" aria-hidden="true"><span style={{ width: appPct + "%" }} /></span>
        <span className="note" style={{ margin: 0 }}>{partsDone} of {partsTotal} parts done · moves as soon as anyone ticks a task</span>
      </div>

      {/* 1. The journey a student takes, and who builds each stop */}
      <ol className="journey" aria-label="The customer journey">
        {STOPS.map((s, k) => {
          const st = stops[k];
          const state = st.pct === 100 ? "done" : st.done > 0 ? "building" : "todo";
          return (
            <li key={s.key} className={`jstop ${state}${open === s.key ? " sel" : ""}${flash[s.key] ? " flash" : ""}`}
              style={{ "--c": colorOf(st.by[0]), "--p": st.pct + "%" } as CSSProperties}>
              <button type="button" onClick={() => setOpen(o => (o === s.key ? null : s.key))} aria-expanded={open === s.key} aria-controls="jparts">
                <span className="js-n">{k + 1}</span>
                <span className="js-ic" aria-hidden="true">{s.icon}</span>
                <b className="js-name">{s.name}</b>
                <span className="js-what">{s.what}</span>
                <span className="js-who">
                  {st.by.map(slug => <span key={slug} className="js-av" style={{ "--c": colorOf(slug) } as CSSProperties} title={members.find(m => m.slug === slug)?.name}><Avatar slug={slug} className="pav" /></span>)}
                </span>
                <span className="js-bar" aria-hidden="true"><span /></span>
                <span className="js-pct">{st.pct === 100 ? "✓ Built" : `${st.done} of ${st.list.length} parts`}</span>
                {flash[s.key] ? <span className="js-plus" aria-live="polite">+{flash[s.key]}</span> : null}
              </button>
              {k < STOPS.length - 1 ? <span className={"js-link" + (st.done > 0 ? " on" : "")} aria-hidden="true" /> : null}
            </li>
          );
        })}
        <li className={"jstop finish" + (appPct === 100 ? " done" : "")}>
          <div className="js-finish"><span aria-hidden="true">🏁</span><b>Choply complete</b><span className="js-pct">{appPct}%</span></div>
        </li>
      </ol>

      {sel && selStat ? (
        <div className="jparts" id="jparts">
          <h3>{sel.icon} {sel.name}: the parts</h3>
          <div className="jp-cols">
            {selStat.by.map(slug => {
              const mine = selStat.list.filter(i => i.m.slug === slug);
              const m = members.find(x => x.slug === slug);
              return (
                <div key={slug} className="jp-col" style={{ "--c": colorOf(slug) } as CSSProperties}>
                  <h4><Avatar slug={slug} className="pav" /> <Link to={"/" + slug}>{m ? first(m) : slug}</Link> <em>{mine.filter(i => done[i.id]).length}/{mine.length}</em></h4>
                  <ul>{mine.map(i => <li key={i.id} className={done[i.id] ? "ok" : ""}><span aria-hidden="true">{done[i.id] ? "✓" : "○"}</span> {i.t}<span className="sr"> ({done[i.id] ? "done" : "not done"})</span></li>)}</ul>
                </div>
              );
            })}
          </div>
        </div>
      ) : <p className="note" style={{ marginTop: 10 }}>Click a stop to see every part that builds it and who owns it.</p>}

      {/* 2. Each member's truck, at the level they've reached */}
      <h3 className="lanes-title">Everyone's truck, at the level they've reached</h3>
      <div className="lanes">
        {members.map(m => <Lane key={m.slug} m={m} items={items} done={done} n={miles.length || 6} me={user?.member === m.slug} />)}
      </div>
    </div>
  );
}

/** One member's lane: checkpoints M1–M6 and a pickup truck at how far they've got. */
function Lane({ m, items, done, n, me }: { m: Member; items: Item[]; done: Record<string, boolean>; n: number; me: boolean }) {
  const stats = Array.from({ length: n }, (_, k) => {
    const list = items.filter(i => i.w === k + 1 && i.m.slug === m.slug);
    const d = list.filter(i => done[i.id]).length;
    return list.length ? d / list.length : 0;
  });
  const covered = stats.reduce((a, b) => a + b, 0) / n;
  const level = stats.findIndex(p => p < 1);
  const pct = Math.round(covered * 100);

  // Drive in from the start on first show, then drive to each new spot; wheels spin while moving.
  const [shown, setShown] = useState(0);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const f = requestAnimationFrame(() => setShown(covered));
    if (Math.abs(covered - shown) > 1e-4) {
      setMoving(true);
      const t = setTimeout(() => setMoving(false), 1900);
      return () => { cancelAnimationFrame(f); clearTimeout(t); };
    }
    return () => cancelAnimationFrame(f);
  }, [covered]); // eslint-disable-line react-hooks/exhaustive-deps

  const where = level < 0 ? "Finished" : `M${level + 1}`;
  return (
    <div className={"lane" + (me ? " me" : "")} style={{ "--c": colorOf(m.slug), "--p": shown } as CSSProperties}>
      <Link to={"/" + m.slug} className="lane-who">
        <Avatar m={m} className="pav" />
        <span><b>{first(m)}{me ? " (you)" : ""}</b><small>{m.feature.split(":")[0]}</small></span>
      </Link>
      <div className="lane-track">
        <span className="lane-fill" aria-hidden="true" />
        {Array.from({ length: n }, (_, k) => (
          <span key={k} className={"lane-cp" + (stats[k] >= 1 ? " ok" : "")} style={{ left: `calc(${((k + 1) / n) * 100}% - 2px)` }} aria-hidden="true">M{k + 1}</span>
        ))}
        <span className="lane-truck">
          <span className="lane-tag">{where} · {pct}%</span>
          <SideTruck color={colorOf(m.slug)} moving={moving} label={`${first(m)}'s truck: at ${where}, ${pct}% of their road`} />
        </span>
      </div>
    </div>
  );
}
