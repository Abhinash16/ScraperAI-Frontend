// "Upload your logo and we do the rest": everything the dashboard needs from
// one picture, worked out in the browser. Nothing is uploaded until saved.
//   logo      trimmed and resized, as a PNG
//   logoDark  the same with its black or grey parts white (only when the
//             background is see-through)
//   icon      square: the symbol in front of the name, the whole logo when
//             it's already compact, else the company's initial
//   colors    the strongest colours, best first
import { contrast, luminance, toHex, toRgb } from "@/utils/brandColors";

export const ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml";
const MAX_FILE = 10 * 1024 * 1024;
const WORK = 900; // px, longest side while reading
const LOGO_BOX = { width: 800, height: 240 };
const ICON = 256;
const MAX_UPLOAD = 512 * 1024; // the server's limit
const WHITE = [255, 255, 255];

const canvasOf = (width, height) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  return c;
};

const context = (canvas) => {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  return ctx;
};

const toBlob = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("We couldn't read this picture. Try a PNG."))), "image/png"),
  );

// A PNG the server accepts: photos can be too heavy at full size
async function pngUnderLimit(canvas) {
  let current = canvas;
  for (let i = 0; i < 6; i++) {
    const blob = await toBlob(current);
    if (blob.size <= MAX_UPLOAD) return blob;
    const smaller = canvasOf(current.width * 0.7, current.height * 0.7);
    context(smaller).drawImage(current, 0, 0, smaller.width, smaller.height);
    current = smaller;
  }
  throw new Error("This picture is too detailed. Use a simpler version of the logo.");
}

// SVGs are only ever drawn as pictures here, so nothing in them can run
async function readFile(file, maxSide) {
  if (!file || !ACCEPT.split(",").includes(file.type)) throw new Error("Choose a PNG, JPG, WebP or SVG picture.");
  if (file.size > MAX_FILE) throw new Error("This picture is over 10 MB. Choose a smaller one.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("We couldn't open this picture. Try saving it as a PNG."));
      el.src = url;
    });
    const w = img.naturalWidth || 600;
    const h = img.naturalHeight || 600;
    // SVGs stay sharp when made bigger; other pictures don't
    const scale = file.type === "image/svg+xml" ? maxSide / Math.max(w, h) : Math.min(1, maxSide / Math.max(w, h));
    const canvas = canvasOf(w * scale, h * scale);
    context(canvas).drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const distance = (d, i, c) => Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]);

// The solid background colour, or null when it's see-through (or a photo)
function backgroundOf({ data, width, height }) {
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((p) => p * 4);
  if (corners.some((i) => data[i + 3] < 250)) return null;
  const first = [data[0], data[1], data[2]];
  return corners.every((i) => distance(data, i, first) < 24) ? first : null;
}

const isInk = (data, i, background) => data[i + 3] > 24 && (!background || distance(data, i, background) > 48);

function boundsOf({ data, width, height }, background) {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isInk(data, (y * width + x) * 4, background)) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

function crop(canvas, box) {
  const out = canvasOf(box.width, box.height);
  context(out).drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, out.width, out.height);
  return out;
}

const pixelsOf = (canvas) => context(canvas).getImageData(0, 0, canvas.width, canvas.height);

function hsl(r, g, b) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: h * 60, s, l };
}

