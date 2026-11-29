import { useEffect, useRef, useState } from "react";

/* Animated sample live map for the RidePilot card.
   Ported from the "Every driver. Live." section of the ridepilot.org landing page
   (same routes, drivers and sequence), sized for a card and without GSAP. */

const R: Record<string, string> = {
  vt: "M355 528 C430 470 560 430 640 440 C680 446 700 470 704 500",
  tl: "M704 500 C760 470 840 420 905 350",
  lz: "M905 350 C1020 330 1180 380 1320 455",
  tp: "M704 500 C690 540 675 570 668 600",
  trz: "M704 500 C770 540 840 590 890 618 C1010 600 1180 540 1320 455",
  tv: "M330 440 C335 480 345 505 355 528",
  n1: "M640 440 C660 360 700 300 760 240 C800 200 860 180 905 350",
  n2: "M330 440 C260 400 180 380 60 370",
  n3: "M1320 455 C1400 430 1500 440 1640 400",
  n4: "M905 350 C940 260 1000 200 1080 120",
};
const CITY: [string, number, number, number, number?][] = [
  ["Venice", 355, 528, -1],
  ["Trieste", 704, 500, 1],
  ["Ljubljana", 905, 350, 1],
  ["Zagreb", 1320, 455, -1],
  ["Portorož", 668, 600, -1, 1],
  ["Rijeka", 890, 618, 1, 1],
  ["Treviso", 330, 440, -1, 1],
];
const COAST =
  "M-1400 575 C-600 600 150 545 280 560 C320 562 345 545 360 535 C440 505 540 470 640 455 C680 460 705 480 700 505 C680 540 660 570 665 610 C670 680 690 730 720 760 C760 740 800 690 830 650 C850 625 870 615 885 625 C930 680 1000 780 1080 900 C1150 1000 1300 1200 1500 1500";
const B = "#4C8DFF", V = "#B18CFF", A = "#F5B13D", G = "#7BD957", C = "#5CD6FF";
type Car = { r: string; d: number; c: string; p?: number; name: string; fixed?: number };
const CARS: Car[] = [
  { r: "vt", d: 9, c: V, name: "Luka K." },
  { r: "tl", d: 7, c: B, p: 0.5, name: "Matej P." },
  { r: "trz", d: 12, c: C, p: 0.3, name: "Andrea B." },
  { r: "lz", d: 10, c: A, name: "Ivan H.", fixed: 0.9 },
  { r: "tp", d: 14, c: G, name: "Nina Z.", fixed: 0.8 },
];
// View and stroke/label scale: wide for the desktop card, tall for phones.
const DESKTOP = { vb: "170 -18 1250 1022", u: 2.1 };
const PHONE = { vb: "80 120 1390 800", u: 3.3 };
const PHONE_QUERY = "(max-width: 767px)";
const NS = "http://www.w3.org/2000/svg";

function mapMarkup(U: number): string {
  let h = `<path class="sea" d="${COAST} L1500 2400 L-1400 2400Z"/><path class="coast" stroke-width="${1.2 * U}" d="${COAST}"/>`;
  for (let i = 0; i < 7; i++) {
    const y = -300 + i * 150;
    h += `<path class="contour" stroke-width="${U}" d="M-800 ${y} C-200 ${y - 90} 300 ${y + 70} 800 ${y - 40} S1700 ${y + 60} 2300 ${y - 50}"/>`;
  }
  ["n1", "n2", "n3", "n4"].forEach((k) => (h += `<path class="road" stroke-width="${2 * U}" d="${R[k]}"/>`));
  ["vt", "tl", "lz", "tp", "trz", "tv"].forEach((k, i) => {
    h += `<path class="road" stroke-width="${4 * U}" d="${R[k]}"/><path class="rtg" pathLength="1" stroke-dasharray="1" style="transition-delay:${i * 0.1}s" stroke-width="${9 * U}" d="${R[k]}"/><path class="rt" data-route="${k}" pathLength="1" stroke-dasharray="1" style="transition-delay:${i * 0.1}s" stroke-width="${1.8 * U}" d="${R[k]}"/>`;
  });
  h += `<path class="otw-line" pathLength="1" stroke-dasharray="1" stroke-width="${2.4 * U}" d="M1320 455 C1300 400 1250 370 1210 392"/>`;
  h += `<g class="otw-pick"><circle cx="1210" cy="392" r="${6 * U}" fill="#7BD957"/><circle class="ring" cx="1210" cy="392" r="${9 * U}" stroke-width="${1.5 * U}" style="stroke:#7BD957"/><text x="${1210 - 10 * U}" y="${392 - 14 * U}" text-anchor="end" font-weight="600" font-size="${12 * U}" fill="#7BD957">14:20 pick-up</text></g>`;
  CITY.forEach((c) => {
    const minor = c[4];
    const s = (minor ? 5 : 8) * U;
    h +=
      `<g class="city">` +
      (minor ? "" : `<circle class="ring" cx="${c[1]}" cy="${c[2]}" r="${9 * U}" stroke-width="${1.5 * U}" style="animation-delay:-${(c[1] % 7) / 3}s"/>`) +
      `<rect class="sq" x="${c[1] - s}" y="${c[2] - s}" width="${2 * s}" height="${2 * s}" rx="${2.5 * U}" stroke-width="${1.5 * U}"/>` +
      `<text x="${c[1] + c[3] * 14 * U}" y="${c[2] + (minor ? 22 : 26) * U}" text-anchor="${c[3] < 0 ? "end" : "start"}" font-size="${(minor ? 11.5 : 14) * U}"${minor ? ' opacity=".6"' : ""}>${c[0]}</text></g>`;
  });
  return h + '<g class="cars"></g>';
}

