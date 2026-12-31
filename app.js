'use strict';

const APP_SLUG = 'qr-studio';
const IS_BETA = true;
const LANG_KEY = 'qr-studio.language';
const PRESETS_KEY = 'qr-studio.presets';
const MAX_PRESETS = 50;
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const DEFAULT_SAMPLE_URL = 'https://peterkuo.github.io/webApps/';

const SWATCHES = [
  { name: 'Studio Pine', fg: '#1f4d3f', bg: '#ffffff' },
  { name: 'Charcoal Ink', fg: '#1e2421', bg: '#ffffff' },
  { name: 'Deep Navy', fg: '#1b365d', bg: '#ffffff' },
  { name: 'Warm Burgundy', fg: '#6b2737', bg: '#ffffff' },
  { name: 'Slate Teal', fg: '#234e5e', bg: '#f7f9f8' },
  { name: 'Espresso Paper', fg: '#3b2b22', bg: '#fbf8f2' },
  { name: 'Inverted Pine', fg: '#f5f3ec', bg: '#1f4d3f' }
];

// Minimal uniform 1.85px stroke icons on a 24x24 viewBox (shared between SVG & Canvas export).
const LOGO_MARKS = [
  { id: 'none', key: 'noLogo', paths: [] },
  {
    id: 'link', key: 'logoLink',
    paths: ['M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93', 'M14 11a5 5 0 0 0-7.07 0l-2.83 2.83a5 5 0 1 0 7.07 7.07L13 19.07']
  },
  {
    id: 'wifi', key: 'logoWifi',
    paths: ['M5 12.55a11 11 0 0 1 14 0', 'M1.42 9a16 16 0 0 1 21.16 0', 'M8.53 16.11a6 6 0 0 1 6.95 0', 'M12 20h.01']
  },
  {
    id: 'user', key: 'logoUser',
    paths: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z']
  },
  {
    id: 'mail', key: 'logoMail',
    paths: ['M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z', 'm2 7 10 6 10-6']
  },
  {
    id: 'star', key: 'logoStar',
    paths: ['M12 2.5l2.92 5.91 6.53.95-4.73 4.61 1.12 6.5L12 17.4l-5.84 3.07 1.12-6.5-4.73-4.61 6.53-.95Z']
  },
  {
    id: 'heart', key: 'logoHeart',
    paths: ['M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z']
  },
  {
    id: 'pin', key: 'logoPin',
    paths: ['M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0Z', 'M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z']
  },
  {
    id: 'cup', key: 'logoCup',
    paths: ['M17 8h1a4 4 0 1 1 0 8h-1', 'M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z', 'M6 2v3M10 2v3M14 2v3']
  }
];

const DEFAULT_STYLE = Object.freeze({
  fgColor: '#1f4d3f',
  fgColor2: '#1a2420',
  useGradient: false,
  gradientDir: 'diag',
  bgColor: '#ffffff',
  bgTransparent: false,
  bodyShape: 'rounded',
  eyeFrameShape: 'rounded',
  eyeBallShape: 'rounded',
  ecc: 'high',
  quietZone: 4,
  pngSize: 2048,
  logoPreset: 'none',
  logoSize: 20,
  logoCutout: true
});

const el = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
const language = el('language');
const toast = el('toast');
const SVG_NS = 'http://www.w3.org/2000/svg';

let toastTimer = 0;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

let currentType = 'url';
let customLogo = null; // { dataUrl, img, w, h }
let lastRender = null; // { info, payload, style }
let initialSnapshot = '';
let renderFrame = 0;

function showToast(message, durationMs = 1900) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(message ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function getLang() {
  return document.documentElement.lang || 'en';
}

function t(key, vars) {
  const dict = messages[getLang()] || messages.en;
  let str = dict[key] ?? messages.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) str = str.replaceAll('{' + k + '}', String(v));
  }
  return str;
}

function formatVersion() {
  return RELEASE + (IS_BETA ? ' · Beta' : '');
}

function escXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function fmtHex(hex) {
  return String(hex || '#000000').toUpperCase();
}

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const l1 = luminance(hexA);
  const l2 = luminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

