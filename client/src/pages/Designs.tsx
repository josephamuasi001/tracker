import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Food thumbnail colours: the reference sets --f and --g inline. */
const th = (f: string, g: string) => ({ "--f": f, "--g": g }) as CSSProperties;
const pages: [string, string][] = [["d-home","Home"],["d-explore","Explore"],["d-eatery","Eatery page"],["d-login","Log in"],["d-vendor","Vendor dashboard"]];

function Tabs({ on }: { on: number }) {
  return <div className="tabs">{["Home","Explore","Saved","Account"].map((t, i) => <span key={t} className={i === on ? "a" : undefined}>{t}</span>)}</div>;
}
const Sb = () => <div className="sb"><span>9:41</span><span>●●●</span></div>;

export default function Designs() {
  const rail = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const curRef = useRef(0);

  function go(i: number) {
    const r = rail.current; if (!r) return;
    const n = Math.max(0, Math.min(pages.length - 1, i));
    curRef.current = n; setCur(n);
    const el = document.getElementById(pages[n][0])!;
    r.scrollTo({ left: el.offsetLeft - r.offsetLeft - (r.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }

  useEffect(() => {
    const r = rail.current; if (!r) return;
    let st: ReturnType<typeof setTimeout>;
    const onScroll = () => { clearTimeout(st); st = setTimeout(() => {
      const mid = r.scrollLeft + r.clientWidth / 2 + r.offsetLeft;
      let best = 0, bd = 1e9;
      pages.forEach((p, k) => { const el = document.getElementById(p[0]); if (!el) return; const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid); if (d < bd) { bd = d; best = k; } });
      curRef.current = best; setCur(best);
    }, 120); };
    r.addEventListener("scroll", onScroll);
    return () => { clearTimeout(st); r.removeEventListener("scroll", onScroll); };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(curRef.current + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(curRef.current - 1); }
  };

  return (
    <section data-view="designs" className="band on"><div className="wrap">
      <h1>How Choply's pages will look</h1>
      <p className="lede">Starting designs for Marcia and Wendy to refine in Figma (a bonus mark) and the team to build in React and Tailwind. Pick a page or swipe through.</p>
      <div className="picker" id="picker" role="tablist">
        {pages.map((p, i) => <button type="button" key={p[0]} className={"chip" + (i === cur ? " on" : "")} data-go={p[0]} role="tab" aria-selected={i === cur} onClick={() => go(i)}>{p[1]}</button>)}
      </div>
      <div className="arrows"><button type="button" id="prev" aria-label="Previous page" onClick={() => go(curRef.current - 1)}>‹</button><button type="button" id="next" aria-label="Next page" onClick={() => go(curRef.current + 1)}>›</button></div>
      <div className="railwrap"><div className="rail" id="rail" tabIndex={0} aria-label="Page designs" ref={rail} onKeyDown={onKey}>

        <figure className="slot" id="d-home"><div className="phone"><Sb /><div className="pg">
          <div className="logo">Choply</div>
          <h5>Hungry? Find food around Legon</h5>
          <div className="srch">Search jollof, waakye, shawarma…</div>
          <div className="pills"><span className="a">All</span><span>Local</span><span>Continental</span><span>Snacks</span><span>Under GH₵30</span></div>
          <div className="lbl">Open now near you</div>
          <div className="feat">
            <div className="fc"><div className="th" style={th("#e0802a","#fde2bd")}></div><div className="t"><b>Auntie Esi's Waakye</b><div className="mut">Local · GH₵15–35</div><span className="open">Open</span></div></div>
            <div className="fc"><div className="th" style={th("#c9452e","#f9d2c4")}></div><div className="t"><b>Campus Grill House</b><div className="mut">Continental · GH₵40–90</div><span className="open">Open</span></div></div>
          </div>
          <div className="lbl" style={{ marginTop: 12 }}>Budget meals</div>
          <div className="row"><div className="th" style={th("#d9a032","#fbecc9")}></div><div><b>Kelewele Corner</b><div className="mut">Snacks · from GH₵10</div></div></div>
        </div><Tabs on={0} /></div>
        <figcaption><b>Home</b>Search first, food types as quick chips, and what's open right now.</figcaption></figure>

        <figure className="slot" id="d-explore"><div className="phone"><Sb /><div className="pg">
          <h5>Explore</h5>
          <div className="srch">Search eateries</div>
          <div className="pills"><span className="a">Open now ✓</span><span>Price ▾</span><span>Area ▾</span><span>Type ▾</span></div>
          <div className="mut" style={{ marginBottom: 4 }}>24 eateries</div>
          <div className="row"><div className="th" style={th("#e0802a","#fde2bd")}></div><div><b>Auntie Esi's Waakye</b><div className="mut">Local · GH₵15–35 · 4 min walk</div><span className="open">Open · till 9pm</span></div></div>
          <div className="row"><div className="th" style={th("#c9452e","#f9d2c4")}></div><div><b>Campus Grill House</b><div className="mut">Continental · GH₵40–90 · 8 min</div><span className="open">Open · till 10pm</span></div></div>
          <div className="row"><div className="th" style={th("#8a5a2b","#f1dcc3")}></div><div><b>Shawarma Spot</b><div className="mut">Snacks · GH₵30–60 · 6 min</div><span className="open">Open · till 11pm</span></div></div>
          <div className="row"><div className="th" style={th("#d9a032","#fbecc9")}></div><div><b>Hall Canteen</b><div className="mut">Local · GH₵12–30 · on campus</div><span className="shut">Opens 6am</span></div></div>
        </div><Tabs on={1} /></div>
        <figcaption><b>Explore</b>The full list with filters for food type, price, area and open now.</figcaption></figure>

        <figure className="slot" id="d-eatery"><div className="phone"><Sb /><div className="pg">
          <div className="dhero"></div>
          <h5 style={{ marginBottom: 2 }}>Auntie Esi's Waakye</h5>
          <div className="mut">Local · ★ 4.6 (52) · <span className="open">Open</span> 6:30am–9pm</div>
          <div className="btns"><span className="a">Call</span><span>WhatsApp</span><span>Directions</span></div>
          <div className="lbl">Menu</div>
          <div className="menu">
            <div><span>Waakye with egg &amp; wele</span><b>GH₵20</b></div>
            <div><span>Waakye special</span><b>GH₵35</b></div>
            <div><span>Jollof &amp; chicken</span><b>GH₵35</b></div>
            <div><span>Kelewele (side)</span><b>GH₵10</b></div>
            <div><span>Sobolo</span><b>GH₵8</b></div>
          </div>
          <div className="lbl" style={{ marginTop: 8 }}>Reviews</div>
          <div className="mut">"Big portions, quick service." · Ama, Level 200</div>
        </div><Tabs on={1} /></div>
        <figcaption><b>Eatery page</b>Menu with prices, hours, and one tap to call, message or get directions.</figcaption></figure>

        <figure className="slot" id="d-login"><div className="phone"><Sb /><div className="pg">
          <div className="logo" style={{ marginTop: 10 }}>Choply</div>
          <h5>Welcome back</h5>
          <p className="mut" style={{ margin: "0 0 10px" }}>Log in to save eateries and leave reviews.</p>
          <div className="seg"><span className="a">Log in</span><span>Sign up</span></div>
          <div className="fld">Email</div><div className="fld">Password</div>
          <div className="send">Log in</div>
          <p className="mut" style={{ textAlign: "center", margin: "12px 0 0" }}>New here? <b style={{ color: "#d23a24" }}>Create an account</b></p>
          <div className="lbl" style={{ marginTop: 16 }}>Sign-up also asks for</div>
          <div className="pills"><span>Full name</span><span>Student or vendor</span></div>
        </div><Tabs on={3} /></div>
        <figcaption><b>Log in &amp; Sign up</b>Required authentication: register, log in and log out.</figcaption></figure>

        <figure className="slot" id="d-vendor"><div className="phone"><Sb /><div className="pg">
          <h5>My eatery</h5>
          <div className="mut">Auntie Esi's Waakye · vendor dashboard</div>
          <div className="btns" style={{ gridTemplateColumns: "1fr 1fr" }}><span className="a">+ Add menu item</span><span>Edit eatery</span></div>
          <div className="lbl">Menu items (5)</div>
          <div className="crud"><span>Waakye with egg &amp; wele<br /><small>GH₵20 · available</small></span><em>Edit</em><em className="x">Delete</em></div>
          <div className="crud"><span>Waakye special<br /><small>GH₵35 · available</small></span><em>Edit</em><em className="x">Delete</em></div>
          <div className="crud"><span>Jollof &amp; chicken<br /><small>GH₵35 · sold out</small></span><em>Edit</em><em className="x">Delete</em></div>
          <div className="crud"><span>Kelewele (side)<br /><small>GH₵10 · available</small></span><em>Edit</em><em className="x">Delete</em></div>
          <div className="lbl" style={{ marginTop: 8 }}>Latest review</div>
          <div className="mut">★★★★★ "Big portions, quick service."</div>
        </div><Tabs on={3} /></div>
        <figcaption><b>Vendor dashboard</b>Full CRUD on menu items for logged-in vendors.</figcaption></figure>

      </div></div>
      <p className="sample">Eatery names, prices and reviews in these designs are made-up samples. Gladys's real data replaces them.</p>
    </div></section>
  );
}
