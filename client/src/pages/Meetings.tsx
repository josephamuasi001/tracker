import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { LoginNote } from "../components/bits";
import { remindersSupported, useNow } from "../components/Notify";
import { api } from "../lib/api";
import { useHub } from "../lib/hub";
import { first } from "../lib/logic";
import { countdown, downloadIcs, isLive, whenLabel } from "../lib/time";

interface LiveRoom { room: string; people: { name: string; member: string }[]; recording: boolean }

export default function Meetings() {
  const { events, user, members, deleteEvent } = useHub();
  const now = useNow(15_000);
  const [rooms, setRooms] = useState<LiveRoom[]>([]);
  const [perm, setPerm] = useState(() => (remindersSupported() ? Notification.permission : "unsupported"));

  useEffect(() => {
    let stop = false;
    const load = () => api<LiveRoom[]>("/meet/rooms").then(r => { if (!stop) setRooms(r); }).catch(() => {});
    load();
    const t = setInterval(load, 10_000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const team = rooms.find(r => r.room === "team");
  const lead = members.find(m => m.lead)?.slug;
  const who = (slug: string) => { const m = members.find(x => x.slug === slug); return m ? first(m) : slug === "seed" ? "the hub" : slug; };

  return (
    <section data-view="meetings" className="band on"><div className="wrap">
      <h1>Meetings and events</h1>
      <p className="lede">Join the team's video meetings here, see what's coming up, and get reminders. Times are Ghana time (GMT).</p>

      <div className="cols">
        <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <div className="box roombox">
            <h3>Team meeting room</h3>
            <p className="note" style={{ margin: "0 0 14px" }}>
              {team?.people.length
                ? <><span className="livedot" /> <b>Live now:</b> {team.people.map(p => p.name).join(", ")}{team.recording ? " · ● Recording" : ""}</>
                : "Nobody is in the meeting right now. You can start one any time."}
            </p>
            <Link className="btn" to="/meet/team">{team?.people.length ? "Join the meeting" : "Open the meeting room"}</Link>
            <ul className="plain feats">
              <li>Camera and microphone, with mute and unmute</li>
              <li>Share your screen; it shows large for everyone</li>
              <li>See everyone in a gallery, raise your hand, react with emoji</li>
              <li>Chat with everyone in the meeting</li>
              <li>Record the meeting: everyone is told, and the video saves to your computer</li>
            </ul>
            <p className="note">Works best in Chrome or Edge on a laptop. On phones you can join, talk and chat, but most phone browsers can't share their screen.</p>
          </div>

          <div className="box">
            <h3>Reminders</h3>
            {perm === "granted" ? <p className="note" style={{ margin: 0 }}>✓ Reminders are on. While the hub is open in a tab, this browser will remind you 15 minutes before each event and when it starts.</p>
              : perm === "denied" ? <p className="note" style={{ margin: 0 }}>Notifications are blocked for this site. Allow them in your browser's site settings, or use <b>Add to calendar</b> on an event instead.</p>
              : perm === "unsupported" ? <p className="note" style={{ margin: 0 }}>This browser can't show notifications. Use <b>Add to calendar</b> on an event to get a phone or email reminder.</p>
              : <>
                  <p className="note" style={{ margin: "0 0 12px" }}>Get a pop-up 15 minutes before each event and when it starts, while the hub is open in a tab.</p>
                  <button type="button" className="btn ghost" onClick={() => void Notification.requestPermission().then(setPerm)}>Turn on reminders</button>
                </>}
            <p className="note">For reminders when the hub isn't open, use <b>Add to calendar</b>: it puts the event in Google Calendar, Outlook or your phone's calendar with a 15-minute alert.</p>
          </div>
        </div>

        <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <div className="box">
            <h3>Coming up</h3>
            {events.length ? (
              <div className="evlist">
                {events.map(e => {
                  const live = isLive(e, now);
                  return (
                    <div className={"evcard" + (live ? " live" : "")} key={e.id}>
                      <div className="evtop"><span className="tag">{e.kind === "meeting" ? (e.online ? "Online meeting" : "Meeting") : e.kind === "deadline" ? "Deadline" : "Event"}</span><em className={live ? "live" : ""}>{countdown(e, now)}</em></div>
                      <b className="evtitle">{e.title}</b>
                      <span className="evwhen">{whenLabel(e.startsAt)} GMT{e.durationMinutes ? ` · ${e.durationMinutes} min` : ""}</span>
                      {e.details ? <p className="evdetails">{e.details}</p> : null}
                      <div className="evacts">
                        {e.online ? <Link className={"btn sm" + (live ? "" : " ghost")} to={`/meet/${e.room}`}>Join meeting</Link> : null}
                        <button type="button" className="linkbtn" onClick={() => downloadIcs(e)}>Add to calendar</button>
                        {user && (user.member === e.createdBy || user.member === lead) ? (
                          <button type="button" className="linkbtn danger" onClick={() => { if (confirm(`Delete "${e.title}"?`)) void deleteEvent(e.id); }}>Delete</button>
                        ) : null}
                        <span className="evby">Added by {who(e.createdBy)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : <p className="note" style={{ margin: 0 }}>Nothing scheduled. Add the next meeting below.</p>}
          </div>
          <AddEvent />
        </div>
      </div>
    </div></section>
  );
}

function AddEvent() {
  const { user, createEvent } = useHub();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Accra" });
  const [f, setF] = useState({ title: "", date: today, time: "20:00", duration: "60", kind: "meeting", online: true, details: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }));

  if (!user) return <div className="box"><h3>Add an event</h3><LoginNote style={{ margin: 0 }} /></div>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (f.title.trim().length < 2) return setMsg({ ok: false, text: "Give the event a title." });
    // Ghana time is GMT, so the date and time typed here are UTC.
    const startsAt = new Date(`${f.date}T${f.time}:00Z`);
    if (isNaN(startsAt.getTime())) return setMsg({ ok: false, text: "Pick a valid date and time." });
    setBusy(true);
    try {
      await createEvent({
        title: f.title.trim(), details: f.details.trim(), startsAt: startsAt.toISOString(),
        durationMinutes: Number(f.duration) || 0, kind: f.kind as "meeting" | "deadline" | "other",
        online: f.kind === "meeting" && f.online, room: "team",
      });
      setF(x => ({ ...x, title: "", details: "" }));
      setMsg({ ok: true, text: "Added. Everyone will see it in their notifications." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Couldn't add the event." });
    } finally { setBusy(false); }
  };

  return (
    <form className="box form evform" onSubmit={submit} noValidate>
      <h3>Add an event</h3>
      <label>Title<input value={f.title} onChange={set("title")} maxLength={120} placeholder="e.g. Integration check-in" /></label>
      <div className="frow">
        <label>Type<select value={f.kind} onChange={set("kind")}><option value="meeting">Meeting</option><option value="deadline">Deadline</option><option value="other">Other</option></select></label>
        <label>Date<input type="date" value={f.date} onChange={set("date")} /></label>
        <label>Time (GMT)<input type="time" value={f.time} onChange={set("time")} /></label>
        <label>Minutes<input type="number" min={0} max={1440} value={f.duration} onChange={set("duration")} /></label>
      </div>
      {f.kind === "meeting" ? (
        <label className="inline"><input type="checkbox" checked={f.online} onChange={e => setF(x => ({ ...x, online: e.target.checked }))} /> Online, in the hub's meeting room</label>
      ) : null}
      <label>Details (optional)<textarea value={f.details} onChange={set("details")} maxLength={1000} rows={3} placeholder="Agenda, what to prepare…" /></label>
      {msg ? <p className={msg.ok ? "okmsg" : "err"} role="status">{msg.text}</p> : null}
      <button className="btn" type="submit" disabled={busy}>{busy ? "Adding…" : "Add event"}</button>
    </form>
  );
}