// The logo's colours, strongest first; its main neutral when it has none
function colorsOf({ data }, background) {
  const buckets = new Map();
  let neutral = null;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200 || !isInk(data, i, background)) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const b = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    b.n += 1;
    b.r += data[i];
    b.g += data[i + 1];
    b.b += data[i + 2];
    buckets.set(key, b);
  }
  const all = [...buckets.values()].map((b) => ({ n: b.n, rgb: [b.r / b.n, b.g / b.n, b.b / b.n] }));
  // A logo on a coloured tile: the tile is part of the brand
  if (background) all.push({ n: data.length / 16, rgb: background });
  const groups = [];
  all
    .sort((a, b) => b.n - a.n)
    .forEach(({ n, rgb }) => {
      const { h, s, l } = hsl(...rgb);
      if (s < 0.18 || l < 0.08 || l > 0.94) {
        if (l < 0.6 && (!neutral || n > neutral.n)) neutral = { n, rgb };
        return;
      }
      const near = groups.find((g) => Math.min(Math.abs(g.h - h), 360 - Math.abs(g.h - h)) < 22 && Math.abs(g.l - l) < 0.22);
      if (near) near.n += n;
      else groups.push({ n, rgb, h, l, s });
    });
  const total = groups.reduce((sum, g) => sum + g.n, 0);
  // Blurred edges give faint shades of a main colour: not colours of their own
  const edgeOf = (g) => groups.some((m) => m.n * 0.2 > g.n && Math.min(Math.abs(m.h - g.h), 360 - Math.abs(m.h - g.h)) < 30);
  const colors = groups
    .filter((g) => g.n > total * 0.03 && !edgeOf(g))
    .sort((a, b) => b.n * (0.4 + b.s) - a.n * (0.4 + a.s))
    .slice(0, 5)
    .map((g) => toHex(g.rgb));
  return colors.length ? colors : neutral ? [toHex(neutral.rgb)] : [];
}

// Black or dark grey parts → white (or white parts → dark), colours kept.
// null when nothing would change.
function recolorNeutrals(canvas, toLight) {
  const out = crop(canvas, { x: 0, y: 0, width: canvas.width, height: canvas.height });
  const image = pixelsOf(out);
  const { data } = image;
  let changed = 0;
  let seen = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    seen += 1;
    const { s, l } = hsl(data[i], data[i + 1], data[i + 2]);
    const spread = Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
    if (toLight ? !(l < 0.45 && (s < 0.35 || spread < 30)) : !(l > 0.8 && spread < 30)) continue;
    const v = toLight ? 255 - Math.round(l * 60) : 30;
    data[i] = data[i + 1] = data[i + 2] = v;
    changed += 1;
  }
  if (changed < seen * 0.02) return null;
  context(out).putImageData(image, 0, 0);
  return out;
}

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

// A symbol before (or after) the name: roughly square, and set apart from
// the letters by a clearly wider gap, or clearly taller than them
function symbolOf(canvas, background) {
  const image = pixelsOf(canvas);
  const { data, width, height } = image;
  const parts = [];
  let start = -1;
  for (let x = 0; x <= width; x++) {
    let ink = false;
    for (let y = 0; x < width && y < height && !ink; y++) ink = isInk(data, (y * width + x) * 4, background);
    if (ink && start < 0) start = x;
    if (!ink && start >= 0) {
      parts.push({ x: start, end: x });
      start = -1;
    }
  }
  if (parts.length < 2) return null;
  const gaps = parts.slice(1).map((p, i) => p.x - parts[i].end);
  const boxOf = (p) => {
    const strip = crop(canvas, { x: p.x, y: 0, width: p.end - p.x, height });
    const b = boundsOf(pixelsOf(strip), background);
    return b && { x: p.x + b.x, y: b.y, width: b.width, height: b.height };
  };
  for (const side of ["first", "last"]) {
    const first = side === "first";
    const box = boxOf(first ? parts[0] : parts[parts.length - 1]);
    if (!box) continue;
    const ratio = box.width / box.height;
    if (ratio < 0.6 || ratio > 1.6 || box.height < height * 0.6) continue;
    const gap = first ? gaps[0] : gaps[gaps.length - 1];
    const others = first ? gaps.slice(1) : gaps.slice(0, -1);
    const letters = (first ? parts.slice(1) : parts.slice(0, -1)).map(boxOf).filter(Boolean);
    const taller = box.height > Math.max(...letters.map((l) => l.height)) * 1.12;
    const apart = others.length ? gap > median(others) * 1.8 && gap >= Math.max(...others) : gap > height * 0.12;
    if (taller || apart) return box;
  }
  return null;
}

function squareIcon(canvas, box, background) {
  const out = canvasOf(ICON, ICON);
  const ctx = context(out);
  if (background) {
    ctx.fillStyle = toHex(background);
    ctx.fillRect(0, 0, ICON, ICON);
  }
  const room = ICON * (background ? 0.76 : 0.92);
  const scale = room / Math.max(box.width, box.height);
  const w = box.width * scale;
  const h = box.height * scale;
  ctx.drawImage(canvas, box.x, box.y, box.width, box.height, (ICON - w) / 2, (ICON - h) / 2, w, h);
  return out;
}

