import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useHub } from "../lib/hub";
import { GuideView } from "./Guide";
import { TaskBadges } from "./GithubBits";
import { reducedMotion } from "../lib/motion";

/** A checklist row, same markup as the reference's chk(), plus a "Steps" button that opens the task's guide. */
export function Chk({ id, t, who, withGuide, owner }: { id: string; t: string; who?: string; withGuide?: boolean; owner?: string }) {
  const { done, user, setDone, guides } = useHub();
  const [open, setOpen] = useState(false);
  const guide = withGuide ? guides[id] : undefined;
  const label = (
    <label className="chk">
      <input
        type="checkbox"
        data-id={id}
        checked={!!done[id]}
        disabled={!user || (!!owner && user.member !== owner)}
        onChange={e => setDone(id, e.target.checked)}
      />
      <span>{t}</span>
      <TaskBadges id={id} />
      {who ? <em className="who">{who}</em> : null}
    </label>
  );
  if (!guide) return label;
  return (
    <div className={"chkrow" + (open ? " open" : "")}>
      <div className="chkline">
        {label}
        <button type="button" className="gbtn" aria-expanded={open} aria-controls={`g-${id}`} onClick={() => setOpen(o => !o)}>
          {open ? "Hide" : "Steps"} <span aria-hidden="true">{open ? "▴" : "▾"}</span>
        </button>
      </div>
      {open ? <GuideView guide={guide} id={`g-${id}`} /> : null}
    </div>
  );
}

/** Shown beside controls when nobody is logged in. */
export function LoginNote({ style }: { style?: React.CSSProperties }) {
  const { user, authChecked } = useHub();
  if (user || !authChecked) return null;
  return (
    <p className="note lock" style={style}>
      <Link to="/login">Log in</Link> to update.
    </p>
  );
}

/** The status line: reflects the API connection. */
export function SyncLine() {
  const { sync } = useHub();
  return (
    <p className={"sync" + (sync.live ? " live" : "")} id="sync" role="status">
      <b></b>
      <span>{sync.text}</span>
    </p>
  );
}

/** A progress bar. It fills up from empty when it first appears, then glides to new values. */
export function Meter({ pct, style }: { pct: number; style?: React.CSSProperties }) {
  const [shown, setShown] = useState(() => (reducedMotion() ? pct : 0));
  useEffect(() => {
    const f = requestAnimationFrame(() => setShown(pct));
    return () => cancelAnimationFrame(f);
  }, [pct]);
  return (
    <div className="meter" style={style}>
      <span style={{ width: shown + "%" }}></span>
    </div>
  );
}

/** A number that counts up to its value (and glides between values) instead of jumping. */
export function CountUp({ value, ms = 900 }: { value: number; ms?: number }) {
  const [n, setN] = useState(() => (reducedMotion() ? value : 0));
  const from = useRef(n);
  useEffect(() => {
    if (reducedMotion()) { setN(value); return; }
    const start = performance.now(), a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const v = Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3))); // ease-out
      from.current = v;
      setN(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{n}</>;
}
