import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router";

/** After logging in, go back to ?next=/some/path (same site only), else to your own page. */
function useNext(member?: string) {
  const [q] = useSearchParams();
  const next = q.get("next") || "";
  return next.startsWith("/") && !next.startsWith("//") ? next : member ? "/" + member : "/team";
}
import { useHub } from "../lib/hub";

function useSubmit(fn: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { await fn(); } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  return { busy, error, onSubmit };
}

export function Login() {
  const { user, login } = useHub();
  const next = useNext(user?.member);
  const [q] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Once logged in, the <Navigate> below takes you to your own member page.
  const { busy, error, onSubmit } = useSubmit(() => login(email, password));
  if (user) return <Navigate to={next} replace />;

  return (
    <section data-view="login" className="band on"><div className="wrap">
      <h1>Log in to update</h1>
      <p className="lede">Anyone with the link can see the team's progress. Log in to tick tasks, update videos and change your own Git record.</p>
      <form className="box form" onSubmit={onSubmit} noValidate>
        <label>Email or student ID<input type="text" inputMode="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        <p className="note" style={{ margin: 0 }}>New here? <Link to={"/register" + (q.get("next") ? "?next=" + encodeURIComponent(q.get("next")!) : "")}>Create an account</Link></p>
      </form>
    </div></section>
  );
}

export function Register() {
  const { user, register, members, ready, reloadMembers } = useHub();
  const next = useNext(user?.member);
  const [f, setF] = useState({ name: "", email: "", password: "", member: "", studentId: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }));
  const { busy, error, onSubmit } = useSubmit(async () => {
    if (!f.member) throw new Error("Pick which member you are.");
    const studentId = f.studentId.replace(/\s+/g, ""); // "2237 6230" is fine too
    if (!/^\d{8}$/.test(studentId)) throw new Error("Enter your 8-digit student ID.");
    await register({ ...f, studentId });
  });
  useEffect(() => { if (ready) void reloadMembers().catch(() => {}); }, [ready, reloadMembers]);
  if (user) return <Navigate to={next} replace />;

  return (
    <section data-view="register" className="band on"><div className="wrap">
      <h1>Create your account</h1>
      <p className="lede">One account per team member. Pick your name so the hub knows which Git record is yours.</p>
      <form className="box form" onSubmit={onSubmit} noValidate>
        <label>Your name<input autoComplete="name" required value={f.name} onChange={set("name")} /></label>
        <label>Email<input type="email" autoComplete="email" required value={f.email} onChange={set("email")} /></label>
        <label>Password<input type="password" autoComplete="new-password" minLength={8} required value={f.password} onChange={set("password")} /><small>At least 8 characters.</small></label>
        <label>Student ID<input inputMode="numeric" autoComplete="off" required maxLength={12} value={f.studentId} onChange={set("studentId")} placeholder="8 digits, as on LabClassroom" /><small>Must match the member you pick. Accounts are tied to your student ID.</small></label>
        <label>Which member are you?
          <select required value={f.member} onChange={set("member")}>
            <option value="">Pick your name…</option>
            {members.map(m => <option key={m.slug} value={m.slug} disabled={m.claimed}>{m.name}{m.claimed ? " (already registered)" : ""}</option>)}
          </select>
        </label>
        {error ? <p className="err" role="alert">{error}</p> : null}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Creating account…" : "Register"}</button>
        <p className="note" style={{ margin: 0 }}>Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </div></section>
  );
}