// Payload formatters (RFC compliant escaping)
function escWifi(val) {
  return String(val ?? '').replace(/[\\;,:\"]/g, m => '\\' + m);
}

function escVcard(val) {
  return String(val ?? '')
    .replaceAll('\\', '\\\\')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,');
}

function buildPayload() {
  if (currentType === 'url') {
    return el('urlInput').value.trim();
  }
  if (currentType === 'wifi') {
    const ssid = el('wifiSsid').value;
    if (!ssid.trim()) return '';
    const enc = el('wifiEncryption').value;
    const pass = enc === 'nopass' ? '' : el('wifiPassword').value;
    const hidden = el('wifiHidden').checked ? 'true' : 'false';
    return 'WIFI:T:' + enc + ';S:' + escWifi(ssid) + ';P:' + escWifi(pass) + ';H:' + hidden + ';;';
  }
  if (currentType === 'vcard') {
    const fn = el('vcName').value.trim();
    const org = el('vcOrg').value.trim();
    const title = el('vcTitle').value.trim();
    const tel = el('vcPhone').value.trim();
    const email = el('vcEmail').value.trim();
    const url = el('vcUrl').value.trim();
    const adr = el('vcAddress').value.trim();
    const note = el('vcNote').value.trim();
    if (!fn && !org && !tel && !email && !url) return '';
    const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
    if (fn) {
      const parts = fn.split(/\s+/);
      const last = parts.length > 1 ? parts.pop() : '';
      const first = parts.join(' ');
      lines.push('N:' + escVcard(last) + ';' + escVcard(first) + ';;;');
      lines.push('FN:' + escVcard(fn));
    } else {
      lines.push('N:;;;;');
      lines.push('FN:' + escVcard(org || email || tel));
    }
    if (org) lines.push('ORG:' + escVcard(org));
    if (title) lines.push('TITLE:' + escVcard(title));
    if (tel) lines.push('TEL;TYPE=CELL,VOICE:' + escVcard(tel));
    if (email) lines.push('EMAIL:' + escVcard(email));
    if (url) lines.push('URL:' + escVcard(url));
    if (adr) lines.push('ADR:;;' + escVcard(adr) + ';;;;');
    if (note) lines.push('NOTE:' + escVcard(note));
    lines.push('END:VCARD');
    return lines.join('\n');
  }
  if (currentType === 'email') {
    const to = el('emTo').value.trim();
    const subject = el('emSubject').value.trim();
    const body = el('emBody').value.trim();
    if (!to && !subject && !body) return '';
    const params = [];
    if (subject) params.push('subject=' + encodeURIComponent(subject));
    if (body) params.push('body=' + encodeURIComponent(body));
    return 'mailto:' + encodeURIComponent(to) + (params.length ? '?' + params.join('&') : '');
  }
  return '';
}

function getStyle() {
  return {
    fgColor: el('fgColor').value,
    fgColor2: el('fgColor2').value,
    useGradient: el('useGradient').checked,
    gradientDir: el('gradientDir').value,
    bgColor: el('bgColor').value,
    bgTransparent: el('bgTransparent').checked,
    bodyShape: el('bodyShape').value,
    eyeFrameShape: el('eyeFrameShape').value,
    eyeBallShape: el('eyeBallShape').value,
    ecc: el('eccLevel').value,
    quietZone: Math.max(0, Math.min(8, Number(el('quietZone').value) || 0)),
    pngSize: [512, 1024, 2048, 4096].includes(Number(el('pngSize').value)) ? Number(el('pngSize').value) : 2048,
    logoPreset: activeLogoPreset(),
    logoSize: Math.max(14, Math.min(26, Number(el('logoSize').value) || 20)),
    logoCutout: el('logoCutout').checked
  };
}

function activeLogoPreset() {
  const btn = document.querySelector('.logo-chip[aria-pressed="true"]');
  return btn ? btn.dataset.logo : 'none';
}

function hasActiveLogo(style) {
  return Boolean(customLogo || (style.logoPreset && style.logoPreset !== 'none'));
}

function workspaceSnapshot() {
  return JSON.stringify({
    type: currentType,
    url: el('urlInput').value,
    wifi: [el('wifiSsid').value, el('wifiEncryption').value, el('wifiPassword').value, el('wifiHidden').checked],
    vcard: [el('vcName').value, el('vcOrg').value, el('vcTitle').value, el('vcPhone').value, el('vcEmail').value, el('vcUrl').value, el('vcAddress').value, el('vcNote').value],
    email: [el('emTo').value, el('emSubject').value, el('emBody').value]
  });
}

window.isWorkspaceDirty = function () {
  return initialSnapshot !== '' && workspaceSnapshot() !== initialSnapshot;
};

// Geometry helpers shared across SVG export, live preview, and Canvas 2D PNG export
function isFinderCell(row, col, n) {
  return (row < 7 && col < 7) || (row < 7 && col >= n - 7) || (row >= n - 7 && col < 7);
}

function computeLogoBox(n, style) {
  if (!hasActiveLogo(style)) return null;
  const pct = style.logoSize / 100;
  const boxSize = Math.max(3, Math.min(n - 16, n * pct));
  const pad = style.logoCutout ? 0.55 : 0.15;
  const total = boxSize + pad * 2;
  const start = (n - total) / 2;
  const innerStart = (n - boxSize) / 2;
  return {
    cutX: start, cutY: start, cutSize: total,
    x: innerStart, y: innerStart, size: boxSize,
    minCell: Math.floor(start), maxCell: Math.ceil(start + total) - 1
  };
}

function roundedRectPath(x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr === 0) return `M${f(x)},${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  return `M${f(x + rr)},${f(y)}h${f(w - 2 * rr)}a${f(rr)},${f(rr)} 0 0 1 ${f(rr)},${f(rr)}v${f(h - 2 * rr)}a${f(rr)},${f(rr)} 0 0 1 ${f(-rr)},${f(rr)}h${f(-(w - 2 * rr))}a${f(rr)},${f(rr)} 0 0 1 ${f(-rr)},${f(-rr)}v${f(-(h - 2 * rr))}a${f(rr)},${f(rr)} 0 0 1 ${f(rr)},${f(-rr)}Z`;
}

function circlePath(cx, cy, r) {
  return `M${f(cx - r)},${f(cy)}a${f(r)},${f(r)} 0 1 0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1 0 ${f(-2 * r)},0Z`;
}

function f(num) {
  return Number(num.toFixed(3));
}

function buildModulePaths(matrix, style, logoBox) {
  const n = matrix.length;
  const q = style.quietZone;
  const bodyParts = [];

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!matrix[r][c] || isFinderCell(r, c, n)) continue;
      if (logoBox && style.logoCutout) {
        const cx = c + 0.5;
        const cy = r + 0.5;
        if (cx > logoBox.cutX && cx < logoBox.cutX + logoBox.cutSize &&
            cy > logoBox.cutY && cy < logoBox.cutY + logoBox.cutSize) continue;
      }
      const x = c + q;
      const y = r + q;
      if (style.bodyShape === 'square') {
        bodyParts.push(`M${f(x - 0.01)},${f(y - 0.01)}h1.02v1.02h-1.02Z`);
      } else if (style.bodyShape === 'rounded') {
        bodyParts.push(roundedRectPath(x + 0.04, y + 0.04, 0.92, 0.92, 0.28));
      } else if (style.bodyShape === 'dots') {
        bodyParts.push(circlePath(x + 0.5, y + 0.5, 0.43));
      } else if (style.bodyShape === 'diamond') {
        bodyParts.push(`M${f(x + 0.5)},${f(y + 0.02)}L${f(x + 0.98)},${f(y + 0.5)}L${f(x + 0.5)},${f(y + 0.98)}L${f(x + 0.02)},${f(y + 0.5)}Z`);
      }
    }
  }

  const eyeFrames = [];
  const eyeBalls = [];
  const corners = [[0, 0], [0, n - 7], [n - 7, 0]];
  for (const [r, c] of corners) {
    const ox = c + q;
    const oy = r + q;
    if (style.eyeFrameShape === 'square') {
      eyeFrames.push(roundedRectPath(ox, oy, 7, 7, 0) + roundedRectPath(ox + 1, oy + 1, 5, 5, 0));
    } else if (style.eyeFrameShape === 'circle') {
      eyeFrames.push(circlePath(ox + 3.5, oy + 3.5, 3.5) + circlePath(ox + 3.5, oy + 3.5, 2.5));
    } else {
      eyeFrames.push(roundedRectPath(ox, oy, 7, 7, 1.45) + roundedRectPath(ox + 1, oy + 1, 5, 5, 0.95));
    }
    if (style.eyeBallShape === 'square') {
      eyeBalls.push(roundedRectPath(ox + 2, oy + 2, 3, 3, 0));
    } else if (style.eyeBallShape === 'dot') {
      eyeBalls.push(circlePath(ox + 3.5, oy + 3.5, 1.5));
    } else {
      eyeBalls.push(roundedRectPath(ox + 2, oy + 2, 3, 3, 0.72));
    }
  }

  return {
    bodyD: bodyParts.join(''),
    framesD: eyeFrames.join(''),
    ballsD: eyeBalls.join('')
  };
}

function buildSvgString(render, forDownload = false) {
  const { info, style } = render;
  const n = info.size;
  const total = n + style.quietZone * 2;
  const logoBox = computeLogoBox(n, style);
  const paths = buildModulePaths(info.matrix, style, logoBox);
  const fillId = forDownload ? 'qrs-grad' : 'qrs-grad-live';
  const fillRef = style.useGradient ? `url(#${fillId})` : style.fgColor;
  const bg = style.bgTransparent ? '' : `<rect width="${total}" height="${total}" fill="${escXml(style.bgColor)}"/>`;

  let defs = '';
  if (style.useGradient) {
    const c1 = escXml(style.fgColor);
    const c2 = escXml(style.fgColor2);
    if (style.gradientDir === 'radial') {
      defs = `<defs><radialGradient id="${fillId}" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></radialGradient></defs>`;
    } else {
      const coords = style.gradientDir === 'vert' ? 'x1="0%" y1="0%" x2="0%" y2="100%"'
        : style.gradientDir === 'horiz' ? 'x1="0%" y1="0%" x2="100%" y2="0%"'
        : 'x1="0%" y1="0%" x2="100%" y2="100%"';
      defs = `<defs><linearGradient id="${fillId}" ${coords}><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>`;
    }
  }

  let logoSvg = '';
  if (logoBox) {
    const q = style.quietZone;
    if (style.logoCutout && !style.bgTransparent) {
      const rx = f(logoBox.cutSize * 0.16);
      logoSvg += `<rect x="${f(logoBox.cutX + q)}" y="${f(logoBox.cutY + q)}" width="${f(logoBox.cutSize)}" height="${f(logoBox.cutSize)}" rx="${rx}" fill="${escXml(style.bgColor)}"/>`;
    }
    if (customLogo) {
      const aspect = customLogo.w && customLogo.h ? customLogo.w / customLogo.h : 1;
      let w = logoBox.size, h = logoBox.size;
      if (aspect > 1) h = w / aspect;
      else if (aspect < 1) w = h * aspect;
      const lx = logoBox.x + q + (logoBox.size - w) / 2;
      const ly = logoBox.y + q + (logoBox.size - h) / 2;
      logoSvg += `<image ${'href'}="${escXml(customLogo.dataUrl)}" x="${f(lx)}" y="${f(ly)}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="xMidYMid meet"/>`;
    } else {
      const mark = LOGO_MARKS.find(m => m.id === style.logoPreset);
      if (mark && mark.paths.length) {
        const s = logoBox.size * 0.86 / 24;
        const tx = logoBox.x + q + logoBox.size * 0.07;
        const ty = logoBox.y + q + logoBox.size * 0.07;
        const inner = mark.paths.map(d => `<path d="${d}"/>`).join('');
        logoSvg += `<g transform="translate(${f(tx)} ${f(ty)}) scale(${f(s)})" fill="none" stroke="${escXml(style.fgColor)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
      }
    }
  }

  const sizeAttrs = forDownload ? 'width="1024" height="1024"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" ${sizeAttrs} viewBox="0 0 ${total} ${total}" role="img" aria-label="QR Code">${defs}${bg}<path d="${paths.bodyD}" fill="${fillRef}"/><path d="${paths.framesD}" fill="${fillRef}" fill-rule="evenodd"/><path d="${paths.ballsD}" fill="${fillRef}"/>${logoSvg}</svg>`;
}

// Render preview safely into DOM using DOMParser (avoids raw innerHTML sinks)
function mountPreviewSvg(svgText) {
  const mount = el('qrCanvas');
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const root = doc.documentElement;
  if (root && root.nodeName.toLowerCase() === 'svg') {
    mount.replaceChildren(document.importNode(root, true));
  }
}

// Direct Canvas 2D renderer using exact same geometry (zero SVG-in-Canvas taint bugs)
function renderToCanvas(render, sizePx) {
  const { info, style } = render;
  const n = info.size;
  const q = style.quietZone;
  const total = n + q * 2;
  const scale = sizePx / total;
  const logoBox = computeLogoBox(n, style);
  const paths = buildModulePaths(info.matrix, style, logoBox);

  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');

  if (!style.bgTransparent) {
    ctx.fillStyle = style.bgColor;
    ctx.fillRect(0, 0, sizePx, sizePx);
  }

  ctx.save();
  ctx.scale(scale, scale);

  let fillStyle = style.fgColor;
  if (style.useGradient) {
    let grad;
    if (style.gradientDir === 'radial') {
      grad = ctx.createRadialGradient(total / 2, total / 2, 0, total / 2, total / 2, total * 0.65);
    } else if (style.gradientDir === 'vert') {
      grad = ctx.createLinearGradient(0, 0, 0, total);
    } else if (style.gradientDir === 'horiz') {
      grad = ctx.createLinearGradient(0, 0, total, 0);
    } else {
      grad = ctx.createLinearGradient(0, 0, total, total);
    }
    grad.addColorStop(0, style.fgColor);
    grad.addColorStop(1, style.fgColor2);
    fillStyle = grad;
  }

  ctx.fillStyle = fillStyle;
  if (paths.bodyD) ctx.fill(new Path2D(paths.bodyD));
  if (paths.framesD) ctx.fill(new Path2D(paths.framesD), 'evenodd');
  if (paths.ballsD) ctx.fill(new Path2D(paths.ballsD));

  if (logoBox) {
    if (style.logoCutout && !style.bgTransparent) {
      ctx.fillStyle = style.bgColor;
      ctx.fill(new Path2D(roundedRectPath(logoBox.cutX + q, logoBox.cutY + q, logoBox.cutSize, logoBox.cutSize, logoBox.cutSize * 0.16)));
    }
    if (customLogo && customLogo.img) {
      const aspect = customLogo.w && customLogo.h ? customLogo.w / customLogo.h : 1;
      let w = logoBox.size, h = logoBox.size;
      if (aspect > 1) h = w / aspect;
      else if (aspect < 1) w = h * aspect;
      const lx = logoBox.x + q + (logoBox.size - w) / 2;
      const ly = logoBox.y + q + (logoBox.size - h) / 2;
      ctx.drawImage(customLogo.img, lx, ly, w, h);
    } else {
      const mark = LOGO_MARKS.find(m => m.id === style.logoPreset);
      if (mark && mark.paths.length) {
        ctx.save();
        const s = logoBox.size * 0.86 / 24;
        ctx.translate(logoBox.x + q + logoBox.size * 0.07, logoBox.y + q + logoBox.size * 0.07);
        ctx.scale(s, s);
        ctx.strokeStyle = style.fgColor;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const d of mark.paths) ctx.stroke(new Path2D(d));
        ctx.restore();
      }
    }
  }
  ctx.restore();
  return canvas;
}

function updateContrastUI(style) {
  const badge = el('contrastBadge');
  if (style.bgTransparent) {
    badge.className = 'badge badge-ok';
    badge.textContent = t('contrastTransparent');
    return;
  }
  const c1 = contrastRatio(style.fgColor, style.bgColor);
  const ratio = style.useGradient ? Math.min(c1, contrastRatio(style.fgColor2, style.bgColor)) : c1;
  const rText = ratio.toFixed(1);
  const fgLum = style.useGradient
    ? (luminance(style.fgColor) + luminance(style.fgColor2)) / 2
    : luminance(style.fgColor);
  const bgLum = luminance(style.bgColor);

  if (fgLum > bgLum + 0.05) {
    badge.className = 'badge badge-warn';
    badge.textContent = t('contrastInverted', { r: rText });
  } else if (ratio < 3.5) {
    badge.className = 'badge badge-warn';
    badge.textContent = t('contrastWarn', { r: rText });
  } else {
    badge.className = 'badge badge-ok';
    badge.textContent = t('contrastGood', { r: rText });
  }
}

function updateEccWarn(style) {
  const warn = el('eccWarn');
  const map = { low: 'L (7%)', medium: 'M (15%)', quartile: 'Q (25%)', high: 'H (30%)' };
  if (hasActiveLogo(style) && (style.ecc === 'low' || style.ecc === 'medium')) {
    warn.textContent = t('eccLogoWarn', { e: map[style.ecc] });
    warn.hidden = false;
  } else {
    warn.hidden = true;
  }
}

function setExportEnabled(enabled) {
  for (const id of ['downloadSvg', 'downloadPng', 'copyPng', 'shareBtn', 'copyPayload']) {
    el(id).disabled = !enabled;
  }
}

function renderNow() {
  renderFrame = 0;
  const style = getStyle();
  el('fgHex').textContent = fmtHex(style.fgColor);
  el('fg2Hex').textContent = fmtHex(style.fgColor2);
  el('bgHex').textContent = fmtHex(style.bgColor);
  el('marginVal').textContent = String(style.quietZone);
  el('logoSizeVal').textContent = style.logoSize + '%';
  el('gradientRow').hidden = !style.useGradient;
  el('wifiPassField').hidden = el('wifiEncryption').value === 'nopass';
  el('stageFrame').classList.toggle('transparent-bg', style.bgTransparent);
  el('logoControls').hidden = !hasActiveLogo(style);
  el('clearLogoBtn').hidden = !hasActiveLogo(style);

  for (const btn of document.querySelectorAll('.swatch-btn')) {
    btn.classList.toggle('active',
      btn.dataset.fg.toLowerCase() === style.fgColor.toLowerCase() &&
      btn.dataset.bg.toLowerCase() === style.bgColor.toLowerCase() &&
      !style.useGradient && !style.bgTransparent);
  }

  updateContrastUI(style);
  updateEccWarn(style);

  const payload = buildPayload();
  el('payloadRaw').value = payload;

  if (!payload) {
    lastRender = null;
    el('qrCanvas').replaceChildren();
    el('qrError').textContent = t('emptyPayload');
    el('qrError').hidden = false;
    el('qrSpec').textContent = '—';
    setExportEnabled(false);
    return;
  }

  try {
    const info = QrEncode.inspect(payload, { ecc: style.ecc });
    lastRender = { info, payload, style };
    const svg = buildSvgString(lastRender, false);
    mountPreviewSvg(svg);
    el('qrError').hidden = true;
    const eccChar = { low: 'L', medium: 'M', quartile: 'Q', high: 'H' }[info.ecc];
    el('qrSpec').textContent = `v${info.version} · ${info.size}×${info.size} · ECC ${eccChar} · ${info.bytes} B`;
    setExportEnabled(true);
  } catch {
    lastRender = null;
    el('qrCanvas').replaceChildren();
    el('qrError').textContent = t('payloadTooLarge');
    el('qrError').hidden = false;
    el('qrSpec').textContent = '—';
    setExportEnabled(false);
  }
}

function scheduleRender() {
  if (!renderFrame) renderFrame = requestAnimationFrame(renderNow);
}

// Downloads & clipboard actions
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', filename);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function exportFilename(ext) {
  const tag = currentType;
  return `qr-studio-${tag}.${ext}`;
}

function getPngBlob(sizePx) {
  return new Promise((resolve, reject) => {
    if (!lastRender) return reject(Error('No QR'));
    let canvas;
    try {
      canvas = renderToCanvas(lastRender, sizePx);
    } catch (err) {
      return reject(err);
    }
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(Error('PNG encode failed'));
    }, 'image/png');
  });
}

function switchTab(type) {
  currentType = type;
  const map = { url: 'tabUrl', wifi: 'tabWifi', vcard: 'tabVcard', email: 'tabEmail' };
  const panes = { url: 'paneUrl', wifi: 'paneWifi', vcard: 'paneVcard', email: 'paneEmail' };
  for (const [k, id] of Object.entries(map)) {
    const active = k === type;
    el(id).setAttribute('aria-selected', String(active));
    el(panes[k]).hidden = !active;
  }
  renderNow();
}

// Build Swatches & Logo Preset chips
function initSwatches() {
  const wrap = el('swatches');
  for (const sw of SWATCHES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn';
    btn.dataset.fg = sw.fg;
    btn.dataset.bg = sw.bg;
    btn.title = sw.name;
    btn.setAttribute('aria-label', sw.name);
    const dot = document.createElement('span');
    dot.className = 'swatch-dot';
    dot.style.background = `linear-gradient(135deg, ${sw.fg} 55%, ${sw.bg} 55%)`;
    btn.append(dot);
    btn.onclick = () => {
      el('fgColor').value = sw.fg;
      el('bgColor').value = sw.bg;
      el('useGradient').checked = false;
      el('bgTransparent').checked = false;
      renderNow();
    };
    wrap.append(btn);
  }
}

function initLogoPresets() {
  const grid = el('logoPresets');
  for (const mark of LOGO_MARKS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'logo-chip';
    btn.dataset.logo = mark.id;
    btn.setAttribute('aria-pressed', mark.id === 'none' ? 'true' : 'false');
    btn.setAttribute('aria-label', t(mark.key));
    btn.title = t(mark.key);
    if (mark.paths.length) {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      for (const d of mark.paths) {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', d);
        svg.append(p);
      }
      btn.append(svg);
    } else {
      const span = document.createElement('span');
      span.textContent = '×';
      span.style.fontSize = '1.15rem';
      btn.append(span);
    }
    btn.onclick = () => {
      customLogo = null;
      el('logoFile').value = '';
      for (const chip of grid.querySelectorAll('.logo-chip')) {
        chip.setAttribute('aria-pressed', chip === btn ? 'true' : 'false');
      }
      if (mark.id !== 'none' && el('eccLevel').value !== 'high') {
        el('eccLevel').value = 'high';
        showToast(t('logoAutoEcc'));
      }
      renderNow();
    };
    grid.append(btn);
  }
}

function clearLogo() {
  customLogo = null;
  el('logoFile').value = '';
  for (const chip of document.querySelectorAll('.logo-chip')) {
    chip.setAttribute('aria-pressed', chip.dataset.logo === 'none' ? 'true' : 'false');
  }
  showToast(t('logoRemoved'));
  renderNow();
}

function handleLogoUpload(file) {
  if (!file) return;
  const okTypes = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
  if (!okTypes.includes(file.type)) {
    showToast(t('logoInvalid'));
    return;
  }
  if (file.size > MAX_LOGO_BYTES) {
    showToast(t('logoTooBig'));
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || '');
    const img = new Image();
    img.onload = () => {
      customLogo = { dataUrl, img, w: img.naturalWidth || 1, h: img.naturalHeight || 1 };
      for (const chip of document.querySelectorAll('.logo-chip')) {
        chip.setAttribute('aria-pressed', 'false');
      }
      if (el('eccLevel').value !== 'high') {
        el('eccLevel').value = 'high';
        showToast(t('logoAutoEcc'));
      }
      renderNow();
    };
    img.onerror = () => showToast(t('logoInvalid'));
    img.setAttribute('src', dataUrl);
  };
  reader.onerror = () => showToast(t('logoInvalid'));
  reader.readAsDataURL(file);
}

