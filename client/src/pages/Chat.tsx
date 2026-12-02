import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useHub } from "../lib/hub";
import { shortWhen } from "../lib/time";
import type { Message } from "../lib/types";
import { markSeen } from "../components/Notify";
import { Avatar } from "../components/Avatar";

/** Turns http(s) links in a message into clickable links. */
export function Linkify({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  text.split(/(https?:\/\/[^\s<>"]+)/g).forEach((p, i) => {
    if (/^https?:\/\//.test(p)) {
      const url = p.replace(/[.,;:!?)]+$/, "");
      parts.push(<a key={i} href={url} target="_blank" rel="noopener noreferrer">{url}</a>, p.slice(url.length));
    } else if (p) parts.push(p);
  });
  return <>{parts}</>;
}

const initials = (name: string) => name.split(" ").filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase();

export default function Chat() {
  const { user, announcements, chat, refreshMessages } = useHub();

  // Check for new messages every few seconds while this page is open.
  useEffect(() => {
    void refreshMessages();
    const t = setInterval(() => { if (!document.hidden) void refreshMessages(); }, 4000);
    return () => clearInterval(t);
  }, [refreshMessages]);

  // Everything visible here counts as read.
  useEffect(() => { markSeen("chat", chat); }, [chat]);
  useEffect(() => { markSeen("announcement", announcements); }, [announcements]);

  return (
    <section data-view="chat" className="band on"><div className="wrap">
      <h1>Announcements and team chat</h1>
      <p className="lede">Anyone in the team can post an announcement (everyone sees it on the Team page and in their 🔔) or chat with the group at any time.</p>
      <div className="cols chatcols">
        <Announcements />
        <div className="box tchat">
          <h3>Team chat</h3>
          {user ? <ChatThread messages={chat} /> : (
            <p className="note lock" style={{ margin: 0 }}>The team chat is for members. <Link to="/login?next=/chat">Log in</Link> to read and send messages.</p>
          )}
        </div>
      </div>
    </div></section>
  );
}

function canDelete(m: Message, me?: string, lead?: string) { return !!me && (m.author === me || me === lead); }

function Announcements() {
  const { user, announcements, postMessage, deleteMessage, members } = useHub();
  const lead = members.find(m => m.lead)?.slug;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const list = [...announcements].reverse();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setErr("");
    try { await postMessage("announcement", text.trim()); setText(""); }
    catch (x) { setErr(x instanceof Error ? x.message : "Couldn't post that."); }
    finally { setBusy(false); }
  };

  return (
    <div className="box">
      <h3>Announcements</h3>
      {user ? (
        <form className="form annform" onSubmit={submit}>
          <label>New announcement
            <textarea value={text} onChange={e => setText(e.target.value)} maxLength={2000} rows={3} placeholder="e.g. Styling agreed: colours, fonts and the Figma link…" />
          </label>
          {err ? <p className="err">{err}</p> : null}
          <button className="btn sm" type="submit" disabled={busy || !text.trim()}>{busy ? "Posting…" : "Post announcement"}</button>
        </form>
      ) : <p className="note lock" style={{ margin: "0 0 10px" }}><Link to="/login?next=/chat">Log in</Link> to post an announcement.</p>}
      <div className="annlist">
        {list.length ? list.map(m => (
          <article className="ann" key={m.id}>
            <header><Avatar slug={m.author} fallback={initials(m.authorName)} className="pav" /><b>{m.authorName}</b><time>{shortWhen(m.createdAt)}</time>
              {canDelete(m, user?.member, lead) ? <button type="button" className="linkbtn danger" onClick={() => { if (confirm("Delete this announcement?")) void deleteMessage(m.id); }}>Delete</button> : null}
            </header>
            <p><Linkify text={m.text} /></p>
          </article>
        )) : <p className="note" style={{ margin: 0 }}>No announcements yet.</p>}
      </div>
    </div>
  );
}

function ChatThread({ messages }: { messages: Message[] }) {
  const { user, postMessage, deleteMessage, members } = useHub();
  const lead = members.find(m => m.lead)?.slug;
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const last = messages[messages.length - 1]?.id;

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [last]);

  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true); setErr("");
    try { await postMessage("chat", t); setText(""); }
    catch (x) { setErr(x instanceof Error ? x.message : "Couldn't send that."); }
    finally { setSending(false); }
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } };

  let lastDay = "";
  return (
    <>
      <div className="tthread" ref={list} aria-live="polite">
        {messages.length ? messages.map(m => {
          const day = new Date(m.createdAt).toLocaleDateString("en-GB", { timeZone: "Africa/Accra", weekday: "short", day: "numeric", month: "short" });
          const showDay = day !== lastDay; lastDay = day;
          const mine = m.author === user?.member;
          return (
            <div key={m.id}>
              {showDay ? <div className="tday">{day}</div> : null}
              <div className={"tmsg" + (mine ? " me" : "")}>
                <div className="tmeta"><b>{mine ? "You" : m.authorName}</b> <time>{shortWhen(m.createdAt, true)}</time>
                  {canDelete(m, user?.member, lead) ? <button type="button" className="tdel" aria-label="Delete message" title="Delete" onClick={() => { if (confirm("Delete this message?")) void deleteMessage(m.id); }}>×</button> : null}
                </div>
                <p><Linkify text={m.text} /></p>
              </div>
            </div>
          );
        }) : <p className="note">No messages yet. Say hello to the team.</p>}
      </div>
      {err ? <p className="err">{err}</p> : null}
      <form className="tform" onSubmit={e => { e.preventDefault(); void send(); }}>
        <textarea value={text} onChange={e => setText(e.target.value)} onKeyDown={onKey} maxLength={2000} rows={2} placeholder="Message the team (Enter to send, Shift+Enter for a new line)" aria-label="Message the team" />
        <button className="btn sm" type="submit" disabled={sending || !text.trim()}>Send</button>
      </form>
    </>
  );
}
