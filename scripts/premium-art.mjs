// Generates the premium home-page artworks (public/featured/*-card.svg) and the
// Basilica / Ivory / Vesper deck backgrounds (public/premium/*.svg). Run: node scripts/premium-art.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const write = (rel, svg) => {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, svg);
};
const f = (n) => Math.round(n * 100) / 100;
const rad = (d) => (d * Math.PI) / 180;

// ---------- shared pieces ----------
const goldDefs = (p) => `
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.gold[0]}"/><stop offset=".5" stop-color="${p.gold[1]}"/><stop offset="1" stop-color="${p.gold[2]}"/>
    </linearGradient>
    <linearGradient id="goldS" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1920" y2="1080">
      <stop offset="0" stop-color="${p.gold[0]}"/><stop offset=".5" stop-color="${p.gold[1]}"/><stop offset="1" stop-color="${p.gold[2]}"/>
    </linearGradient>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch"/>
      <feColorMatrix values="0 0 0 0 ${p.noise} 0 0 0 0 ${p.noise} 0 0 0 0 ${p.noise} 0 0 0 .9 -.25"/>
    </filter>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>`;

const grain = (w, h, o) => `<rect width="${w}" height="${h}" filter="url(#grain)" opacity="${o}"/>`;

const diamond = (x, y, s, fill = "url(#gold)", o = 1) =>
  `<path d="M${x} ${f(y - s)}L${f(x + s * 0.62)} ${y}L${x} ${f(y + s)}L${f(x - s * 0.62)} ${y}Z" fill="${fill}" opacity="${o}"/>`;

function divider(cx, y, half, o = 0.9) {
  return `<g opacity="${o}">
    <path d="M${cx - half} ${y}H${cx - 26}M${cx + 26} ${y}H${cx + half}" stroke="url(#goldS)" stroke-width="1.6" stroke-linecap="round"/>
    ${diamond(cx, y, 9)}
    <circle cx="${cx - 20}" cy="${y}" r="2.4" fill="url(#gold)"/><circle cx="${cx + 20}" cy="${y}" r="2.4" fill="url(#gold)"/>
  </g>`;
}