// Saved presets + JSON backup (corrupt-storage safe)
function loadPresets() {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidPreset).slice(0, MAX_PRESETS);
  } catch {
    return [];
  }
}

function isValidPreset(item) {
  return Boolean(item && typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.label === 'string' &&
    ['url', 'wifi', 'vcard', 'email'].includes(item.type) &&
    item.fields && typeof item.fields === 'object' &&
    item.style && typeof item.style === 'object');
}

function savePresets(list) {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(list.slice(0, MAX_PRESETS)));
    return true;
  } catch {
    showToast(t('copyFailed'));
    return false;
  }
}

function capturePreset(label) {
  const fields = {
    urlInput: el('urlInput').value,
    wifiSsid: el('wifiSsid').value,
    wifiEncryption: el('wifiEncryption').value,
    wifiPassword: el('wifiPassword').value,
    wifiHidden: el('wifiHidden').checked,
    vcName: el('vcName').value,
    vcOrg: el('vcOrg').value,
    vcTitle: el('vcTitle').value,
    vcPhone: el('vcPhone').value,
    vcEmail: el('vcEmail').value,
    vcUrl: el('vcUrl').value,
    vcAddress: el('vcAddress').value,
    vcNote: el('vcNote').value,
    emTo: el('emTo').value,
    emSubject: el('emSubject').value,
    emBody: el('emBody').value
  };
  return {
    id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    label: label.slice(0, 48),
    type: currentType,
    fields,
    style: getStyle(),
    createdAt: new Date().toISOString()
  };
}

