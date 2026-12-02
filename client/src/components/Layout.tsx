import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { useHub } from "../lib/hub";
import { first } from "../lib/logic";
import { EventBanner, NotifyBell, useReminders, useUnread } from "./Notify";

const VIEWS = ["team", "roadmap", "requirements", "designs", "meetings", "chat"] as const;

export default function Layout() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { user, logout, members, chat } = useHub();
  const unreadChat = useUnread("chat", chat, user?.member);
  useReminders();

  // Old hub links used #team, #roadmap, #joseph…; send them to the matching route.
  useEffect(() => {
    const h = hash.slice(1);
    if (h && /^[a-z-]+$/.test(h) && pathname === "/") navigate("/" + h, { replace: true });
  }, [hash, pathname, navigate]);

  // Same as the reference's route(): every view change starts at the top.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  const seg = pathname.split("/")[1] || "team";
  const active = seg === "meet" ? "meetings" : (VIEWS as readonly string[]).includes(seg) ? seg : seg === "login" || seg === "register" ? "" : "team";
  const inMeeting = seg === "meet";
  const me = user ? members.find(m => m.slug === user.member) : undefined;

  return (
    <>
      <header className="top"><div className="wrap">
        <Link className="brand" to="/team"><i>C</i>Choply <small>Anthropic Vibes · G27 · DCIT323</small></Link>
        <nav className="views" aria-label="Views">
          <Link to="/team" aria-current={active === "team" ? "page" : undefined}>Team</Link>
          <Link to="/roadmap" aria-current={active === "roadmap" ? "page" : undefined}>Roadmap</Link>
          <Link to="/requirements" aria-current={active === "requirements" ? "page" : undefined}>Requirements</Link>
          <Link to="/designs" aria-current={active === "designs" ? "page" : undefined}>Page designs</Link>
          <Link to="/meetings" aria-current={active === "meetings" ? "page" : undefined}>Meetings</Link>
          <Link to="/chat" className="chatlink" aria-current={active === "chat" ? "page" : undefined} aria-label={`Chat${unreadChat ? `, ${unreadChat} new` : ""}`}>Chat{unreadChat && active !== "chat" ? <span className="badge">{unreadChat}</span> : null}</Link>
          <NotifyBell />
          {user ? (
            <>
              <Link to={"/" + user.member} className="me" title={`Logged in as ${user.name}`}>{me ? first(me) : user.name.split(" ")[0]}</Link>
              <button type="button" className="navbtn" onClick={() => { logout(); navigate("/team"); }}>Log out</button>
            </>
          ) : (
            <Link to="/login" aria-current={seg === "login" || seg === "register" ? "page" : undefined}>Log in</Link>
          )}
        </nav>
      </div></header>
      <EventBanner />

      <main>
        <Outlet />
      </main>

      {inMeeting ? null : <footer className="band"><div className="wrap">Choply · Group G27, Anthropic Vibes · DCIT323 Multimedia and Web Design · University of Ghana, Legon</div></footer>}
    </>
  );
}
