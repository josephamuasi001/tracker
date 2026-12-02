import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Food thumbnail colours: the reference sets --f and --g inline. */
const th = (f: string, g: string) => ({ "--f": f, "--g": g }) as CSSProperties;
const pages: [string, string][] = [["d-home","Home"],["d-explore","Restaurants"],["d-eatery","Menu"],["d-cart","Cart & checkout"],["d-track","Order tracking"],["d-login","Log in"]];

function Tabs({ on }: { on: number }) {
  return <div className="tabs">{["Home","Explore","Cart","Orders"].map((t, i) => <span key={t} className={i === on ? "a" : undefined}>{t}</span>)}</div>;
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
      <p className="lede">Starting designs for Marcia to refine in Figma (a bonus mark) once we agree the styling, and for each of us to build in React and Tailwind. Pick a page or swipe through.</p>
      <div className="picker" id="picker" role="tablist">
        {pages.map((p, i) => <button type="button" key={p[0]} className={"chip" + (i === cur ? " on" : "")} data-go={p[0]} role="tab" aria-selected={i === cur} onClick={() => go(i)}>{p[1]}</button>)}
      </div>
      <div className="arrows"><button type="button" id="prev" aria-label="Previous page" onClick={() => go(curRef.current - 1)}>‹</button><button type="button" id="next" aria-label="Next page" onClick={() => go(curRef.current + 1)}>›</button></div>
      <div className="railwrap"><div className="rail" id="rail" tabIndex={0} aria-label="Page designs" ref={rail} onKeyDown={onKey}>

        <figure className="slot" id="d-home"><div className="phone"><Sb /><div className="pg">
          <div className="logo">Choply</div>
          <h5>Hungry? Get food delivered around Legon</h5>
          <div className="srch">Search jollof, waakye, shawarma…</div>
          <div className="pills"><span className="a">All</span><span>Local</span><span>Continental</span><span>Snacks</span><span>Under GH₵30</span></div>
          <div className="lbl">Open now near you</div>
          <div className="feat">
            <div className="fc"><div className="th" style={th("#e0802a","#fde2bd")}></div><div className="t"><b>Auntie Esi's Waakye</b><div className="mut">Local · 25–35 min</div><span className="open">Open</span></div></div>
            <div className="fc"><div className="th" style={th("#c9452e","#f9d2c4")}></div><div className="t"><b>Campus Grill House</b><div className="mut">Continental · 30–45 min</div><span className="open">Open</span></div></div>
          </div>
          <div className="lbl" style={{ marginTop: 12 }}>Budget meals</div>
          <div className="row"><div className="th" style={th("#d9a032","#fbecc9")}></div><div><b>Kelewele Corner</b><div className="mut">Snacks · from GH₵10</div></div></div>
        </div><Tabs on={0} /></div>
        <figcaption><b>Home</b>Search first, food types as quick chips, and what's open right now.</figcaption></figure>

        <figure className="slot" id="d-explore"><div className="phone"><Sb /><div className="pg">
          <h5>Restaurants</h5>
          <div className="srch">Search restaurants</div>
          <div className="pills"><span className="a">Open now ✓</span><span>Cuisine ▾</span><span>Area ▾</span><span>Price ▾</span></div>
          <div className="mut" style={{ marginBottom: 4 }}>24 restaurants around Legon</div>
          <div className="row"><div className="th" style={th("#e0802a","#fde2bd")}></div><div><b>Auntie Esi's Waakye</b><div className="mut">Local · Legon campus · 25–35 min</div><span className="open">Open · till 9pm</span></div></div>
          <div className="row"><div className="th" style={th("#c9452e","#f9d2c4")}></div><div><b>Campus Grill House</b><div className="mut">Continental · East Legon · 30–45 min</div><span className="open">Open · till 10pm</span></div></div>
          <div className="row"><div className="th" style={th("#8a5a2b","#f1dcc3")}></div><div><b>Shawarma Spot</b><div className="mut">Snacks · Okponglo · 20–30 min</div><span className="open">Open · till 11pm</span></div></div>
          <div className="row"><div className="th" style={th("#d9a032","#fbecc9")}></div><div><b>Hall Canteen</b><div className="mut">Local · on campus · 15–25 min</div><span className="shut">Opens 6am</span></div></div>
        </div><Tabs on={1} /></div>
        <figcaption><b>Restaurants</b>Every restaurant around Legon, with search and filters for cuisine and area.</figcaption></figure>

        <figure className="slot" id="d-eatery"><div className="phone"><Sb /><div className="pg">
          <div className="dhero"></div>
          <h5 style={{ marginBottom: 2 }}>Auntie Esi's Waakye</h5>
          <div className="mut">Local · ★ 4.6 (52) · <span className="open">Open</span> · 25–35 min · GH₵8 delivery</div>
          <div className="pills" style={{ margin: "10px 0 4px" }}><span className="a">All</span><span>Rice meals</span><span>Sides</span><span>Drinks</span></div>
          <div className="menu">
            <div><span>Waakye with egg &amp; wele<br /><small className="mut">GH₵20</small></span><b className="add">+ Add</b></div>
            <div><span>Waakye special<br /><small className="mut">GH₵35</small></span><b className="add">+ Add</b></div>
            <div><span>Jollof &amp; chicken<br /><small className="mut">GH₵35</small></span><b className="na">Unavailable</b></div>
            <div><span>Kelewele (side)<br /><small className="mut">GH₵10</small></span><b className="add">+ Add</b></div>
            <div><span>Sobolo<br /><small className="mut">GH₵8</small></span><b className="add">+ Add</b></div>
          </div>
        </div><Tabs on={1} /></div>
        <figcaption><b>Menu</b>The restaurant's menu by category, with prices and what's available right now.</figcaption></figure>

        <figure className="slot" id="d-cart"><div className="phone"><Sb /><div className="pg">
          <h5>Your cart</h5>
          <div className="mut" style={{ marginBottom: 4 }}>From Auntie Esi's Waakye</div>
          <div className="crud"><span>Waakye with egg &amp; wele<br /><small>GH₵20 each</small></span><span className="qty"><i>−</i>2<i>+</i></span><b>GH₵40</b></div>
          <div className="crud"><span>Kelewele (side)<br /><small>GH₵10 each</small></span><span className="qty"><i>−</i>1<i>+</i></span><b>GH₵10</b></div>
          <div className="crud"><span>Sobolo<br /><small>GH₵8 each</small></span><span className="qty"><i>−</i>2<i>+</i></span><b>GH₵16</b></div>
          <div className="sum"><div><span>Subtotal</span><b>GH₵66</b></div><div><span>Delivery fee</span><b>GH₵8</b></div><div className="tot"><span>Total</span><b>GH₵74</b></div></div>
          <div className="lbl">Deliver to</div>
          <div className="fld">Hall and room number</div><div className="fld">Phone number</div>
          <div className="send">Place order · GH₵74</div>
        </div><Tabs on={2} /></div>
        <figcaption><b>Cart &amp; checkout</b>Change quantities, see the total worked out by the server, and place the order.</figcaption></figure>

        <figure className="slot" id="d-track"><div className="phone"><Sb /><div className="pg">
          <h5 style={{ marginBottom: 2 }}>Order CH-2041</h5>
          <div className="mut">Auntie Esi's Waakye · 3 items · GH₵74</div>
          <div className="steps">
            <div className="done"><b>Confirmed</b><small>8:02 pm</small></div>
            <div className="done"><b>Preparing</b><small>8:05 pm</small></div>
            <div className="now"><b>Out for delivery</b><small>Arriving in about 12 min</small></div>
            <div><b>Delivered</b></div>
          </div>
          <div className="lbl" style={{ marginTop: 12 }}>After delivery: rate your order</div>
          <div className="stars">★★★★<span>★</span></div>
          <div className="fld tall">Tell others about the food…</div>
          <div className="send">Submit review</div>
        </div><Tabs on={3} /></div>
        <figcaption><b>Order tracking</b>Follow the order from Confirmed to Delivered, then rate and review it.</figcaption></figure>

        <figure className="slot" id="d-login"><div className="phone"><Sb /><div className="pg">
          <div className="logo" style={{ marginTop: 10 }}>Choply</div>
          <h5>Welcome back</h5>
          <p className="mut" style={{ margin: "0 0 10px" }}>Log in to order food and track your deliveries.</p>
          <div className="seg"><span className="a">Log in</span><span>Sign up</span></div>
          <div className="fld">Email or phone</div><div className="fld">Password</div>
          <div className="send">Log in</div>
          <p className="mut" style={{ textAlign: "center", margin: "12px 0 0" }}>New here? <b style={{ color: "#d23a24" }}>Create an account</b></p>
          <div className="lbl" style={{ marginTop: 16 }}>Sign-up also asks for</div>
          <div className="pills"><span>Full name</span><span>Phone number</span></div>
        </div><Tabs on={-1} /></div>
        <figcaption><b>Log in &amp; Sign up</b>Register with name, email, phone and password; log in, edit your profile, log out.</figcaption></figure>

      </div></div>
      <p className="sample">Restaurant names, prices, orders and reviews in these designs are made-up samples. Our real restaurant and menu data replaces them.</p>
    </div></section>
  );
}