function applyPreset(item) {
  if (!isValidPreset(item)) return;
  const f = item.fields;
  const strIds = ['urlInput', 'wifiSsid', 'wifiEncryption', 'wifiPassword', 'vcName', 'vcOrg', 'vcTitle', 'vcPhone', 'vcEmail', 'vcUrl', 'vcAddress', 'vcNote', 'emTo', 'emSubject', 'emBody'];
  for (const id of strIds) {
    if (typeof f[id] === 'string') el(id).value = f[id];
  }
  if (typeof f.wifiHidden === 'boolean') el('wifiHidden').checked = f.wifiHidden;

  const s = item.style;
  if (typeof s.fgColor === 'string' && /^#[0-9a-f]{6}$/i.test(s.fgColor)) el('fgColor').value = s.fgColor;
  if (typeof s.fgColor2 === 'string' && /^#[0-9a-f]{6}$/i.test(s.fgColor2)) el('fgColor2').value = s.fgColor2;
  if (typeof s.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(s.bgColor)) el('bgColor').value = s.bgColor;
  if (typeof s.useGradient === 'boolean') el('useGradient').checked = s.useGradient;
  if (typeof s.bgTransparent === 'boolean') el('bgTransparent').checked = s.bgTransparent;
  if (['diag', 'vert', 'horiz', 'radial'].includes(s.gradientDir)) el('gradientDir').value = s.gradientDir;
  if (['square', 'rounded', 'dots', 'diamond'].includes(s.bodyShape)) el('bodyShape').value = s.bodyShape;
  if (['square', 'rounded', 'circle'].includes(s.eyeFrameShape)) el('eyeFrameShape').value = s.eyeFrameShape;
  if (['square', 'rounded', 'dot'].includes(s.eyeBallShape)) el('eyeBallShape').value = s.eyeBallShape;
  if (['low', 'medium', 'quartile', 'high'].includes(s.ecc)) el('eccLevel').value = s.ecc;
  if (Number.isFinite(Number(s.quietZone))) el('quietZone').value = String(Math.max(0, Math.min(8, Number(s.quietZone))));
  if ([512, 1024, 2048, 4096].includes(Number(s.pngSize))) el('pngSize').value = String(Number(s.pngSize));
  if (Number.isFinite(Number(s.logoSize))) el('logoSize').value = String(Math.max(14, Math.min(26, Number(s.logoSize))));
  if (typeof s.logoCutout === 'boolean') el('logoCutout').checked = s.logoCutout;

  customLogo = null;
  const presetLogo = LOGO_MARKS.some(m => m.id === s.logoPreset) ? s.logoPreset : 'none';
  for (const chip of document.querySelectorAll('.logo-chip')) {
    chip.setAttribute('aria-pressed', chip.dataset.logo === presetLogo ? 'true' : 'false');
  }
  switchTab(item.type);
  renderNow();
  showToast(t('presetLoaded'));
}

function renderSavedList() {
  const list = loadPresets();
  el('savedCount').textContent = String(list.length);
  el('savedEmpty').hidden = list.length > 0;
  const ul = el('savedList');
  ul.replaceChildren();
  for (const item of list) {
    const li = document.createElement('li');
    li.className = 'saved-item';
    const meta = document.createElement('div');
    meta.className = 'saved-meta';
    const title = document.createElement('strong');
    title.textContent = item.label;
    const sub = document.createElement('small');
    sub.textContent = item.type;
    meta.append(title, sub);

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn btn-secondary btn-sm';
    loadBtn.textContent = t('loadBtn');
    loadBtn.onclick = () => applyPreset(item);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-sm';
    delBtn.textContent = t('deleteBtn');
    delBtn.onclick = () => {
      const next = loadPresets().filter(p => p.id !== item.id);
      savePresets(next);
      renderSavedList();
      showToast(t('presetDeleted'));
    };

    li.append(meta, loadBtn, delBtn);
    ul.append(li);
  }
}

function applyStyleDefaults() {
  el('fgColor').value = DEFAULT_STYLE.fgColor;
  el('fgColor2').value = DEFAULT_STYLE.fgColor2;
  el('useGradient').checked = DEFAULT_STYLE.useGradient;
  el('gradientDir').value = DEFAULT_STYLE.gradientDir;
  el('bgColor').value = DEFAULT_STYLE.bgColor;
  el('bgTransparent').checked = DEFAULT_STYLE.bgTransparent;
  el('bodyShape').value = DEFAULT_STYLE.bodyShape;
  el('eyeFrameShape').value = DEFAULT_STYLE.eyeFrameShape;
  el('eyeBallShape').value = DEFAULT_STYLE.eyeBallShape;
  el('eccLevel').value = DEFAULT_STYLE.ecc;
  el('quietZone').value = String(DEFAULT_STYLE.quietZone);
  el('pngSize').value = String(DEFAULT_STYLE.pngSize);
  el('logoSize').value = String(DEFAULT_STYLE.logoSize);
  el('logoCutout').checked = DEFAULT_STYLE.logoCutout;
  customLogo = null;
  el('logoFile').value = '';
  for (const chip of document.querySelectorAll('.logo-chip')) {
    chip.setAttribute('aria-pressed', chip.dataset.logo === 'none' ? 'true' : 'false');
  }
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const tr = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = tr.appName;
  el('appTitle').textContent = tr.appName;
  el('version').textContent = formatVersion();
  const activeVer = el('activeVersion');
  if (activeVer) activeVer.textContent = formatVersion();
  language.options[0].textContent = tr.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', tr[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = tr[node.dataset.text];
  for (const node of document.querySelectorAll('[data-placeholder]')) {
    node.setAttribute('placeholder', tr[node.dataset.placeholder]);
  }
  el('wifiTogglePass').textContent = el('wifiPassword').type === 'password' ? tr.show : tr.hide;
  for (const chip of document.querySelectorAll('.logo-chip')) {
    const mark = LOGO_MARKS.find(m => m.id === chip.dataset.logo);
    if (mark) {
      chip.setAttribute('aria-label', tr[mark.key]);
      chip.title = tr[mark.key];
    }
  }
  const fb = el('feedback');
  if (fb) {
    const params = new URLSearchParams({ app: APP_SLUG, v: RELEASE, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderSavedList();
  renderNow();
}

// Wire Language Selector
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Wire Help dialog
el('help').onclick = () => dialog.showModal();

// Wire Tabs
for (const id of ['tabUrl', 'tabWifi', 'tabVcard', 'tabEmail']) {
  const btn = el(id);
  btn.onclick = () => switchTab(btn.dataset.type);
}

// Wire WiFi password toggle
el('wifiTogglePass').onclick = () => {
  const input = el('wifiPassword');
  const next = input.type === 'password' ? 'text' : 'password';
  input.type = next;
  el('wifiTogglePass').textContent = next === 'password' ? t('show') : t('hide');
};

// Wire live input listeners
const inputIds = [
  'urlInput', 'wifiSsid', 'wifiEncryption', 'wifiPassword', 'wifiHidden',
  'vcName', 'vcOrg', 'vcTitle', 'vcPhone', 'vcEmail', 'vcUrl', 'vcAddress', 'vcNote',
  'emTo', 'emSubject', 'emBody',
  'fgColor', 'fgColor2', 'bgColor', 'bgTransparent', 'useGradient', 'gradientDir',
  'bodyShape', 'eyeFrameShape', 'eyeBallShape', 'eccLevel', 'quietZone', 'pngSize',
  'logoSize', 'logoCutout'
];
for (const id of inputIds) {
  const node = el(id);
  node.addEventListener('input', scheduleRender);
  node.addEventListener('change', scheduleRender);
}

// Wire Logo upload & clear
el('uploadLogoBtn').onclick = () => el('logoFile').click();
el('logoFile').onchange = e => handleLogoUpload(e.target.files?.[0]);
el('clearLogoBtn').onclick = clearLogo;

// Wire Reset styling
el('resetStyle').onclick = () => {
  applyStyleDefaults();
  renderNow();
  showToast(t('styleReset'));
};

// Wire Exports
el('downloadSvg').onclick = () => {
  if (!lastRender) return;
  const svg = buildSvgString(lastRender, true);
  triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), exportFilename('svg'));
  showToast(t('downloadedSvg'));
};

el('downloadPng').onclick = async () => {
  if (!lastRender) return;
  const size = lastRender.style.pngSize;
  try {
    const blob = await getPngBlob(size);
    triggerDownload(blob, exportFilename('png'));
    showToast(t('downloadedPng', { s: size }));
  } catch {
    showToast(t('pngError'));
  }
};

el('copyPng').onclick = async () => {
  if (!lastRender) return;
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
      throw Error('No ClipboardItem');
    }
    const blob = await getPngBlob(Math.min(1024, lastRender.style.pngSize));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showToast(t('copiedPng'));
  } catch {
    showToast(t('copyFailed'));
  }
};

el('shareBtn').onclick = async () => {
  if (!lastRender) return;
  const shareUrl = location.protocol === 'file:' ? 'https://peterkuo.github.io/qr-studio/' : location.href.split('?')[0];
  try {
    if (navigator.share) {
      const blob = await getPngBlob(1024);
      const file = new File([blob], exportFilename('png'), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: t('appName'), files: [file] });
        showToast(t('shareDone'));
        return;
      }
      await navigator.share({ title: t('appName'), url: shareUrl });
      showToast(t('shareDone'));
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t('shareCopied'));
      return;
    }
  } catch {}
  showToast(t('copyFailed'));
};

