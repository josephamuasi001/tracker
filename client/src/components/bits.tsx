import { Link } from "react-router";
import { useHub } from "../lib/hub";

/** A checklist row, same markup as the reference's chk(). */
export function Chk({ id, t, who }: { id: string; t: string; who?: string }) {
  const { done, user, setDone } = useHub();
  return (
    <label className="chk">
      <input
        type="checkbox"
        data-id={id}
        checked={!!done[id]}
        disabled={!user}
        onChange={e => setDone(id, e.target.checked)}
      />
      <span>{t}</span>
      {who ? <em className="who">{who}</em> : null}
    </label>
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