function frame(w, h, inset = 46, o = 0.7) {
  const corner = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">
      <path d="M0 0H96M0 0V96" stroke="url(#goldS)" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M0 44A44 44 0 0 0 44 0" stroke="url(#goldS)" stroke-width="1.6" fill="none"/>
      <path d="M0 62A62 62 0 0 0 62 0" stroke="url(#goldS)" stroke-width="1" fill="none" opacity=".6"/>
      ${diamond(0, 0, 12)}
      <circle cx="112" cy="0" r="3" fill="url(#gold)"/><circle cx="0" cy="112" r="3" fill="url(#gold)"/>
    </g>`;
  return `<g opacity="${o}">
    <rect x="${inset}" y="${inset}" width="${w - inset * 2}" height="${h - inset * 2}" fill="none" stroke="url(#goldS)" stroke-width="1.6"/>
    <rect x="${inset + 14}" y="${inset + 14}" width="${w - (inset + 14) * 2}" height="${h - (inset + 14) * 2}" fill="none" stroke="url(#goldS)" stroke-width=".9" opacity=".55"/>
    ${corner(inset, inset, 1, 1)}${corner(w - inset, inset, -1, 1)}${corner(inset, h - inset, 1, -1)}${corner(w - inset, h - inset, -1, -1)}
  </g>`;
}

// Equilateral pointed arch window.
function lancet(cx, base, w, h, { fill, stroke = "url(#gold)", sw = 2, tracery = true, o = 1 }) {
  const spring = base - h + 0.866 * w;
  const d = `M${f(cx - w / 2)} ${base}V${f(spring)}A${w} ${w} 0 0 1 ${cx} ${f(spring - 0.866 * w)}A${w} ${w} 0 0 1 ${f(cx + w / 2)} ${f(spring)}V${base}Z`;
  const inner = w * 0.72;
  const ispring = spring + w * 0.06;
  const bars = tracery
    ? `<path d="M${cx} ${f(spring - 0.866 * w + 10)}V${base}" stroke="${stroke}" stroke-width="${sw * 0.6}" opacity=".6"/>
       <path d="M${f(cx - w / 2)} ${f(spring + h * 0.12)}H${f(cx + w / 2)}M${f(cx - w / 2)} ${f(spring + h * 0.42)}H${f(cx + w / 2)}" stroke="${stroke}" stroke-width="${sw * 0.5}" opacity=".45"/>
       <circle cx="${cx}" cy="${f(spring - w * 0.08)}" r="${f(w * 0.17)}" fill="none" stroke="${stroke}" stroke-width="${sw * 0.6}" opacity=".7"/>`
    : "";
  return `<g opacity="${o}"><path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>${bars}</g>`;
}

function rose(cx, cy, R, p, { glow = true, o = 1 } = {}) {
  const petals = [];
  const dots = [];
  const spokes = [];
  for (let i = 0; i < 12; i++) {
    const a = i * 30;
    petals.push(`<ellipse cx="${cx}" cy="${f(cy - R * 0.6)}" rx="${f(R * 0.165)}" ry="${f(R * 0.27)}" transform="rotate(${a} ${cx} ${cy})" fill="${i % 2 ? p.glassB : p.glassA}" fill-opacity=".72" stroke="url(#goldS)" stroke-width="${f(R * 0.012 + 0.8)}"/>`);
    const x = cx + R * 0.86 * Math.sin(rad(a + 15));
    const y = cy - R * 0.86 * Math.cos(rad(a + 15));
    dots.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.06)}" fill="${i % 2 ? p.glassA : p.glassB}" fill-opacity=".8" stroke="url(#goldS)" stroke-width="1.2"/>`);
    spokes.push(`<path d="M${cx} ${cy}L${f(cx + R * Math.sin(rad(a)))} ${f(cy - R * Math.cos(rad(a)))}" stroke="url(#goldS)" stroke-width=".9" opacity=".5"/>`);
  }
  return `<g opacity="${o}">
    ${glow ? `<circle cx="${cx}" cy="${cy}" r="${f(R * 2.1)}" fill="url(#roseGlow)"/>` : ""}
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="${p.glassDeep}" stroke="url(#goldS)" stroke-width="${f(R * 0.02 + 1)}"/>
    <circle cx="${cx}" cy="${cy}" r="${f(R * 0.93)}" fill="none" stroke="url(#goldS)" stroke-width=".9" opacity=".6"/>
    ${spokes.join("")}${petals.join("")}${dots.join("")}
    <circle cx="${cx}" cy="${cy}" r="${f(R * 0.3)}" fill="${p.glassDeep}" stroke="url(#goldS)" stroke-width="${f(R * 0.014 + 0.8)}"/>
    <circle cx="${cx}" cy="${cy}" r="${f(R * 0.15)}" fill="url(#gold)"/>
  </g>`;
}

const roseGlowDef = (color, a = 0.5) => `<radialGradient id="roseGlow"><stop offset="0" stop-color="${color}" stop-opacity="${a}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;

function motes(w, h, n, color, seed = 3, maxR = 2.6) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return `<g fill="${color}">${Array.from({ length: n }, () => `<circle cx="${f(rnd() * w)}" cy="${f(rnd() * h)}" r="${f(0.8 + rnd() * maxR)}" opacity="${f(0.15 + rnd() * 0.5)}"/>`).join("")}</g>`;
}

const svg = (w, h, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n  <defs>${defs}\n  </defs>\n${body}\n</svg>\n`;