// Wire Payload drawer
el('togglePayload').onclick = () => {
  const drawer = el('payloadDrawer');
  const open = drawer.hidden;
  drawer.hidden = !open;
  el('togglePayload').setAttribute('aria-expanded', String(open));
};

el('copyPayload').onclick = async () => {
  const text = el('payloadRaw').value;
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(t('copiedPayload'));
      return;
    }
  } catch {}
  el('payloadRaw').select();
  try {
    document.execCommand('copy');
    showToast(t('copiedPayload'));
  } catch {
    showToast(t('copyFailed'));
  }
};

// Wire Saved presets & JSON backup
el('savePreset').onclick = () => {
  const list = loadPresets();
  if (list.length >= MAX_PRESETS) {
    showToast(t('presetLimit'));
    return;
  }
  const fallback = currentType.toUpperCase() + ' · ' + (el('urlInput').value.slice(0, 20) || el('wifiSsid').value || el('vcName').value || el('emTo').value || 'QR');
  const label = el('presetName').value.trim() || fallback;
  list.unshift(capturePreset(label));
  if (savePresets(list)) {
    el('presetName').value = '';
    renderSavedList();
    showToast(t('presetSaved'));
  }
};

el('exportJson').onclick = () => {
  const data = {
    app: APP_SLUG,
    version: RELEASE,
    exportedAt: new Date().toISOString(),
    presets: loadPresets()
  };
  triggerDownload(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }), 'qr-studio-backup.json');
  showToast(t('jsonExported'));
};

