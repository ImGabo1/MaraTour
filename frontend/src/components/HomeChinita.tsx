import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18nProvider";
import "./HomeChinita.css";

type Props = {
  showDate?: boolean;
  ambient?: boolean;
  sound?: boolean;
  particleScale?: number;
  theme?: "auto" | "light" | "dark";
};

type Sample = { ox: number; oy: number; c: string; lc: string };
type Particle = {
  ox: number; oy: number; c: string; lc: string;
  g: Fig;
  x: number; y: number; vx: number; vy: number;
  sx: number; sy: number; ph: number; d: number; r: number; e: number;
};
type Fig = {
  n: "chin" | "mar" | "cua";
  cx: number; cy: number; k: number; st: number;
  o: { g: CanvasRenderingContext2D; w: number; h: number };
  hw: number; hh: number;
  ang: number; shake: number;
  p: Particle[];
  links: [Particle, Particle, number][];
};

const W0 = 1200;
const H0 = 700;
const rnd = Math.random;
const cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** Ajusta solo colores muy claros para que mantengan definición en modo claro sin perder brillo. */
function vividLight(c: string) {
  const [r = 0, g = 0, b = 0] = c.split(",").map(Number);
  const lum = (r * 299 + g * 587 + b * 114) / 1000;
  if (lum > 215) {
    return `${Math.round(r * 0.82 + 24)},${Math.round(g * 0.74 + 14)},${Math.round(b * 0.56)}`;
  }
  return c;
}

function off(w: number, h: number, fn: (g: CanvasRenderingContext2D) => void) {
  const o = document.createElement("canvas");
  o.width = w; o.height = h;
  const g = o.getContext("2d")!;
  g.lineCap = "round";
  g.lineJoin = "round";
  fn(g);
  return { g, w, h };
}

function sample(o: { g: CanvasRenderingContext2D; w: number; h: number }, st: number): Sample[] {
  const d = o.g.getImageData(0, 0, o.w, o.h).data;
  const a: Sample[] = [];
  for (let y = st / 2; y < o.h; y += st) {
    for (let x = st / 2; x < o.w; x += st) {
      const jx = x + (rnd() - 0.5) * st * 0.36;
      const jy = y + (rnd() - 0.5) * st * 0.36;
      const ix = Math.max(0, Math.min(o.w - 1, Math.round(jx)));
      const iy = Math.max(0, Math.min(o.h - 1, Math.round(jy)));
      const i = (iy * o.w + ix) * 4;
      if ((d[i + 3] ?? 0) > 175) {
        const col = `${d[i]},${d[i + 1]},${d[i + 2]}`;
        a.push({ ox: jx - o.w / 2, oy: jy - o.h / 2, c: col, lc: vividLight(col) });
      }
    }
  }
  return a;
}

