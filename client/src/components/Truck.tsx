/** One colour per member: their truck and their parts on the build map. */
const COLOR: Record<string, string> = { wendy: "#c0267a", joseph: "#b3261e", roland: "#2f62d9", gladys: "#0e9384", marcia: "#d97a00" };
export const colorOf = (slug: string) => COLOR[slug] ?? "#6b5f57";

/*
 * A full-size pickup truck (our own drawing, no maker's badge), in two views:
 * SideTruck for the build lanes and TopTruck for the winding roadmap.
 */

/** Side view, facing right. `moving` spins the wheels and puffs exhaust (CSS, respects reduced motion). */
export function SideTruck({ color = "#b3261e", moving = false, label }: { color?: string; moving?: boolean; label?: string }) {
  const id = "tk" + color.replace(/[^a-z0-9]/gi, "");
  return (
    <span className={"truck" + (moving ? " moving" : "")} role="img" aria-label={label}>
      <span className="truck-puffs" aria-hidden="true"><i /><i /><i /></span>
      <svg viewBox="0 0 120 56" width="120" height="56" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".78" /><stop offset=".45" stopColor={color} /><stop offset="1" stopColor="#000" stopOpacity=".35" />
          </linearGradient>
        </defs>
        <g className="truck-body">
          {/* bed and cab */}
          <path d="M6 22 H52 V18 Q52 15 55 15 H70 Q75 15 78 18 L88 28 H104 Q112 28 113 34 V40 Q113 43 110 43 H8 Q5 43 5 40 V24 Q5 22 6 22 Z" fill={`url(#${id})`} />
          <path d="M6 22 H52 V18 Q52 15 55 15 H70 Q75 15 78 18 L88 28 H104 Q112 28 113 34 V40 Q113 43 110 43 H8 Q5 43 5 40 V24 Q5 22 6 22 Z" fill="none" stroke="#0006" strokeWidth=".8" />
          {/* bed rail and tailgate line */}
          <path d="M6 24.5 H51" stroke="#fff6" strokeWidth="1.2" />
          <path d="M9 25 V40" stroke="#0004" strokeWidth="1" />
          {/* windows */}
          <path d="M57 18.5 H67 V28 H57 Z" fill="#cfe9ff" opacity=".92" />
          <path d="M70 18.5 H72 Q74 18.5 76 20.5 L83.5 28 H70 Z" fill="#cfe9ff" opacity=".92" />
          <path d="M59 20 l4 0" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity=".8" />
          {/* door, handle, mirror */}
          <path d="M68.5 18.5 V41 M55 30 H88" stroke="#0004" strokeWidth=".9" />
          <rect x="62" y="31.5" width="4" height="1.4" rx=".7" fill="#0007" />
          <path d="M83 26 h4 v3 h-3 z" fill="#1c1714" />
          {/* grille, headlight, bumpers */}
          <rect x="108" y="31" width="5" height="6" rx="1" fill="#1c1714" />
          <path d="M104 30 h6 l1 3 h-7 z" fill="#fff6c2" className="truck-light" />
          <rect x="104" y="40" width="11" height="4" rx="1.5" fill="#cfc8c0" />
          <rect x="3" y="40" width="9" height="4" rx="1.5" fill="#cfc8c0" />
          <rect x="4.5" y="27" width="2" height="4" rx=".6" fill="#ff4d3d" />
          {/* wheel arches */}
          <path d="M18 43 a12 12 0 0 1 24 0 M80 43 a12 12 0 0 1 24 0" fill="#1c1714" />
        </g>
        {/* exhaust pipe */}
        <rect x="1" y="41" width="5" height="2" rx="1" fill="#6b5f57" />
        <Wheel cx={30} /><Wheel cx={92} />
      </svg>
    </span>
  );
}

function Wheel({ cx }: { cx: number }) {
  return (
    <g className="truck-wheel" style={{ transformOrigin: `${cx}px 44px` }}>
      <circle cx={cx} cy="44" r="10" fill="#1c1714" />
      <circle cx={cx} cy="44" r="5.6" fill="#b9b2aa" />
      <path d={`M${cx} 38.8 V49.2 M${cx - 5.2} 44 H${cx + 5.2} M${cx - 3.7} 40.3 L${cx + 3.7} 47.7 M${cx + 3.7} 40.3 L${cx - 3.7} 47.7`} stroke="#6b5f57" strokeWidth="1.3" />
      <circle cx={cx} cy="44" r="1.8" fill="#1c1714" />
    </g>
  );
}

/** Seen from above, pointing right: cab at the front, open bed at the back. */
export function TopTruck({ color = "#b3261e" }: { color?: string }) {
  return (
    <svg viewBox="0 0 72 34" width="72" height="34" aria-hidden="true">
      <ellipse cx="36" cy="18" rx="33" ry="14" fill="#0003" />
      {/* tyres */}
      <rect x="10" y="1" width="12" height="5" rx="2" fill="#1c1714" /><rect x="50" y="1" width="12" height="5" rx="2" fill="#1c1714" />
      <rect x="10" y="28" width="12" height="5" rx="2" fill="#1c1714" /><rect x="50" y="28" width="12" height="5" rx="2" fill="#1c1714" />
      {/* body */}
      <rect x="3" y="4.5" width="66" height="25" rx="5" fill={color} stroke="#0006" strokeWidth=".8" />
      {/* open bed */}
      <rect x="6" y="7.5" width="27" height="19" rx="2" fill="#2b2420" />
      <path d="M9 11h21M9 17h21M9 23h21" stroke="#4a3f38" strokeWidth="1.2" />
      {/* cab roof and glass */}
      <rect x="36" y="7" width="15" height="20" rx="3" fill="#0002" />
      <path d="M35 9 h2.5 v16 H35 Z" fill="#cfe9ff" opacity=".85" />
      <path d="M51 7.5 Q56 17 51 26.5 L55.5 25.5 Q59 17 55.5 8.5 Z" fill="#cfe9ff" opacity=".92" />
      {/* hood, mirrors, headlights */}
      <path d="M58 9 Q66 10 67 17 Q66 24 58 25" fill="none" stroke="#0004" strokeWidth="1" />
      <rect x="50" y="2.5" width="3.5" height="3" rx="1" fill="#1c1714" /><rect x="50" y="28.5" width="3.5" height="3" rx="1" fill="#1c1714" />
      <path d="M66 8.5 l2.5 2M66 25.5 l2.5 -2" stroke="#fff6c2" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M3.5 8 v3M3.5 23 v3" stroke="#ff4d3d" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