// ---------- deck palettes ----------
const PALETTES = {
  basilica: {
    bgTop: "#0b1429", bgMid: "#16284d", bgGlow: "#33538a", glow: "#f1c97d",
    gold: ["#f7e1ad", "#cfa65d", "#8d6a30"], noise: 1, grain: 0.06,
    glassA: "#4a70b8", glassB: "#d79a52", glassDeep: "#101c38", win: ["#2b4678", "#0f1c3a"],
    light: false,
  },
  ivory: {
    bgTop: "#fbf6ea", bgMid: "#f1e6cf", bgGlow: "#fffaf0", glow: "#e9c98a",
    gold: ["#cfa95c", "#a67c34", "#76541f"], noise: 0, grain: 0.07,
    glassA: "#8fb0d0", glassB: "#e3b27c", glassDeep: "#efe2c8", win: ["#e9dcc0", "#f6edd9"],
    light: true,
  },
  vesper: {
    bgTop: "#1f0d1a", bgMid: "#43182f", bgGlow: "#7a3150", glow: "#f0b987",
    gold: ["#f6d9b0", "#d49d68", "#8f5a35"], noise: 1, grain: 0.06,
    glassA: "#a2415f", glassB: "#e8a46a", glassDeep: "#240f1f", win: ["#68284a", "#2a1022"],
    light: false,
  },
};

function deckBase(p, W, H, glowX, glowY) {
  return `
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="${glowX}" cy="${glowY}" r="${H * 0.95}" fill="url(#bgGlow)"/>`;
}
const deckDefs = (p, extra = "") => `${goldDefs(p)}
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.bgTop}"/><stop offset="1" stop-color="${p.bgMid}"/></linearGradient>
    <radialGradient id="bgGlow"><stop offset="0" stop-color="${p.bgGlow}" stop-opacity="${p.light ? 0.9 : 0.55}"/><stop offset="1" stop-color="${p.bgGlow}" stop-opacity="0"/></radialGradient>
    <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.win[0]}"/><stop offset="1" stop-color="${p.win[1]}"/></linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.glow}" stop-opacity="${p.light ? 0.3 : 0.2}"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></linearGradient>
    ${roseGlowDef(p.glow, p.light ? 0.35 : 0.42)}${extra}`;

function deckCover(p) {
  const W = 1920, H = 1080;
  const beams = [-14, -7, 0, 7, 14].map((a) => `<path d="M1480 430L${f(1480 + Math.tan(rad(a - 5)) * 900)} 1080L${f(1480 + Math.tan(rad(a + 5)) * 900)} 1080Z" fill="url(#beam)" opacity=".7"/>`).join("");
  const lancets = [1300, 1480, 1660].map((x, i) => lancet(x, 1010, 118, i === 1 ? 330 : 280, { fill: "url(#win)", sw: 2 })).join("");
  return svg(W, H, deckDefs(p), `${deckBase(p, W, H, 1480, 470)}
  ${beams}
  ${motes(W, H, 46, p.glow, 11)}
  <rect x="1180" y="1010" width="600" height="3" fill="url(#gold)" opacity=".7"/>
  ${lancets}
  ${rose(1480, 450, 235, p)}
  ${frame(W, H)}
  ${divider(310, 985, 230, 0.6)}
  ${grain(W, H, p.grain)}`);
}

function deckSong(p) {
  const W = 1920, H = 1080;
  const side = (x, flip) => `<g transform="${flip ? `translate(${W} 0) scale(-1 1)` : ""}">${lancet(x, 960, 96, 460, { fill: "url(#win)", sw: 1.6, o: p.light ? 0.55 : 0.5 })}${lancet(x + 130, 960, 70, 300, { fill: "url(#win)", sw: 1.4, tracery: false, o: p.light ? 0.4 : 0.35 })}</g>`;
  return svg(W, H, deckDefs(p), `${deckBase(p, W, H, 960, 470)}
  ${motes(W, H, 30, p.glow, 5)}
  ${side(150, false)}${side(150, true)}
  ${rose(960, 112, 46, p, { glow: false, o: 0.95 })}
  ${divider(960, 200, 300, 0.85)}
  ${divider(960, 1000, 260, 0.6)}
  ${frame(W, H)}
  ${grain(W, H, p.grain)}`);
}