function buildFigures(particleScale: number) {
  const chin = off(420, 620, (g) => {
    // Resplandor / rayos
    g.strokeStyle = "#E0A100"; g.lineWidth = 7;
    for (let a = 195; a <= 345; a += 9) {
      const r = a * Math.PI / 180;
      const long = a % 18 === 0;
      g.beginPath();
      g.moveTo(200 + Math.cos(r) * 84, 152 + Math.sin(r) * 84);
      g.lineTo(200 + Math.cos(r) * (long ? 156 : 132), 152 + Math.sin(r) * (long ? 156 : 132));
      g.stroke();
    }
    g.strokeStyle = "#F7D45A"; g.lineWidth = 3;
    for (let a = 200; a <= 340; a += 9) {
      const r = a * Math.PI / 180;
      g.beginPath();
      g.moveTo(200 + Math.cos(r) * 86, 152 + Math.sin(r) * 86);
      g.lineTo(200 + Math.cos(r) * 112, 152 + Math.sin(r) * 112);
      g.stroke();
    }
    // Halo exterior
    g.strokeStyle = "#D08900"; g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(200, 154, 82, 90, 0, Math.PI, Math.PI * 2); g.stroke();
    g.strokeStyle = "#F3C84A"; g.lineWidth = 1.8;
    g.beginPath(); g.ellipse(200, 154, 76, 84, 0, Math.PI, Math.PI * 2); g.stroke();

    // Manto (azul profundo)
    g.beginPath();
    g.moveTo(168, 128);
    g.bezierCurveTo(128, 166, 112, 294, 80, 594);
    g.lineTo(320, 594);
    g.bezierCurveTo(288, 294, 272, 166, 232, 128);
    g.closePath();
    g.fillStyle = "#2E7AD0"; g.fill();
    g.strokeStyle = "#C88700"; g.lineWidth = 5.5; g.stroke();

    // Pliegues manto
    g.strokeStyle = "#F0C44A"; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(176, 150); g.bezierCurveTo(146, 196, 132, 312, 104, 576); g.stroke();
    g.beginPath(); g.moveTo(224, 150); g.bezierCurveTo(254, 196, 268, 312, 296, 576); g.stroke();
    g.beginPath(); g.moveTo(200, 184); g.bezierCurveTo(196, 324, 184, 452, 172, 576); g.stroke();
    g.beginPath(); g.moveTo(152, 240); g.bezierCurveTo(140, 340, 128, 450, 120, 570); g.stroke();
    g.beginPath(); g.moveTo(248, 240); g.bezierCurveTo(260, 340, 272, 450, 280, 570); g.stroke();

    // Estrellas/bordados del manto
    g.fillStyle = "#F5D36A";
    ([[118,320],[108,420],[126,500],[150,280],[140,380],[282,320],[292,420],[274,500],[250,280],[260,380],[200,430],[200,520]] as [number,number][]).forEach(([x,y])=>{
      g.beginPath();
      g.moveTo(x,y-5); g.lineTo(x+1.8,y-1.8); g.lineTo(x+5,y); g.lineTo(x+1.8,y+1.8);
      g.lineTo(x,y+5); g.lineTo(x-1.8,y+1.8); g.lineTo(x-5,y); g.lineTo(x-1.8,y-1.8);
      g.closePath(); g.fill();
    });

    // Túnica carmesí tradicional (como la reliquia de la Chinita)
    g.beginPath();
    g.moveTo(174, 212);
    g.bezierCurveTo(166, 334, 152, 460, 138, 588);
    g.lineTo(262, 588);
    g.bezierCurveTo(248, 460, 234, 334, 226, 212);
    g.closePath();
    g.fillStyle = "#9C241B"; g.fill();
    g.strokeStyle = "#E4A825"; g.lineWidth = 3; g.stroke();

    // Decoración dorada de la túnica
    g.fillStyle = "#E6A817"; g.fillRect(148, 472, 104, 9);
    g.fillStyle = "#FFD54F"; g.fillRect(144, 514, 112, 8);
    g.fillStyle = "#F5C642";
    for (let i = 0; i < 5; i++) {
      g.fillRect(196, 362 + i * 22, 8, 8);
      g.fillRect(184, 366 + i * 22, 4, 4);
      g.fillRect(212, 366 + i * 22, 4, 4);
    }
    // cenefa vertical
    g.strokeStyle = "#F3C64A"; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(170, 250); g.lineTo(156, 566); g.stroke();
    g.beginPath(); g.moveTo(230, 250); g.lineTo(244, 566); g.stroke();

    // Velo sobre hombros
    g.fillStyle = "#1E5CB8";
    g.beginPath();
    g.moveTo(168, 130); g.quadraticCurveTo(200, 112, 232, 130);
    g.quadraticCurveTo(224, 172, 200, 184); g.quadraticCurveTo(176, 172, 168, 130);
    g.closePath(); g.fill();
    g.strokeStyle = "#D49500"; g.lineWidth = 2.4; g.stroke();

    // Rostro
    g.fillStyle = "#F2D8C2"; g.beginPath(); g.ellipse(200, 156, 34, 42, 0, 0, 7); g.fill();
    g.strokeStyle = "#C99A74"; g.lineWidth = 2.2; g.stroke();
    g.fillStyle = "#F2BFC0"; g.beginPath(); g.ellipse(200, 162, 20, 22, 0, 0, 7); g.fill();
    // Cejas
    g.strokeStyle = "#7A5A44"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(184, 145); g.quadraticCurveTo(190, 142, 196, 145); g.stroke();
    g.beginPath(); g.moveTo(204, 145); g.quadraticCurveTo(210, 142, 216, 145); g.stroke();
    // Nariz y boca
    g.strokeStyle = "#C99A74"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(200, 152); g.lineTo(198, 162); g.lineTo(202, 162); g.stroke();
    g.strokeStyle = "#B85E56"; g.lineWidth = 1.8;
    g.beginPath(); g.arc(200, 169, 5.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();

    // Corona
    g.fillStyle = "#F0B400";
    g.beginPath();
    g.moveTo(164, 126); g.lineTo(172, 86); g.lineTo(186, 108); g.lineTo(200, 70);
    g.lineTo(214, 108); g.lineTo(228, 86); g.lineTo(236, 126);
    g.closePath(); g.fill();
    g.strokeStyle = "#B87400"; g.lineWidth = 2.2; g.stroke();
    g.fillStyle = "#E83A2A";
    ([[172,90],[200,74],[228,90],[186,110],[214,110]] as [number,number][]).forEach(([x,y]) => { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); });
    g.fillStyle = "#4FC3F7"; g.beginPath(); g.arc(200, 98, 3, 0, 7); g.fill();

    // Niño Jesús (en brazos de la Virgen)
    g.strokeStyle = "#E0A100"; g.lineWidth = 2.8;
    g.beginPath(); g.arc(252, 250, 20, Math.PI, Math.PI * 2); g.stroke();
    for (let a = 200; a <= 340; a += 28) {
      const r = a * Math.PI / 180;
      g.beginPath(); g.moveTo(252 + Math.cos(r) * 20, 250 + Math.sin(r) * 20); g.lineTo(252 + Math.cos(r) * 31, 250 + Math.sin(r) * 31); g.stroke();
    }
    g.fillStyle = "#FFF1CC";
    g.beginPath(); g.ellipse(252, 300, 22, 36, 0.05, 0, 7); g.fill();
    g.strokeStyle = "#D9B44A"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#F0B400"; g.fillRect(236, 302, 32, 6);
    g.fillStyle = "#F4DCC8"; g.beginPath(); g.ellipse(252, 254, 17, 19, 0, 0, 7); g.fill();
    g.strokeStyle = "#C99A74"; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = "#F3C0BE"; g.beginPath(); g.ellipse(252, 258, 9, 10, 0, 0, 7); g.fill();
    g.fillStyle = "#4A2E20";
    g.beginPath(); g.arc(247, 251, 1.9, 0, 7); g.fill();
    g.beginPath(); g.arc(257, 251, 1.9, 0, 7); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(247.8, 250.2, 0.7, 0, 7); g.fill();
    g.beginPath(); g.arc(257.8, 250.2, 0.7, 0, 7); g.fill();
    g.strokeStyle = "#B85E56"; g.lineWidth = 1.3;
    g.beginPath(); g.arc(252, 260, 3.2, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    g.fillStyle = "#F0B400";
    g.beginPath(); g.moveTo(239, 239); g.lineTo(243, 224); g.lineTo(252, 233); g.lineTo(261, 224); g.lineTo(265, 239); g.closePath(); g.fill();
    g.strokeStyle = "#B87400"; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = "#F4DCC8";
    g.beginPath(); g.ellipse(235, 284, 5.5, 7.5, -0.3, 0, 7); g.fill();
    g.strokeStyle = "#D6B08A"; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.ellipse(266, 306, 5, 6.5, 0.4, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = "#D89A00"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(252, 282); g.lineTo(252, 328); g.stroke();

    // Brazos/manos Virgen
    g.fillStyle = "#EDF4FF";
    g.beginPath(); g.ellipse(220, 302, 16, 30, -0.25, 0, 7); g.fill();
    g.strokeStyle = "#C8D8EC"; g.lineWidth = 1.8; g.stroke();
    g.fillStyle = "#F2D8C2"; g.beginPath(); g.ellipse(228, 332, 10, 12, 0.1, 0, 7); g.fill();
    g.strokeStyle = "#C99A74"; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = "#F2D8C2"; g.beginPath(); g.ellipse(184, 320, 10, 13, -0.1, 0, 7); g.fill();
    g.strokeStyle = "#C99A74"; g.lineWidth = 1.4; g.stroke();

    // Rosario / cruz
    g.strokeStyle = "#D83A2A"; g.lineWidth = 5.2; g.beginPath(); g.moveTo(186, 200); g.bezierCurveTo(162, 254, 184, 320, 194, 362); g.stroke();
    // cuentas del rosario
    g.fillStyle = "#F0C24A";
    for (let i=0;i<10;i++){ const t=i/9; const bx=186+(194-186)*t + Math.sin(t*3)*(-10*(1-t)); const by=200+(362-200)*t; g.beginPath(); g.arc(bx,by,2.2,0,7); g.fill(); }
    g.strokeStyle = "#D89A00"; g.lineWidth = 3; g.beginPath(); g.moveTo(194, 362); g.lineTo(194, 396); g.moveTo(183, 374); g.lineTo(205, 374); g.stroke();

    // Base / medialuna
    g.fillStyle = "#D89A00";
    g.beginPath(); g.ellipse(200, 598, 96, 14, 0, 0, Math.PI*2); g.fill();
    g.fillStyle = "#F3CC4A";
    g.beginPath(); g.arc(200, 606, 34, Math.PI, 0); g.quadraticCurveTo(200, 594, 166, 606); g.fill();
  });

  const mar = off(360, 440, (g) => {
    const m = (x: number, y: number, rot: number, c1: string, c2: string, c3: string) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = "#B36326"; g.fillRect(-10, 42, 20, 150);
      g.strokeStyle = "#7D4014"; g.lineWidth = 2.4; g.strokeRect(-10, 42, 20, 150);
      g.beginPath(); g.arc(0, 198, 14, 0, 7); g.fillStyle = "#C97A3A"; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, 0, 56, 70, 0, 0, 7); g.fillStyle = c1; g.fill();
      g.strokeStyle = "#9C6214"; g.lineWidth = 3; g.stroke();
      g.save(); g.clip(); g.lineWidth = 14;
      ([[-22, c2], [12, c3], [44, c2]] as [number, string][]).forEach(([yy, c]) => { g.strokeStyle = c as string; g.beginPath(); g.moveTo(-62, yy as number); g.quadraticCurveTo(0, (yy as number) + 20, 62, yy as number); g.stroke(); });
      g.fillStyle = "#FFF7D6";
      for (let dx = -34; dx <= 34; dx += 17) { g.beginPath(); g.arc(dx, -4, 3.2, 0, 7); g.fill(); }
      g.restore(); g.restore();
    };
    m(112, 130, -0.32, "#EEB814", "#D83464", "#12A2C4");
    m(246, 150, 0.28, "#E682A8", "#EEB814", "#289EE0");
    // Notas musicales y ondas de ritmo doradas (como la referencia)
    const note = (nx: number, ny: number, sc: number, dbl: boolean) => {
      g.save(); g.translate(nx, ny); g.scale(sc, sc);
      g.fillStyle = "#C98910"; g.strokeStyle = "#C98910"; g.lineWidth = 3.2;
      g.beginPath(); g.ellipse(-6, 12, 6, 4.5, -0.3, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-1, 11); g.lineTo(-1, -12);
      if (dbl) {
        g.ellipse(10, 9, 6, 4.5, -0.3, 0, 7); g.fill();
        g.moveTo(15, 8); g.lineTo(15, -15);
        g.moveTo(-1, -12); g.lineTo(15, -15);
      } else {
        g.quadraticCurveTo(8, -9, 10, -2);
      }
      g.stroke(); g.restore();
    };
    note(165, 48, 0.95, true);
    note(272, 68, 0.85, false);
    note(54, 214, 0.8, false);
    g.strokeStyle = "#D49820"; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(34, 154); g.quadraticCurveTo(22, 174, 38, 194); g.stroke();
    g.beginPath(); g.moveTo(318, 134); g.quadraticCurveTo(334, 156, 314, 180); g.stroke();
  });

  const cua = off(250, 450, (g) => {
    g.fillStyle = "#C9752C"; g.beginPath(); g.ellipse(125, 320, 86, 84, 0, 0, 7); g.fill();
    g.strokeStyle = "#7D3F10"; g.lineWidth = 3.5; g.stroke();
    g.beginPath(); g.ellipse(125, 230, 64, 60, 0, 0, 7); g.fillStyle = "#D48438"; g.fill(); g.stroke();
    // mástil y trastes
    g.fillStyle = "#8C4816"; g.fillRect(101, 52, 48, 192);
    g.strokeStyle = "#5C2C0A"; g.lineWidth = 2.4; g.strokeRect(101, 52, 48, 192);
    g.fillStyle = "#E8B030";
    for (let fy = 74; fy <= 198; fy += 24) { g.fillRect(103, fy, 44, 2.8); }
    // clavijero + clavijas
    g.beginPath();
    g.moveTo(99, 18); g.lineTo(99, 56); g.quadraticCurveTo(99, 66, 109, 66); g.lineTo(141, 66); g.quadraticCurveTo(151, 66, 151, 56); g.lineTo(151, 18); g.quadraticCurveTo(151, 8, 141, 8); g.lineTo(109, 8); g.quadraticCurveTo(99, 8, 99, 18); g.closePath();
    g.fillStyle = "#9C521A"; g.fill(); g.stroke();
    g.fillStyle = "#F0C86A";
    [[-12, 26], [-12, 42], [12, 26], [12, 42]].forEach(([dx, dy]) => {
      g.beginPath(); g.arc(125 + dx! * 2.2, dy!, 4.5, 0, 7); g.fill();
    });
    // boca y roseta
    g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(125, 305, 23, 0, 7); g.fill();
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = "#F2B824"; g.lineWidth = 7; g.beginPath(); g.arc(125, 305, 30, 0, 7); g.stroke();
    g.strokeStyle = "#B86E10"; g.lineWidth = 2.8; g.beginPath(); g.arc(125, 305, 41, 0, 7); g.stroke();
    g.fillStyle = "#F2C84A"; g.fillRect(99, 372, 52, 10);
  });

  const small = typeof window !== "undefined" && (window.innerWidth < 700 || (navigator.hardwareConcurrency || 4) <= 4);
  const step = small ? 6 : 5;
  const G: Fig[] = [
    { n: "chin", cx: 600, cy: 338, k: 1.16, st: step, o: chin, hw: 132, hh: 312, ang: 0, shake: 0, p: [], links: [] },
    { n: "mar", cx: 205, cy: 405, k: 1.0, st: step, o: mar, hw: 155, hh: 210, ang: 0, shake: 0, p: [], links: [] },
    { n: "cua", cx: 995, cy: 402, k: 1.0, st: step, o: cua, hw: 105, hh: 215, ang: 0, shake: 0, p: [], links: [] },
  ];

  const parts: Particle[] = [];
  G.forEach((gfig) => {
    sample(gfig.o, gfig.st).forEach((s) => {
      const ang = rnd() * Math.PI * 2;
      const dist = 70 + rnd() * 170;
      const sx0 = cl(gfig.cx + Math.cos(ang) * dist, 30, W0 - 30);
      const sy0 = cl(gfig.cy + Math.sin(ang) * dist, 30, H0 - 30);
      const p: Particle = {
        ...s, g: gfig,
        x: sx0, y: sy0, vx: 0, vy: 0,
        sx: sx0, sy: sy0,
        ph: rnd() * 6.28, d: rnd() * 0.55, r: (1.25 + rnd() * 1.35) * particleScale, e: 0,
      };
      gfig.p.push(p); parts.push(p);
    });
    const cnt = new Map<number, number>();
    for (let i = 0; i < gfig.p.length; i++) {
      for (let j = i + 1; j < gfig.p.length; j++) {
        const a = gfig.p[i]!, b = gfig.p[j]!;
        const dist = Math.hypot(a.ox - b.ox, a.oy - b.oy);
        if (dist < gfig.st * 1.7 && (cnt.get(i) || 0) < 3 && (cnt.get(j) || 0) < 3) {
          gfig.links.push([a, b, dist]);
          cnt.set(i, (cnt.get(i) || 0) + 1);
          cnt.set(j, (cnt.get(j) || 0) + 1);
        }
      }
    }
  });
  return { G, parts };
}

