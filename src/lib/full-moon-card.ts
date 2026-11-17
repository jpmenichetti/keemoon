import { moonLitPath } from "./moon-phase";

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export function wrapText(text: string, width: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    if (line && measure(`${line} ${word}`) <= width) { line += ` ${word}`; continue; }
    if (line) { lines.push(line); line = ""; }
    for (const char of Array.from(word)) {
      if (line && measure(line + char) > width) { lines.push(line); line = ""; }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function fitText(text: string, width: number, height: number, maxSize: number, measure: (text: string, size: number) => number) {
  let size = maxSize;
  let lines = wrapText(text, width, value => measure(value, size));
  while (lines.length * size * 1.2 > height && size > 1) {
    size -= 1;
    lines = wrapText(text, width, value => measure(value, size));
  }
  return { lines, size, height: lines.length * size * 1.2 };
}

export function recentCompletion(plan: { status: string; completed_at: string | null } | null | undefined, now = new Date()) {
  if (plan?.status !== "completed" || !plan.completed_at) return false;
  const elapsed = now.getTime() - new Date(plan.completed_at).getTime();
  return elapsed >= 0 && elapsed <= 7 * 24 * 60 * 60 * 1000;
}

export type CardData = { topic: string; language: string; name: string; weeks: number; bits: number; start: string | null; completed: string | null; highlights: string[] };

// Seeded PRNG so the texture is identical on every render of the card.
function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state |= 0; state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Subtle lunar-surface texture: fine regolith speckle plus soft craters,
// drawn at very low alpha so the paper background stays calm and readable.
export function drawLunarTexture(ctx: CanvasRenderingContext2D, ink: string, seed = 20261117) {
  const rand = mulberry32(seed);
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.015 + rand() * 0.03;
    ctx.fillStyle = ink;
    ctx.fillRect(rand() * CARD_WIDTH, rand() * CARD_HEIGHT, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
  ctx.filter = "blur(2px)";
  for (let i = 0; i < 30; i++) {
    const x = rand() * CARD_WIDTH, y = rand() * CARD_HEIGHT;
    const r = 10 + rand() * 60;
    ctx.globalAlpha = 0.018 + rand() * 0.022;
    ctx.strokeStyle = ink; ctx.lineWidth = 2 + rand() * 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    const shade = ctx.createRadialGradient(x + r * 0.3, y + r * 0.3, r * 0.2, x, y, r);
    shade.addColorStop(0, ink); shade.addColorStop(1, "transparent");
    ctx.globalAlpha = 0.02;
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.filter = "none";
  ctx.globalAlpha = 1;
}

export async function renderFullMoonCard(data: CardData): Promise<Blob> {
  await Promise.all([document.fonts.load('500 48px "Keemoon Card Sans"'), document.fonts.load('400 64px "Keemoon Card Serif"')]);
  if (!document.fonts.check('500 48px "Keemoon Card Sans"') || !document.fonts.check('400 64px "Keemoon Card Serif"')) throw new Error("Card fonts unavailable");
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH; canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const tokens = getComputedStyle(document.documentElement);
  const color = (key: string) => tokens.getPropertyValue(key).trim();
  const sans = '"Keemoon Card Sans"'; const serif = '"Keemoon Card Serif"';
  ctx.fillStyle = color("--background"); ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawLunarTexture(ctx, color("--foreground"));
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  const text = (value: string, y: number, size: number, family = sans, ink = "--foreground") => {
    ctx.font = `${family === sans ? 500 : 400} ${size}px ${family}`;
    ctx.fillStyle = color(ink); ctx.fillText(value, 540, y);
  };
  // Exact crescent identity, scaled from MoonMark's 36px viewBox.
  ctx.save(); ctx.translate(422, 74); ctx.scale(1.2, 1.2); ctx.fillStyle = color("--primary");
  ctx.fill(new Path2D("M27 4a14 14 0 1 0 1 23A12 12 0 0 1 27 4Z")); ctx.restore();
  ctx.textAlign = "left"; ctx.font = `500 32px ${sans}`; ctx.fillStyle = color("--primary"); ctx.fillText("Keemoon", 475, 80); ctx.textAlign = "center";
  // New → crescent → quarter → full, using the shared progress-moon geometry.
  [0, 0.25, 0.5, 1].forEach((fraction, index) => {
    ctx.save();
    ctx.translate(228 + index * 208 - 80, 292 - 80);
    ctx.scale(2.5, 2.5);
    ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fillStyle = color("--secondary"); ctx.fill();
    const litPath = moonLitPath(fraction);
    if (litPath) { ctx.fillStyle = color("--primary"); ctx.fill(new Path2D(litPath)); }
    ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.lineWidth = 1.5; ctx.strokeStyle = color("--primary"); ctx.stroke();
    ctx.restore();
  });
  const es = data.language.toLowerCase().startsWith("es");
  text(es ? "Luna llena" : "Full moon", 451, 38, sans, "--primary");
  const block = (value: string, y: number, height: number, maxSize: number, family = serif) => {
    const layout = fitText(value, 864, height, maxSize, (v, s) => { ctx.font = `400 ${s}px ${family}`; return ctx.measureText(v).width; });
    layout.lines.forEach((line, i) => text(line, y + i * layout.size * 1.2, layout.size, family));
    return layout.height;
  };
  block(data.name, 512, 72, 30, sans);
  const topicLayout = fitText(data.topic, 864, 232, 66, (v, size) => { ctx.font = `400 ${size}px ${serif}`; return ctx.measureText(v).width; });
  topicLayout.lines.forEach((line, i) => text(line, 606 + (232 - topicLayout.height) / 2 + i * topicLayout.size * 1.2, topicLayout.size, serif));
  const numbers = new Intl.NumberFormat(es ? "es-CL" : "en-US");
  text(es ? `${numbers.format(data.weeks)} ${data.weeks === 1 ? "semana" : "semanas"} · ${numbers.format(data.bits)} ${data.bits === 1 ? "píldora completada" : "píldoras completadas"}` : `${numbers.format(data.weeks)} ${data.weeks === 1 ? "week" : "weeks"} · ${numbers.format(data.bits)} ${data.bits === 1 ? "bit completed" : "bits completed"}`, 865, 28);
  const date = (value: string | null) => {
    if (!value) return "";
    const parsed = new Date(value.length === 10 ? value + "T12:00:00" : value);
    return Number.isNaN(parsed.getTime()) ? "" : new Intl.DateTimeFormat(es ? "es-CL" : "en-US", { day: "numeric", month: "short", year: "numeric" }).format(parsed);
  };
  text([date(data.start), date(data.completed)].filter(Boolean).join(" – "), 913, 24, sans, "--muted-foreground");
  if (data.highlights.length) {
    text(es ? "Lo que aprendí" : "What I learned", 989, 24, sans, "--primary");
    let y = 1034;
    for (const highlight of data.highlights.slice(0, 3)) y += block(highlight, y, 52, 25, sans) + 12;
  }
  // Separate text runs preserve the italic origin word in the exported pixels.
  const parts = [es ? "De " : "From ", "kimün", es ? ", 'saber' en mapudungun · keemoon.toolkas.cl" : ", 'knowledge' in Mapudungun · keemoon.toolkas.cl"];
  ctx.font = `400 20px ${sans}`;
  const widths = parts.map((p, i) => { ctx.font = `${i === 1 ? "italic " : ""}400 20px ${sans}`; return ctx.measureText(p).width; });
  let x = (1080 - widths.reduce((a, b) => a + b, 0)) / 2;
  ctx.textAlign = "left"; ctx.fillStyle = color("--muted-foreground");
  parts.forEach((p, i) => { ctx.font = `${i === 1 ? "italic " : ""}400 20px ${sans}`; ctx.fillText(p, x, 1260); x += widths[i] ?? 0; });
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG export failed")), "image/png"));
}

export function downloadCard(file: File) {
  const url = URL.createObjectURL(file); const a = document.createElement("a");
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}