function deckContent(p, variant = "left") {
  const W = 1920, H = 1080;
  return svg(W, H, deckDefs(p), `${deckBase(p, W, H, 1500, 420)}
  ${motes(W, H, 24, p.glow, 9)}
  ${lancet(1760, 960, 90, 420, { fill: "url(#win)", sw: 1.6, o: p.light ? 0.5 : 0.45 })}
  ${lancet(1640, 960, 66, 280, { fill: "url(#win)", sw: 1.4, tracery: false, o: p.light ? 0.38 : 0.32 })}
  ${rose(1700, 150, 56, p, { glow: false, o: 0.9 })}
  ${variant === "left" ? divider(560, 285, 480, 0.85) : variant === "centered" ? divider(960, 285, 480, 0.85) : ""}
  ${divider(960, 1000, 260, 0.6)}
  ${frame(W, H)}
  ${grain(W, H, p.grain)}`);
}

function deckImage(p) {
  const W = 1920, H = 1080;
  const x = 0.53 * W, y = 0.18 * H, w = 0.41 * W, h = 0.64 * H;
  return svg(W, H, deckDefs(p), `${deckBase(p, W, H, 1400, 520)}
  ${motes(W, H, 24, p.glow, 13)}
  <circle cx="${x + w / 2}" cy="${y + h / 2}" r="${h * 0.85}" fill="url(#roseGlow)" opacity=".6"/>
  <rect x="${f(x - 22)}" y="${f(y - 22)}" width="${f(w + 44)}" height="${f(h + 44)}" fill="none" stroke="url(#goldS)" stroke-width="1.6" opacity=".85"/>
  <rect x="${f(x - 10)}" y="${f(y - 10)}" width="${f(w + 20)}" height="${f(h + 20)}" fill="none" stroke="url(#goldS)" stroke-width="1" opacity=".5"/>
  ${diamond(f(x - 22), f(y - 22), 10)}${diamond(f(x + w + 22), f(y - 22), 10)}${diamond(f(x - 22), f(y + h + 22), 10)}${diamond(f(x + w + 22), f(y + h + 22), 10)}
  ${divider(300, 285, 250, 0.85)}
  ${divider(300, 1000, 200, 0.6)}
  ${frame(W, H)}
  ${grain(W, H, p.grain)}`);
}

for (const [name, p] of Object.entries(PALETTES)) {
  write(`public/premium/${name}-cover.svg`, deckCover(p));
  write(`public/premium/${name}-song.svg`, deckSong(p));
  write(`public/premium/${name}-content.svg`, deckContent(p));
  write(`public/premium/${name}-centered.svg`, deckContent(p, "centered"));
  write(`public/premium/${name}-plain.svg`, deckContent(p, "plain"));
  write(`public/premium/${name}-image.svg`, deckImage(p));
}

// ---------- home-page cards (1600x900) ----------
const cardP = {
  mass: { gold: ["#fbe7b8", "#d6ab62", "#8d6a30"], noise: 1 },
  rosary: { gold: ["#fbe7b8", "#d6ab62", "#8d6a30"], noise: 1 },
  mercy: { gold: ["#fbe3c0", "#dba56e", "#935d36"], noise: 1 },
};

