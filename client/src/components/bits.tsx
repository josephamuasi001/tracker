import { useState } from "react";
import { Link } from "react-router";
import { useHub } from "../lib/hub";
import { GuideView } from "./Guide";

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

export function Meter({ pct, style }: { pct: number; style?: React.CSSProperties }) {
  return (
    <div className="meter" style={style}>
      <span style={{ width: pct + "%" }}></span>
    </div>
  );
}