export default function RidePilotLiveMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.matchMedia(PHONE_QUERY).matches);

  useEffect(() => {
    const mq = window.matchMedia(PHONE_QUERY);
    const onChange = () => setPhone(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const svg = svgRef.current;
    if (!wrap || !svg) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const U = (phone ? PHONE : DESKTOP).u;
    svg.innerHTML = mapMarkup(U);
    const g = svg.querySelector(".cars") as SVGGElement;
    const mk = (tag: string) => document.createElementNS(NS, tag);
    const cars = CARS.map((c) => {
      const base = svg.querySelector(`[data-route="${c.r}"]`) as SVGPathElement;
      const len = base.getTotalLength();
      const t1 = mk("path"), t2 = mk("path"), halo = mk("circle"), head = mk("circle");
      [t1, t2].forEach((t, i) => {
        t.setAttribute("d", R[c.r]);
        t.setAttribute("pathLength", "1");
        t.setAttribute("class", "trail");
        t.setAttribute("stroke", c.c);
        t.setAttribute("stroke-width", String((i ? 2.6 : 9) * U));
        t.setAttribute("opacity", i ? "1" : ".25");
        g.appendChild(t);
      });
      halo.setAttribute("r", String(11 * U));
      halo.setAttribute("fill", c.c);
      halo.setAttribute("opacity", ".3");
      head.setAttribute("r", String(4.5 * U));
      head.setAttribute("fill", "#fff");
      head.setAttribute("stroke", c.c);
      head.setAttribute("stroke-width", String(2 * U));
      g.appendChild(halo);
      g.appendChild(head);
      const lbl = mk("g");
      lbl.setAttribute("class", "lbl");
      const w = (c.name.length * 7.4 + 18) * U;
      lbl.innerHTML = `<rect x="${-w / 2}" y="${-38 * U}" width="${w}" height="${22 * U}" rx="${6 * U}" stroke-width="${U}"/><text y="${-23 * U}" text-anchor="middle" font-size="${12 * U}">${c.name}</text>`;
      g.appendChild(lbl);
      return { base, len, t1, t2, halo, head, lbl, dur: c.d, ph: c.p || 0, fixed: c.fixed };
    });
    const tick = (time: number) => {
      cars.forEach((c) => {
        const raw = c.fixed != null ? c.fixed : (time / 1000 / c.dur + c.ph) % 2;
        const fwd = raw <= 1;
        const t = fwd ? raw : 2 - raw;
        const e = t * t * (3 - 2 * t);
        const p = c.base.getPointAtLength(e * c.len);
        c.head.setAttribute("cx", String(p.x));
        c.head.setAttribute("cy", String(p.y));
        c.halo.setAttribute("cx", String(p.x));
        c.halo.setAttribute("cy", String(p.y));
        const seg = Math.min(0.14, fwd ? e : 1 - e);
        const off = fwd ? seg - e : -e;
        [c.t1, c.t2].forEach((tr) => {
          tr.setAttribute("stroke-dasharray", seg + " 3");
          tr.setAttribute("stroke-dashoffset", String(off));
        });
        c.lbl.setAttribute("transform", `translate(${p.x} ${p.y})`);
      });
    };
    tick(5200);
    if (reduce) {
      wrap.classList.add("rpm-static");
      return;
    }
    let raf = 0;
    let visible = false;
    const loop = (now: number) => {
      tick(now);
      // Slow zoom-out while the card scrolls through the window, as on ridepilot.org.
      const r = wrap.getBoundingClientRect();
      const prog = Math.max(0, Math.min(1, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
      svg.style.transform = phone ? "" : `scale(${(1.12 - 0.12 * prog).toFixed(4)})`;
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    const io = new IntersectionObserver(
      (en) => {
        visible = en[0].isIntersecting;
        wrap.classList.toggle("rpm-run", visible);
        if (visible) wrap.classList.add("rpm-seen");
        if (visible && !raf) raf = requestAnimationFrame(loop);
      },
      { threshold: 0.25 },
    );
    io.observe(wrap);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [phone]);

  return (
    <div className="rpm" ref={wrapRef}>
      <svg ref={svgRef} className="rpm-map" viewBox={(phone ? PHONE : DESKTOP).vb} preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sample live map from RidePilot with drivers moving between Venice, Trieste, Ljubljana and Zagreb" />
      <div className="rpm-ui rpm-glass rpm-drivers" aria-hidden="true">
        <div className="rpm-h">On duty <span>Live</span></div>
        <div className="rpm-row" style={{ color: V }}><i /><b>Luka K.</b><small>On board</small></div>
        <div className="rpm-row" style={{ color: B }}><i /><b>Matej P.</b><small>Trip started</small></div>
        <div className="rpm-row" style={{ color: C }}><i /><b>Andrea B.</b><small>Trip started</small></div>
        <div className="rpm-row" style={{ color: A }}><i /><b>Ivan H.</b><small>Dropping off</small></div>
        <div className="rpm-row" style={{ color: G }}><i /><b>Nina Z.</b><small>Free</small></div>
      </div>
      <div className="rpm-dock">
      <div className="rpm-ui rpm-glass rpm-flight" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16"><path d="M3 15l18-6-7 11-3-5z M11 15l10-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span>FR 1294 delayed 35 min<small>Pick-up time stays until you change it</small></span>
      </div>
      <div className="rpm-ui rpm-glass rpm-otw" aria-hidden="true">
        <div className="rpm-k">"On the way" suggestion</div>
        <div className="rpm-t">Give the 14:20 Zagreb pick-up to Ivan H.</div>
        <p>He drops off <b>nearby at 13:55</b>. No car sent from the office.</p>
        <span className="rpm-btn">Assign Ivan H.</span>
      </div>
      </div>
      <span className="rpm-sample">Sample data</span>
    </div>
  );
}