function massCard() {
  const W = 1600, H = 900;
  const p = cardP.mass;
  const columns = [150, 330, 1270, 1450].map((x, i) => `<rect x="${x - 34}" y="0" width="68" height="720" fill="url(#col)" opacity="${i % 3 === 0 ? 0.55 : 0.8}"/>`).join("");
  const rays = [-300, -170, -60, 60, 170, 300].map((d) => `<path d="M800 280L${800 + d * 0.5} 720L${800 + d * 1.5} 720Z" fill="url(#ray)" opacity=".8"/>`).join("");
  return svg(W, H, `${goldDefs(p)}
    <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150f1a"/><stop offset=".55" stop-color="#2b1d20"/><stop offset="1" stop-color="#3c2a1c"/></linearGradient>
    <radialGradient id="warm"><stop offset="0" stop-color="#f4cf8a" stop-opacity=".75"/><stop offset=".45" stop-color="#e0a85c" stop-opacity=".28"/><stop offset="1" stop-color="#e0a85c" stop-opacity="0"/></radialGradient>
    <linearGradient id="col" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0e0a10"/><stop offset=".5" stop-color="#2a1f28"/><stop offset="1" stop-color="#0e0a10"/></linearGradient>
    <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d595" stop-opacity=".5"/><stop offset="1" stop-color="#f6d595" stop-opacity="0"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b4"/><stop offset=".5" stop-color="#e9b867"/><stop offset="1" stop-color="#a8703a"/></linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3322"/><stop offset="1" stop-color="#1a110c"/></linearGradient>
    <linearGradient id="cloth2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eadcb8"/><stop offset="1" stop-color="#5e4731"/></linearGradient>
    <linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7ecd3"/><stop offset="1" stop-color="#cdb88e"/></linearGradient>`,
  `<rect width="${W}" height="${H}" fill="url(#night)"/>
  <circle cx="800" cy="330" r="560" fill="url(#warm)"/>
  ${columns}
  ${rays}
  ${lancet(800, 700, 300, 560, { fill: "url(#glass)", sw: 4, tracery: false })}
  <path d="M800 190V700M650 330H950" stroke="#3a2412" stroke-width="7" opacity=".55"/>
  <path d="M800 270V500M705 380H895" stroke="url(#goldS)" stroke-width="3" opacity=".0"/>
  <circle cx="800" cy="330" r="46" fill="#fff4d2" opacity=".9"/><circle cx="800" cy="330" r="46" fill="none" stroke="#3a2412" stroke-width="5" opacity=".5"/>
  <path d="M0 700H1600V900H0Z" fill="url(#floor)"/>
  <ellipse cx="800" cy="745" rx="420" ry="46" fill="#f2c986" opacity=".16"/>
  <path d="M470 640H1130V690H470Z" fill="url(#cloth)"/>
  <path d="M470 690H1130V900H470Z" fill="url(#cloth2)"/>
  <path d="M470 690H1130V712H470Z" fill="#000" opacity=".12"/>
  <path d="M470 712V900M1130 712V900" stroke="url(#goldS)" stroke-width="3" opacity=".7"/>
  <rect x="470" y="690" width="660" height="6" fill="url(#gold)" opacity=".8"/>
  <circle cx="800" cy="520" r="36" fill="#fff6dc"/><circle cx="800" cy="520" r="36" fill="none" stroke="url(#goldS)" stroke-width="3"/>
  <path d="M800 505V535M785 520H815" stroke="#c9a05a" stroke-width="3" opacity=".8"/>
  <path d="M728 562H872C872 626 840 654 800 654S728 626 728 562Z" fill="url(#gold)"/>
  <path d="M748 570H790C786 610 770 634 752 640C742 620 742 596 748 570Z" fill="#fff" opacity=".28"/>
  <rect x="788" y="650" width="24" height="46" rx="6" fill="url(#gold)"/>
  <ellipse cx="800" cy="636" rx="22" ry="7" fill="#8d6a30"/>
  <rect x="744" y="684" width="112" height="16" rx="8" fill="url(#gold)"/>
  ${[560, 1040].map((x) => `<rect x="${x - 8}" y="560" width="16" height="130" rx="3" fill="#f3e9d0"/><ellipse cx="${x}" cy="548" rx="10" ry="18" fill="#ffd98a"/><ellipse cx="${x}" cy="548" rx="34" ry="46" fill="url(#warm)"/>`).join("")}
  ${motes(W, H, 60, "#ffe2a0", 21)}
  ${grain(W, H, 0.07)}`);
}