function initialIcon(name, color) {
  const out = canvasOf(ICON, ICON);
  const ctx = context(out);
  const r = ICON * 0.22;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(ICON, 0, ICON, ICON, r);
  ctx.arcTo(ICON, ICON, 0, ICON, r);
  ctx.arcTo(0, ICON, 0, 0, r);
  ctx.arcTo(0, 0, ICON, 0, r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = contrast(toRgb(color), WHITE) >= 3 ? "#ffffff" : "#121c31";
  ctx.font = `500 ${ICON * 0.6}px "DM Sans Variable", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const letter = ([...String(name || "").trim()][0] || "•").toUpperCase();
  const m = ctx.measureText(letter);
  ctx.fillText(letter, ICON / 2, ICON / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return out;
}

const fit = (canvas, { width, height }) => {
  const scale = Math.min(1, width / canvas.width, height / canvas.height);
  if (scale === 1) return canvas;
  const out = canvasOf(canvas.width * scale, canvas.height * scale);
  context(out).drawImage(canvas, 0, 0, out.width, out.height);
  return out;
};

// → { logo, logoDark, icon (Blobs; logoDark may be null), colors: [hex],
//     iconFrom: "symbol" | "logo" | "initial" }
export async function brandFromLogo(file, companyName) {
  const raw = await readFile(file, WORK);
  const image = pixelsOf(raw);
  const background = backgroundOf(image);
  const box = boundsOf(image, background);
  if (!box) throw new Error("This picture looks empty. Choose another one.");
  const art = crop(raw, box);
  const artPixels = pixelsOf(art);
  const colors = colorsOf(artPixels, background);

  // A coloured tile keeps its edge; white margins go
  const tile = background && luminance(background) < 0.85;
  let logo = tile ? raw : art;
  let logoDark = null;
  if (!background) {
    const ink = recolorNeutrals(art, false);
    // Mostly white on nothing: made for dark backgrounds, so make a dark one
    if (ink && !colors.some((c) => contrast(toRgb(c), WHITE) >= 2) && brightness(artPixels) > 0.75) {
      logoDark = art;
      logo = ink;
    } else {
      logoDark = recolorNeutrals(art, true);
    }
  }

  const whole = { x: 0, y: 0, width: art.width, height: art.height };
  const ratio = art.width / art.height;
  const symbol = ratio > 1.35 ? symbolOf(art, background) : null;
  const source = logoDark === art ? logo : art;
  let icon;
  let iconFrom;
  if (ratio <= 1.35 && ratio >= 0.7) {
    icon = squareIcon(source, whole, tile ? background : null);
    iconFrom = "logo";
  } else if (symbol) {
    icon = squareIcon(source, symbol, tile ? background : null);
    iconFrom = "symbol";
  } else {
    icon = initialIcon(companyName, colors[0] || "#1e232c");
    iconFrom = "initial";
  }

  return {
    logo: await pngUnderLimit(fit(logo, LOGO_BOX)),
    logoDark: logoDark ? await pngUnderLimit(fit(logoDark, LOGO_BOX)) : null,
    icon: await pngUnderLimit(icon),
    iconFrom,
    colors,
  };
}

function brightness({ data }) {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 128) continue;
    sum += (data[i] + data[i + 1] + data[i + 2]) / 765;
    n += 1;
  }
  return n ? sum / n : 0;
}

// One picture on its own: resized, and as a PNG
export async function brandImage(kind, file) {
  const raw = await readFile(file, WORK);
  if (kind === "logo" || kind === "logoDark") return pngUnderLimit(fit(raw, LOGO_BOX));
  const size = kind === "favicon" ? 64 : ICON;
  const out = canvasOf(size, size);
  const scale = size / Math.max(raw.width, raw.height);
  const w = raw.width * scale;
  const h = raw.height * scale;
  context(out).drawImage(raw, (size - w) / 2, (size - h) / 2, w, h);
  return toBlob(out);
}