export function HomeChinita(_props: Props) {
  const { lang } = useI18n();
  const theme = _props.theme ?? "auto";
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const capRef = useRef<HTMLParagraphElement | null>(null);
  const stateRef = useRef<any>(null);
  const [soundOn, setSoundOn] = useState(_props.sound ?? true);
  const [cap, setCap] = useState("");

  useEffect(() => {
    setCap(lang === "es" ? "Pasa el cursor sobre las figuras. Toca para activar el sonido." : "Hover over the figures. Tap to enable sound.");
  }, [lang]);

  useEffect(() => {
    const cv = canvasRef.current;
    const wrap = wrapRef.current;
    if (!cv || !wrap) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let S = 1, dpr = 1, P = 0, mx = -999, my = -999;
    let mute = !(_props.sound ?? true);
    let AC: AudioContext | null = null;
    let raf = 0;
    let visible = true;
    const stars = Array.from({ length: 90 }, () => ({ x: rnd() * W0, y: rnd() * H0 * 0.8, ph: rnd() * 6.28, r: 0.6 + rnd() * 1.2 }));

    const { G, parts } = buildFigures(_props.particleScale ?? 1);
    const cuaG = G[2]!;
    const ST = [440, 587.33, 739.99, 493.88];
    const amp = [0, 0, 0, 0];
    const lastS = [0, 0, 0, 0];
    let ring: { t: number } | null = null;
    let lastM = 0;

    const ac = () => {
      if (!AC) { const C = (window.AudioContext || (window as any).webkitAudioContext); if (C) AC = new C(); }
      if (AC && AC.state === "suspended") AC.resume().catch(() => {});
      return AC;
    };
    const tone = (f: number, dur: number, vol: number, type: OscillatorType = "triangle") => {
      if (mute) return; const a = ac(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
    };
    const shaker = () => {
      if (mute) return; const a = ac(); if (!a) return;
      for (let k = 0; k < 3; k++) {
        const b = a.createBuffer(1, a.sampleRate * 0.09, a.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * (1 - i / d.length);
        const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
        f.type = "highpass"; f.frequency.value = 3500; g.gain.value = 0.25;
        s.buffer = b; s.connect(f); f.connect(g); g.connect(a.destination);
        s.start(a.currentTime + k * 0.11);
      }
    };
    const say = (t: string) => { setCap(t); };

    const actChin = () => {
      const gfig = G[0]!; parts.forEach((p) => { if (p.g === gfig) { const dx = p.x - gfig.cx * S, dy = p.y - gfig.cy * S, dist = Math.hypot(dx, dy) || 1; p.vx += dx / dist * (7 + rnd() * 7); p.vy += dy / dist * (7 + rnd() * 7); } });
      ring = { t: performance.now() };
      tone(880, 2.2, 0.12, "sine"); setTimeout(() => tone(1320, 2.4, 0.08, "sine"), 130); setTimeout(() => tone(1760, 2.6, 0.05, "sine"), 260);
      say(lang === "es" ? "La Chinita te bendice el camino." : "La Chinita blesses your path.");
    };
    const actMar = () => { G[1]!.shake = 1; shaker(); say(lang === "es" ? "¡Agita, que suena sabroso!" : "Shake it, feel the rhythm!"); };
    const actCua = (i?: number) => {
      if (i == null) { for (let k = 0; k < 4; k++) setTimeout(() => actCua(k), k * 140); return; }
      amp[i] = 9; tone(ST[i] ?? 440, 1.6, 0.18);
      say(lang === "es" ? "Rasga el cuatro: A · D · F♯ · B" : "Strum the cuatro: A · D · F♯ · B");
    };

    stateRef.current = { actChin, actMar, actCua, ac, getMute: () => mute, setMute: (v: boolean) => { mute = v; } };

    const inG = (gfig: Fig, x: number, y: number) => Math.abs(x - gfig.cx * S) < gfig.hw * gfig.k * S && Math.abs(y - gfig.cy * S) < gfig.hh * gfig.k * S;

    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      const now = performance.now();
      if (inG(G[1]!, mx, my) && now - lastM > 700) { lastM = now; actMar(); }
      const k = cuaG.k * S;
      for (let i = 0; i < 4; i++) {
        const sx = cuaG.cx * S + (-18 + 12 * i) * k;
        if (Math.abs(mx - sx) < 9 * k && my > cuaG.cy * S - 156 * k && my < cuaG.cy * S + 150 * k && now - (lastS[i] ?? 0) > 350) { lastS[i] = now; actCua(i); }
      }
      cv.style.cursor = inG(G[0]!, mx, my) ? "pointer" : "default";
    };
    const onLeave = () => { mx = -999; my = -999; };
    const onClick = () => { if (inG(G[0]!, mx, my)) actChin(); };
    const onDown = () => { ac(); };

    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerleave", onLeave);
    cv.addEventListener("click", onClick);
    cv.addEventListener("pointerdown", onDown, { passive: true });

    let needsSnap = true;
    let lastW = 0;
    let lastH = 0;
    const layout = () => {
      const w = Math.min(W0, wrap.clientWidth);
      const nextS = w / W0;
      if (Math.abs(nextS - S) > 0.001) needsSnap = true;
      S = nextS;
      dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.75);
      const nw = Math.floor(w * dpr);
      const nh = Math.floor(H0 * S * dpr);
      if (nw !== lastW || nh !== lastH) {
        cv.width = nw;
        cv.height = nh;
        lastW = nw;
        lastH = nh;
      }
      cv.style.width = w + "px";
      cv.style.height = (H0 * S) + "px";
    };
    layout();
    const ro = new ResizeObserver(layout); ro.observe(wrap);
    const io = new IntersectionObserver((entries) => { visible = entries[0]?.isIntersecting ?? true; }, { threshold: 0.05 });
    io.observe(cv);

    let lastDraw = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (t - lastDraw < 32) return; // ~30fps para ahorrar CPU
      if (reduce && lastDraw > 0) { return; }
      lastDraw = t;
      const time = t / 1000;
      const r = cv.getBoundingClientRect();
      const vh = window.innerHeight;
      const tg = reduce ? 1 : cl((vh * 0.95 - r.top) / (vh * 0.72), 0, 1);
      P += (tg - P) * (reduce ? 1 : 0.14);

      const siteDark = theme === "light" ? false : theme === "auto" ? document.documentElement.dataset.theme === "dark" : true;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W0 * S, H0 * S);
      ctx.globalCompositeOperation = "source-over";

      // estrellas / destellos de fondo (nítidos en claro y oscuro)
      stars.forEach((s) => {
        const tw = 0.25 + 0.4 * Math.sin(time * 1.6 + s.ph);
        ctx.fillStyle = siteDark
          ? `rgba(255,244,205,${Math.max(0.12, tw)})`
          : `rgba(168,120,24,${0.22 + Math.max(0, tw) * 0.42})`;
        ctx.beginPath(); ctx.arc(s.x * S, s.y * S, s.r * S * 1.0, 0, 7); ctx.fill();
      });

      // halo dorado luminoso
      const c0 = G[0]!;
      const gr = ctx.createRadialGradient(c0.cx * S, (c0.cy - 170) * S, 10 * S, c0.cx * S, (c0.cy - 150) * S, 370 * S);
      const pu = 0.85 + 0.15 * Math.sin(time * 1.6);
      gr.addColorStop(0, siteDark ? `rgba(255,212,96,${0.42 * P * pu})` : `rgba(255,214,96,${0.34 * P * pu})`);
      gr.addColorStop(1, "rgba(255,200,80,0)");
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W0 * S, H0 * S);

      G[1]!.shake *= 0.95; G[1]!.ang = Math.sin(time * 28) * 0.16 * G[1]!.shake;
      const br = 1 + 0.012 * Math.sin(time * 1.4);

      G.forEach((gfig) => {
        const ca = Math.cos(gfig.ang), sa = Math.sin(gfig.ang), k = gfig.k * S * (gfig === c0 ? br : 1);
        gfig.p.forEach((p) => {
          const e = ease(cl((P * 1.45 - p.d) / 0.45, 0, 1)); p.e = e;
          const sx = p.sx * S + Math.sin(time * 0.4 + p.ph) * 14;
          const sy = p.sy * S + Math.cos(time * 0.35 + p.ph) * 14;
          const tx = gfig.cx * S + (p.ox * ca - p.oy * sa) * k;
          const ty = gfig.cy * S + (p.ox * sa + p.oy * ca) * k;
          const dx = sx + (tx - sx) * e; const dy = sy + (ty - sy) * e;
          if (needsSnap) {
            p.x = dx; p.y = dy; p.vx = 0; p.vy = 0;
          } else {
            p.vx += (dx - p.x) * 0.22; p.vy += (dy - p.y) * 0.22;
            const mdx = p.x - mx, mdy = p.y - my, md = Math.hypot(mdx, mdy);
            if (md < 90 * S && md > 0) { const f = (1 - md / (90 * S)) * 2.4; p.vx += mdx / md * f; p.vy += mdy / md * f; }
            p.vx *= 0.76; p.vy *= 0.76; p.x += p.vx; p.y += p.vy;
          }
        });
        const ge = ease(cl(P * 1.2 - 0.2, 0, 1));
        ctx.lineWidth = 0.85;
        gfig.links.forEach(([a, b, dist]) => {
          const dd = Math.hypot(a.x - b.x, a.y - b.y);
          if (dd > dist * k * 2.2) return;
          const alpha = (siteDark ? 0.2 : 0.18) * ge * (1 - dd / (dist * k * 2.2));
          ctx.strokeStyle = siteDark ? `rgba(255,240,200,${alpha})` : `rgba(140,92,20,${alpha})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        });
      });

      needsSnap = false;
      parts.forEach((p, idx) => {
        const tw = 0.72 + 0.28 * Math.sin(time * 2.3 + p.ph);
        const baseR = p.r * S * (0.65 + 0.38 * p.e);
        const a = (0.48 + 0.52 * p.e) * tw;
        if (siteDark) {
          if (idx % 4 === 0) {
            ctx.globalCompositeOperation = "lighter";
            ctx.fillStyle = `rgba(${p.c},${a * 0.28})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, baseR * 2.1, 0, 7); ctx.fill();
            ctx.globalCompositeOperation = "source-over";
          }
          ctx.fillStyle = `rgba(${p.c},${Math.min(0.98, a + 0.12)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, baseR * 1.05, 0, 7); ctx.fill();
          if (p.e > 0.7 && tw > 0.92) {
            ctx.strokeStyle = `rgba(255,250,220,${a * 0.68})`;
            ctx.lineWidth = 0.75 * S;
            ctx.beginPath();
            ctx.moveTo(p.x - baseR * 2.3, p.y); ctx.lineTo(p.x + baseR * 2.3, p.y);
            ctx.moveTo(p.x, p.y - baseR * 2.3); ctx.lineTo(p.x, p.y + baseR * 2.3);
            ctx.stroke();
          }
        } else {
          // Modo claro idéntico al modelo: colores vivos, brillo dorado sutil y destellos blancos
          if (idx % 4 === 0) {
            ctx.fillStyle = `rgba(255,214,96,${a * 0.26})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, baseR * 2.1, 0, 7); ctx.fill();
          }
          ctx.fillStyle = `rgba(${p.lc},${Math.min(0.98, a + 0.14)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, baseR * 1.06, 0, 7); ctx.fill();
          if (p.e > 0.72 && tw > 0.92) {
            ctx.strokeStyle = `rgba(255,248,210,${a * 0.85})`;
            ctx.lineWidth = 0.85 * S;
            ctx.beginPath();
            ctx.moveTo(p.x - baseR * 2.1, p.y); ctx.lineTo(p.x + baseR * 2.1, p.y);
            ctx.moveTo(p.x, p.y - baseR * 2.1); ctx.lineTo(p.x, p.y + baseR * 2.1);
            ctx.stroke();
          }
        }
      });

      // cuerdas del cuatro (vibración)
      if (P > 0.6) {
        const k = cuaG.k * S; const y0 = cuaG.cy * S - 156 * k; const y1 = cuaG.cy * S + 150 * k;
        ctx.lineWidth = 1.8 * S;
        for (let i = 0; i < 4; i++) {
          amp[i] = (amp[i] ?? 0) * 0.96;
          const x = cuaG.cx * S + (-18 + 12 * i) * k;
          ctx.strokeStyle = siteDark ? `rgba(255,243,214,${0.88 * cl((P - 0.6) * 3, 0, 1)})` : `rgba(232,168,24,${0.85 * cl((P - 0.6) * 3, 0, 1)})`;
          ctx.beginPath();
          for (let j = 0; j <= 20; j++) {
            const u = j / 20;
            ctx.lineTo(x + Math.sin(u * Math.PI) * (amp[i] ?? 0) * Math.sin(time * 70 + i) * S, y0 + (y1 - y0) * u);
          }
          ctx.stroke();
        }
      }


      if (ring) {
        const a = (performance.now() - ring.t) / 1200;
        if (a >= 1) ring = null;
        else {
          ctx.strokeStyle = siteDark ? `rgba(255,224,138,${1 - a})` : `rgba(220,156,16,${(1 - a) * 0.88})`;
          ctx.lineWidth = 3 * S;
          ctx.beginPath(); ctx.arc(c0.cx * S, (c0.cy - 60) * S, (30 + a * 420) * S, 0, 7); ctx.stroke();
        }
      }

      ctx.globalCompositeOperation = "source-over";
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerleave", onLeave);
      cv.removeEventListener("click", onClick);
      cv.removeEventListener("pointerdown", onDown);
      if (AC) { try { AC.close(); } catch {} }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, _props.particleScale, theme]);

  useEffect(() => { if (stateRef.current) stateRef.current.setMute(!soundOn); }, [soundOn]);

  const onToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (stateRef.current) { stateRef.current.ac(); stateRef.current.setMute(!next); }
  };

  return (
    <section className="mhc" data-theme={theme === "auto" ? undefined : theme} aria-label={lang === "es" ? "La Chinita, las maracas y el cuatro de Maracaibo" : "La Chinita, maracas and cuatro of Maracaibo"}>
      <div className="mhc__inner">
        <div ref={wrapRef} className="mhc__canvas-wrap">
          <canvas ref={canvasRef} className="mhc__canvas" width={1200} height={640} role="img" aria-label={lang === "es" ? "La Virgen de la Chinita, unas maracas y un cuatro formados por puntos luminosos" : "The Virgin of La Chinita, maracas and a cuatro made of glowing dots"} />
        </div>
        <p ref={capRef} className="mhc__legend" aria-live="polite">{cap}</p>
        <div className="mhc__actions">
          <button type="button" className="mhc__btn" onClick={() => { stateRef.current?.ac(); stateRef.current?.actChin(); }}>{lang === "es" ? "Encender la Chinita" : "Light the Chinita"}</button>
          <button type="button" className="mhc__btn" onClick={() => { stateRef.current?.ac(); stateRef.current?.actMar(); }}>{lang === "es" ? "Agitar las maracas" : "Shake the maracas"}</button>
          <button type="button" className="mhc__btn" onClick={() => { stateRef.current?.ac(); stateRef.current?.actCua(); }}>{lang === "es" ? "Rasgar el cuatro" : "Strum the cuatro"}</button>
          <button type="button" className="mhc__btn" aria-pressed={soundOn} onClick={onToggleSound}>{soundOn ? (lang === "es" ? "Sonido: activado" : "Sound: on") : (lang === "es" ? "Sonido: desactivado" : "Sound: off")}</button>
        </div>
        {(_props.showDate ?? true) && (
          <div className="mhc__date"><span>{lang === "es" ? "18 de noviembre · Día de la Chinita" : "November 18 · Day of La Chinita"}</span></div>
        )}
      </div>
    </section>
  );
}