function rosaryCard() {
  const W = 1600, H = 900;
  const p = cardP.rosary;
  const cx = 800, cy = 370, rx = 300, ry = 235;
  const beads = [];
  for (let i = 0; i < 55; i++) {
    const a = (Math.PI * 2 * i) / 55 - Math.PI / 2;
    const big = i % 11 === 0;
    beads.push(`<circle cx="${f(cx + rx * Math.cos(a))}" cy="${f(cy + ry * Math.sin(a))}" r="${big ? 17 : 10.5}" fill="url(#bead)"/>`);
  }
  const stars = motes(W, 560, 70, "#fff0c8", 33, 1.6);
  return svg(W, H, `${goldDefs(p)}
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1330"/><stop offset=".55" stop-color="#1f3263"/><stop offset="1" stop-color="#4a5f93"/></linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ffe2a6" stop-opacity=".5"/><stop offset=".6" stop-color="#ffe2a6" stop-opacity=".12"/><stop offset="1" stop-color="#ffe2a6" stop-opacity="0"/></radialGradient>
    <radialGradient id="bead" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fffbe9"/><stop offset=".45" stop-color="#e2b866"/><stop offset="1" stop-color="#8d6a30"/></radialGradient>
    <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4273"/><stop offset="1" stop-color="#16244a"/></linearGradient>
    <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2a52"/><stop offset="1" stop-color="#0c1530"/></linearGradient>
    <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c9ec" stop-opacity="0"/><stop offset="1" stop-color="#b9c9ec" stop-opacity=".28"/></linearGradient>`,
  `<rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars}
  <circle cx="${cx}" cy="${cy}" r="520" fill="url(#halo)"/>
  <circle cx="${cx}" cy="${cy}" r="400" fill="none" stroke="url(#goldS)" stroke-width="1.4" opacity=".35"/>
  <circle cx="${cx}" cy="${cy}" r="430" fill="none" stroke="url(#goldS)" stroke-width=".8" opacity=".22"/>
  <rect y="470" width="${W}" height="260" fill="url(#mist)"/>
  <path d="M0 690Q260 600 540 665T1100 640T1600 660V900H0Z" fill="url(#h1)"/>
  <path d="M0 770Q380 690 800 760T1600 735V900H0Z" fill="url(#h2)"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#goldS)" stroke-width="2.2" opacity=".85"/>
  ${beads.join("")}
  <path d="M${cx} ${cy + ry}V640" stroke="url(#goldS)" stroke-width="2.4" opacity=".85"/>
  ${[1, 2, 3].map((k) => `<circle cx="${cx}" cy="${cy + ry + 28 * k}" r="${k === 1 ? 12 : 10}" fill="url(#bead)"/>`).join("")}
  <circle cx="${cx}" cy="${cy + ry + 112}" r="16" fill="url(#bead)"/>
  <path d="M${cx - 9} 640H${cx + 9}V684H${cx + 44}V702H${cx + 9}V780H${cx - 9}V702H${cx - 44}V684H${cx - 9}Z" fill="url(#gold)"/>
  <path d="M${cx - 9} 640H${cx - 3}V780H${cx - 9}Z" fill="#fff" opacity=".3"/>
  ${grain(W, H, 0.07)}`);
}