el('importJsonBtn').onclick = () => el('importJsonFile').click();
el('importJsonFile').onchange = e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      const incoming = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.presets) ? parsed.presets : null);
      if (!incoming) throw Error('Bad format');
      const valid = incoming.filter(isValidPreset);
      if (!valid.length && incoming.length) throw Error('No valid presets');
      const existing = loadPresets();
      const seenIds = new Set(existing.map(p => p.id));
      let added = 0;
      for (const item of valid) {
        if (!seenIds.has(item.id) && existing.length < MAX_PRESETS) {
          existing.push(item);
          seenIds.add(item.id);
          added++;
        }
      }
      savePresets(existing);
      renderSavedList();
      showToast(t('jsonImported', { n: added }));
    } catch {
      showToast(t('jsonInvalid'));
    }
  };
  reader.onerror = () => showToast(t('jsonInvalid'));
  reader.readAsText(file);
};

// Initialize defaults (ready to interact immediately out of the box!)
el('urlInput').value = DEFAULT_SAMPLE_URL;
el('wifiSsid').value = 'Studio-Guest';
el('vcName').value = 'Alex Chen';
el('vcOrg').value = 'Studio Example';
el('vcEmail').value = 'hello@example.com';
el('emTo').value = 'hello@example.com';
el('emSubject').value = 'Hello';
initSwatches();
initLogoPresets();
applyStyleDefaults();
initialSnapshot = workspaceSnapshot();
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