function mercyCard() {
  const W = 1600, H = 900;
  const p = cardP.mercy;
  const cx = 800, cy = 320;
  const halo = [190, 250, 320].map((r, i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#goldS)" stroke-width="${[2.4, 1.4, 0.8][i]}" opacity="${[0.8, 0.5, 0.3][i]}"/>`).join("");
  const sparks = [[420, 160], [1180, 220], [300, 420], [1300, 400], [560, 90], [1060, 100]].map(([x, y]) => diamond(x, y, 10, "#ffe2b0", 0.7)).join("");
  return svg(W, H, `${goldDefs(p)}
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1236"/><stop offset=".55" stop-color="#3b1f4a"/><stop offset="1" stop-color="#6a3050"/></linearGradient>
    <radialGradient id="aura"><stop offset="0" stop-color="#ffd9a8" stop-opacity=".6"/><stop offset=".55" stop-color="#f0a6a0" stop-opacity=".16"/><stop offset="1" stop-color="#f0a6a0" stop-opacity="0"/></radialGradient>
    <linearGradient id="blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f8ff" stop-opacity=".95"/><stop offset=".5" stop-color="#9fc2ee" stop-opacity=".55"/><stop offset="1" stop-color="#9fc2ee" stop-opacity="0"/></linearGradient>
    <linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc6bc" stop-opacity=".95"/><stop offset=".5" stop-color="#e2625f" stop-opacity=".6"/><stop offset="1" stop-color="#e2625f" stop-opacity="0"/></linearGradient>
    <radialGradient id="heart" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ffd0c4"/><stop offset=".5" stop-color="#e0605f"/><stop offset="1" stop-color="#a3304a"/></radialGradient>
    <linearGradient id="cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4560"/><stop offset="1" stop-color="#2d1530"/></linearGradient>`,
  `<rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${motes(W, H, 50, "#ffe6c0", 41, 1.8)}
  <circle cx="${cx}" cy="${cy}" r="560" fill="url(#aura)"/>
  ${halo}
  <path d="M${cx - 30} ${cy + 80}C${cx - 150} 560 ${cx - 320} 640 ${cx - 420} 900H${cx - 90}C${cx - 60} 700 ${cx - 40} 560 ${cx - 6} ${cy + 80}Z" fill="url(#blue)"/>
  <path d="M${cx + 30} ${cy + 80}C${cx + 120} 560 ${cx + 250} 650 ${cx + 340} 900H${cx + 60}C${cx + 50} 700 ${cx + 30} 560 ${cx + 6} ${cy + 80}Z" fill="url(#red)"/>
  <path d="M0 760Q300 690 640 750T1240 720T1600 750V900H0Z" fill="url(#cloud)" opacity=".92"/>
  <path d="M0 830Q420 770 860 825T1600 800V900H0Z" fill="#1d0e24"/>
  <path d="M${cx} ${cy + 95}C${cx - 18} ${cy + 78} ${cx - 120} ${cy + 20} ${cx - 120} ${cy - 50}C${cx - 120} ${cy - 105} ${cx - 62} ${cy - 128} ${cx - 30} ${cy - 96}C${cx - 14} ${cy - 80} ${cx - 4} ${cy - 62} ${cx} ${cy - 56}C${cx + 4} ${cy - 62} ${cx + 14} ${cy - 80} ${cx + 30} ${cy - 96}C${cx + 62} ${cy - 128} ${cx + 120} ${cy - 105} ${cx + 120} ${cy - 50}C${cx + 120} ${cy + 20} ${cx + 18} ${cy + 78} ${cx} ${cy + 95}Z" fill="url(#heart)"/>
  <path d="M${cx - 96} ${cy - 70}C${cx - 90} ${cy - 100} ${cx - 62} ${cy - 108} ${cx - 44} ${cy - 92}" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".4"/>
  <path d="M${cx} ${cy - 50}V${cy + 30}M${cx - 30} ${cy - 18}H${cx + 30}" stroke="#ffe9c4" stroke-width="8" stroke-linecap="round"/>
  ${sparks}
  ${grain(W, H, 0.07)}`);
}

write("public/featured/mass-card.svg", massCard());
write("public/featured/rosary-card.svg", rosaryCard());
write("public/featured/divine-mercy-card.svg", mercyCard());
console.log("premium art generated");
