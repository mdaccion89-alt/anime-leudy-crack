import { useCallback, useEffect, useRef, useState } from 'react';

const WIDTH = 1280;
const HEIGHT = 720;
const DB_NAME = 'anime-leudy-crack-studio';
const DB_STORE = 'projects';
const toolItems = [
  ['select', 'Mover / seleccionar', 'cursor'],
  ['lasso', 'Lazo / mover selección', 'lasso'],
  ['pen', 'Pluma G-Pen', 'pen'],
  ['pencil', 'Lápiz de boceto', 'pencil'],
  ['brush', 'Pincel', 'brush'],
  ['marker', 'Marcador', 'marker'],
  ['pixel', 'Pincel píxel', 'pixel'],
  ['airbrush', 'Aerógrafo', 'airbrush'],
  ['fill', 'Cubeta de relleno', 'fill'],
  ['eraser', 'Borrador', 'eraser'],
  ['eyedropper', 'Cuentagotas', 'eyedropper'],
  ['text', 'Texto', 'text'],
  ['ruleLine', 'Regla recta', 'rule'],
  ['ruleCircle', 'Regla de círculo', 'circle'],
  ['ruleSquare', 'Regla de cuadrado', 'square'],
  ['hand', 'Panear lienzo', 'hand'],
];
const guideOptions = {
  body: ['Caminata normal', 'Corrida anime', 'Combo de puñetazos', 'Patada giratoria', 'Bloqueo / guardia', 'Salto', 'Caída', 'Esquive rápido'],
  head: ['Frente', 'Perfil', 'Tres cuartos (3/4)', 'Espaldas'],
  secondary: ['Cabello largo', 'Capas al viento', 'Ropa al correr'],
  background: ['Fondo Calle en movimiento', 'Túnel de velocidad', 'Cielo / nubes pasando'],
};

function uid() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
function clone(value) { return JSON.parse(JSON.stringify(value)); }
function freshLayer(name = 'Línea tinta') {
  return { id: uid(), name, visible: true, locked: false, opacity: 1, image: '', x: 0, y: 0, rotation: 0 };
}
function freshFrame(n = 1, source = null, blank = false) {
  const layers = source ? clone(source.layers) : [freshLayer('Línea tinta')];
  if (blank) layers.forEach((layer) => { layer.image = ''; });
  return { id: uid(), label: `F${String(n).padStart(2, '0')}`, duration: source && !blank ? source.duration : 1, background: source && !blank ? source.background : '#f7f6f1', camera: source && !blank ? clone(source.camera || { x: 0, y: 0, zoom: 1, effect: 'none' }) : { x: 0, y: 0, zoom: 1, effect: 'none' }, layers };
}
function relabelFrames(frames) { return frames.map((item, index) => ({ ...item, label: `F${String(index + 1).padStart(2, '0')}` })); }
function freshProject(name = 'Escena sin título') {
  return { id: uid(), name, fps: 12, poseCycle: 'Caminata normal', guideCategory: 'body', poseGuides: {}, audioTracks: [], reference: null, createdAt: Date.now(), updatedAt: Date.now(), frames: [freshFrame(1)] };
}
function readFileData(file) {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error); reader.readAsDataURL(file); });
}

const iconPaths = {
  cursor: <><path d="m5 3 14 12-7 .7-3.5 6.3L5 3Z"/><path d="m12 16 3.5 5"/></>,
  lasso: <><path d="M20 11.5c0 4-4 7.5-9 7.5S3 16.2 3 12s3.5-7 8-7c3.5 0 6 1.8 6 4 0 1.5-1.2 2.5-2.7 2.5-1.1 0-1.8-.7-1.8-1.5"/><path d="m18 16 3 3m-1-5 2 1"/></>,
  brush: <><path d="M14 5 5 14m8-11 7 7-8 8-7-7 8-8Z"/><path d="M5 14c-2 2-2 5-2 7 3 0 6 0 8-2"/></>,
  marker: <><path d="m4 16 10-10 5 5-10 10H4v-5Z"/><path d="m12 8 5 5M4 21h16"/></>,
  pixel: <><rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/></>,
  eyedropper: <><path d="m3 21 7-7m2-2 6-6a3 3 0 0 1 4 4l-6 6m-4-4 4 4"/><path d="m13 6 5 5"/></>,
  text: <><path d="M4 6V4h16v2M12 4v16m-4 0h8"/></>,
  rule: <><path d="m4 18 14-14 2 2L6 20l-2-2Z"/><path d="m13 9 2 2m-5 1 2 2m-5 1 2 2"/></>,
  circle: <circle cx="12" cy="12" r="8"/>,
  square: <rect x="4" y="4" width="16" height="16" rx="1"/>,
  mirror: <><path d="M12 3v18M5 6l4 6-4 6m14-12-4 6 4 6"/></>,
  audio: <><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></>,
  camera: <><rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 7 1.5-3h5L16 7M12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></>,
  pen: <><path d="m12 19 7-7 2 2-7 7-2-2Z"/><path d="m18 13 3 3M4 20l5-.8L20 8l-4-4L5 15l-1 5Z"/><path d="m14 6 4 4"/></>,
  pencil: <><path d="m4 20 4.5-1L20 7.5 16.5 4 5 15.5 4 20Z"/><path d="m14.5 6 3.5 3.5M4 20h16"/></>,
  airbrush: <><path d="M4 17c4-1 5-7 9-8 3-.8 4 1 7 0"/><path d="M5 20c2-1 3-3 4-5M17 14l3 1M12 5h.01M18 5h.01M22 8h.01"/></>,
  fill: <><path d="m12 3 8 8-9 9-8-8 9-9Z"/><path d="m12 3 8 8M6 14l4 4M17 16c0 2 2 3 2 5a2 2 0 0 1-4 0c0-2 2-3 2-5Z"/></>,
  eraser: <><path d="m7 20-4-4a2 2 0 0 1 0-3l9-9a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-7 7H7Z"/><path d="m8 9 7 7M10 20l5-5"/></>,
  hand: <><path d="M8 11V5a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v7-3a2 2 0 0 1 4 0v6c0 4-2 7-6 7h-4c-2 0-3-1-4-2l-3-4a2 2 0 0 1 3-3l2 2"/></>,
  undo: <><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-2"/></>,
  redo: <><path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h2"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  minus: <path d="M5 12h14"/>,
  play: <path d="m8 5 12 7-12 7V5Z"/>,
  pause: <><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2"/>,
  eye: <><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
  eyeOff: <><path d="M3 3 21 21M10.6 6.2A10.9 10.9 0 0 1 12 6c6.2 0 9.5 6 9.5 6a16 16 0 0 1-3 3.7M6.2 6.3C3.8 8 2.5 12 2.5 12s3.3 6 9.5 6c1 0 1.9-.2 2.8-.5"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/></>,
  unlock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2M12 14v3"/></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v3h16v-3"/></>,
  save: <><path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></>,
  folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/><path d="M3 9h18"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  sparkle: <><path d="m12 3 1.5 6.5L20 12l-6.5 1.5L12 20l-1.5-6.5L4 12l6.5-2.5L12 3Z"/><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z"/></>,
  onion: <><path d="M12 3s6 4 6 10a6 6 0 0 1-12 0c0-6 6-10 6-10Z"/><path d="M12 7v10"/></>,
  rig: <><circle cx="12" cy="5" r="2.5"/><path d="M12 8v7m0-5-5 3m5-3 5 3m-5 2-4 6m4-6 4 6"/><circle cx="7" cy="13" r="1"/><circle cx="17" cy="13" r="1"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></>,
  move: <><path d="m12 2 3 3h-2v5h5V8l3 3-3 3v-2h-5v5h2l-3 3-3-3h2v-5H6v2l-3-3 3-3v2h5V5H9l3-3Z"/></>,
  rotate: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2"/></>,
  monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>,
  ruler: <><path d="M3 7h18v10H3zM7 7v4m4-4v2m4-2v4m4-4v2"/></>,
  cloud: <><path d="M5 17a4 4 0 0 1 .5-8A6.5 6.5 0 0 1 18 8a4.5 4.5 0 0 1 1 9H5Z"/></>,
  waveform: <><path d="M2 12h3l2-7 4 14 3-10 2 6 2-3h4"/></>,
  record: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4" fill="currentColor"/></>,
  boom: <><circle cx="12" cy="12" r="3"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5M5 5l4 4m6 6 4 4m0-14-4 4m-6 6-4 4"/></>,
};

function Icon({ name, size = 18, strokeWidth = 1.7 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name] || iconPaths.sparkle}</svg>;
}
function ToolButton({ item, active, onClick }) {
  return <button className={`tool-button ${active ? 'active' : ''}`} title={item[1]} aria-label={item[1]} onClick={onClick}><Icon name={item[2]} size={20} /></button>;
}
function RoundButton({ icon, title, onClick, disabled, active, className = '' }) {
  return <button className={`round-button ${active ? 'selected' : ''} ${className}`} title={title} aria-label={title} onClick={onClick} disabled={disabled}><Icon name={icon} size={17} /></button>;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(DB_STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function storeProject(project) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(DB_STORE, 'readwrite').objectStore(DB_STORE).put({ ...project, updatedAt: Date.now() });
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
async function readProjects() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).getAll();
    request.onsuccess = () => resolve(request.result.sort((a, b) => b.updatedAt - a.updatedAt));
    request.onerror = () => reject(request.error);
  });
}
function loadImage(url) {
  if (!url) return Promise.resolve(null);
  if (imageCache.has(url)) return imageCache.get(url);
  const promise = new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
  imageCache.set(url, promise);
  if (imageCache.size > 60) imageCache.delete(imageCache.keys().next().value);
  return promise;
}
const imageCache = new Map();

function drawLayer(ctx, layer, image, tint = '', alpha = 1) {
  if (!layer?.visible || !image) return;
  const opacity = layer.opacity ?? 1;
  ctx.save();
  ctx.globalAlpha = alpha * opacity;
  ctx.translate(WIDTH / 2 + (layer.x || 0), HEIGHT / 2 + (layer.y || 0));
  ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
  if (!tint) ctx.drawImage(image, -WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT);
  else {
    const temp = document.createElement('canvas');
    temp.width = WIDTH; temp.height = HEIGHT;
    const tctx = temp.getContext('2d');
    tctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = tint;
    tctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(temp, -WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT);
  }
  ctx.restore();
}
function drawContained(ctx, image) {
  const width = image.videoWidth || image.naturalWidth || image.width || WIDTH;
  const height = image.videoHeight || image.naturalHeight || image.height || HEIGHT;
  const scale = Math.min(WIDTH / width, HEIGHT / height); const w = width * scale; const h = height * scale;
  ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
}
function pointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if (((a.y > point.y) !== (b.y > point.y)) && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
function drawSelection(ctx, layer, selection, outline = true, includeImage = true) {
  if (!layer.visible) return;
  ctx.save(); ctx.globalAlpha = layer.opacity ?? 1;
  ctx.translate(WIDTH / 2 + (layer.x || 0), HEIGHT / 2 + (layer.y || 0)); ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
  if (includeImage) ctx.drawImage(selection.image, -WIDTH / 2 + selection.x, -HEIGHT / 2 + selection.y);
  if (outline) {
    ctx.beginPath(); selection.path.forEach((point, index) => index ? ctx.lineTo(-WIDTH / 2 + point.x + selection.x, -HEIGHT / 2 + point.y + selection.y) : ctx.moveTo(-WIDTH / 2 + point.x + selection.x, -HEIGHT / 2 + point.y + selection.y)); ctx.closePath();
    ctx.setLineDash([8, 5]); ctx.lineWidth = 2; ctx.strokeStyle = '#ffdc77'; ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

function paintGrid(ctx, size, mirrorMode) {
  ctx.save(); ctx.strokeStyle = 'rgba(92,83,116,.18)'; ctx.lineWidth = 1;
  for (let x = 0; x <= WIDTH; x += size) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke(); }
  for (let y = 0; y <= HEIGHT; y += size) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke(); }
  if (mirrorMode !== 'off') { ctx.strokeStyle = 'rgba(186,145,255,.68)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); if (mirrorMode === 'vertical' || mirrorMode === 'both') { ctx.moveTo(WIDTH / 2, 0); ctx.lineTo(WIDTH / 2, HEIGHT); } if (mirrorMode === 'horizontal' || mirrorMode === 'both') { ctx.moveTo(0, HEIGHT / 2); ctx.lineTo(WIDTH, HEIGHT / 2); } ctx.stroke(); }
  ctx.restore();
}
function paintShape(ctx, shape, color, size, alpha = 1) {
  if (!shape) return;
  const { start, end, type } = shape; const left = Math.min(start.x, end.x), top = Math.min(start.y, end.y); const width = Math.abs(end.x - start.x), height = Math.abs(end.y - start.y);
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (type === 'ruleLine') { ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); }
  else if (type === 'ruleCircle') ctx.ellipse(left + width / 2, top + height / 2, Math.max(1, width / 2), Math.max(1, height / 2), 0, 0, Math.PI * 2);
  else ctx.rect(left, top, width, height);
  ctx.stroke(); ctx.restore();
}
function paintShapeMirrored(ctx, shape, color, size, mode, alpha = 1) {
  paintShape(ctx, shape, color, size, alpha);
  const { start, end, type } = shape;
  if (mode === 'vertical' || mode === 'both') paintShape(ctx, { type, start: { x: WIDTH - start.x, y: start.y }, end: { x: WIDTH - end.x, y: end.y } }, color, size, alpha);
  if (mode === 'horizontal' || mode === 'both') paintShape(ctx, { type, start: { x: start.x, y: HEIGHT - start.y }, end: { x: end.x, y: HEIGHT - end.y } }, color, size, alpha);
  if (mode === 'both') paintShape(ctx, { type, start: { x: WIDTH - start.x, y: HEIGHT - start.y }, end: { x: WIDTH - end.x, y: HEIGHT - end.y } }, color, size, alpha);
}
function strokeSegment(ctx, start, end, tool, size, mirrorMode, pressure = 1) {
  const paths = [[start, end]];
  if (mirrorMode === 'vertical' || mirrorMode === 'both') paths.push([{ x: WIDTH - start.x, y: start.y }, { x: WIDTH - end.x, y: end.y }]);
  if (mirrorMode === 'horizontal' || mirrorMode === 'both') paths.push([{ x: start.x, y: HEIGHT - start.y }, { x: end.x, y: HEIGHT - end.y }]);
  if (mirrorMode === 'both') paths.push([{ x: WIDTH - start.x, y: HEIGHT - start.y }, { x: WIDTH - end.x, y: HEIGHT - end.y }]);
  if (tool === 'pixel') {
    const cell = Math.max(2, Math.round(size));
    paths.forEach(([a, b]) => { const length = Math.hypot(b.x - a.x, b.y - a.y); const count = Math.max(1, Math.ceil(length / (cell / 2))); for (let i = 0; i <= count; i++) { const t = i / count; ctx.fillRect(Math.floor((a.x + (b.x - a.x) * t) / cell) * cell, Math.floor((a.y + (b.y - a.y) * t) / cell) * cell, cell, cell); } });
    return;
  }
  const strokeWidth = tool === 'pencil' ? Math.max(1, size * .6) : tool === 'airbrush' ? size * 2.7 : tool === 'brush' ? size * 1.45 : tool === 'marker' ? size * 2.2 : size;
  paths.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineWidth = strokeWidth * pressure; ctx.stroke(); });
}
function paintHeadGuide(ctx, view, frameIndex) {
  const turn = Math.sin((frameIndex % 8) * Math.PI / 4) * .08;
  const profile = view === 'Perfil'; const back = view === 'Espaldas'; const threeQuarter = view === 'Tres cuartos (3/4)';
  ctx.save(); ctx.translate(640, 352); ctx.rotate(turn); ctx.globalAlpha = .72; ctx.strokeStyle = '#bd9cff'; ctx.lineWidth = 5; ctx.setLineDash([12, 9]);
  ctx.beginPath(); ctx.ellipse(0, 0, profile ? 114 : 150, 188, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(203,183,242,.78)'; ctx.lineWidth = 3;
  const eyeOffset = profile ? 55 : threeQuarter ? 26 : 0;
  ctx.beginPath(); ctx.moveTo(profile ? -55 : -126, -15 + turn * 100); ctx.lineTo(profile ? 58 : 126, -15 - turn * 100); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(eyeOffset, -150); ctx.lineTo(eyeOffset - turn * 120, 150); ctx.stroke();
  if (!back) {
    ctx.beginPath(); if (profile) { ctx.moveTo(40, -7); ctx.lineTo(76, 8); ctx.lineTo(42, 22); } else { ctx.moveTo(eyeOffset - 8, -5); ctx.lineTo(eyeOffset + 2, 31); ctx.lineTo(eyeOffset - 9, 34); } ctx.stroke();
    ctx.beginPath(); ctx.moveTo(profile ? 5 : -47 + eyeOffset, 77); ctx.quadraticCurveTo(eyeOffset, 93 + Math.sin(frameIndex) * 2, profile ? 24 : 48 + eyeOffset, 76); ctx.stroke();
  } else { ctx.strokeStyle = '#c6a8ff'; ctx.beginPath(); ctx.arc(0, -4, 153, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
  ctx.fillStyle = '#d6c3ff'; ctx.font = '18px sans-serif'; ctx.fillText(back ? 'OCCIPITAL' : 'EJE / ROSTRO', -102, 225); ctx.restore();
}
function paintSecondaryGuide(ctx, type, frameIndex, next = false) {
  const phase = (frameIndex + (next ? 1 : 0)) * Math.PI / 2; const sway = Math.sin(phase) * 56; const run = type === 'Ropa al correr';
  ctx.save(); ctx.globalAlpha = next ? .27 : .7; ctx.strokeStyle = next ? '#64d7a2' : '#bc9cff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.setLineDash(next ? [10, 10] : [14, 8]);
  for (let i = 0; i < (run ? 4 : 6); i++) {
    const y = 245 + i * 27; ctx.beginPath(); ctx.moveTo(652, y); ctx.bezierCurveTo(735, y - 24 + sway * .28, 790 + i * 12, y + sway, 940 + i * 23, y + sway * (run ? .4 : 1)); ctx.stroke();
  }
  if (run) { ctx.beginPath(); ctx.moveTo(600, 385); ctx.bezierCurveTo(730, 360, 820, 440 - sway, 1010, 460 - sway); ctx.stroke(); }
  ctx.setLineDash([]); ctx.fillStyle = next ? '#87e5b8' : '#d4c1ff'; ctx.font = '17px sans-serif'; ctx.fillText(next ? 'SIGUIENTE CUADRO' : 'ARCO DE MOVIMIENTO', 760, 540); ctx.restore();
}
function paintMotionBackground(ctx, type, frameIndex) {
  ctx.save(); ctx.globalAlpha = .44; ctx.strokeStyle = '#a99bd2'; ctx.fillStyle = '#8a79ad'; ctx.lineWidth = 3;
  if (type === 'Fondo Calle en movimiento') {
    const offset = (frameIndex * 80) % 260;
    ctx.strokeStyle = 'rgba(179,151,222,.65)';
    for (let i = -2; i < 8; i++) { const x = i * 260 - offset; const height = 120 + ((i + 20) % 3) * 45; ctx.strokeRect(x, 350 - height, 175, height); for (let wy = 370 - height; wy < 340; wy += 42) for (let wx = x + 18; wx < x + 160; wx += 42) ctx.strokeRect(wx, wy, 19, 22); ctx.beginPath(); ctx.moveTo(x + 220, 300); ctx.lineTo(x + 220, 615); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 204, 305); ctx.lineTo(x + 236, 305); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, 570); ctx.lineTo(640, 420); ctx.lineTo(1280, 570); ctx.moveTo(0, 680); ctx.lineTo(640, 420); ctx.lineTo(1280, 680); ctx.stroke();
  } else if (type === 'Túnel de velocidad') {
    const phase = (frameIndex % 8) / 8; const cx = 640, cy = 355;
    for (let i = 0; i < 16; i++) { const radius = 55 + ((i / 16 + phase) % 1) * 620; ctx.beginPath(); ctx.ellipse(cx, cy, radius * 1.45, radius * .66, 0, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 24; i++) { const a = i * Math.PI * 2 / 24; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 950, cy + Math.sin(a) * 620); ctx.stroke(); }
  } else {
    const offset = (frameIndex * 44) % 1500;
    ctx.strokeStyle = 'rgba(144,157,199,.75)';
    for (let i = -1; i < 5; i++) { const x = ((i * 340 - offset + 1800) % 1700) - 200; const y = 160 + (i % 3) * 115; ctx.beginPath(); ctx.arc(x, y, 38, Math.PI, Math.PI * 2); ctx.arc(x + 48, y - 20, 55, Math.PI, Math.PI * 2); ctx.arc(x + 103, y, 36, Math.PI, Math.PI * 2); ctx.stroke(); }
  }
  ctx.restore();
}

function poseFor(cycle, index) {
  const base = { head: [640, 175], neck: [640, 222], chest: [640, 295], pelvis: [640, 405], lShoulder: [592, 250], rShoulder: [688, 250], lElbow: [548, 330], rElbow: [732, 330], lHand: [520, 405], rHand: [760, 405], lHip: [610, 410], rHip: [670, 410], lKnee: [590, 525], rKnee: [690, 525], lFoot: [570, 640], rFoot: [710, 640] };
  const phase = (index % 4) * Math.PI / 2;
  const s = Math.sin(phase); const c = Math.cos(phase);
  const move = (key, dx = 0, dy = 0) => { base[key] = [base[key][0] + dx, base[key][1] + dy]; };
  if (cycle === 'Caminata normal') {
    move('head', s * 8, 0); move('lHand', c * 35, -s * 10); move('rHand', -c * 35, s * 10);
    move('lFoot', -c * 55, -Math.max(0, s) * 23); move('rFoot', c * 55, -Math.max(0, -s) * 23);
    move('lKnee', -c * 28, 0); move('rKnee', c * 28, 0);
  } else if (cycle === 'Corrida anime') {
    for (const key of ['head', 'neck', 'chest', 'pelvis', 'lShoulder', 'rShoulder', 'lHip', 'rHip']) move(key, 26, -8);
    move('head', 0, -10); move('lElbow', -20 + c * 20, -35); move('lHand', -48 + c * 30, -65);
    move('rElbow', -25 - c * 20, 25); move('rHand', -65 - c * 35, 50);
    move('lKnee', 25 + s * 35, -35); move('lFoot', 55 + s * 55, -45);
    move('rKnee', -25 - s * 35, 25); move('rFoot', -20 - s * 60, 55);
  } else if (cycle === 'Combo de puñetazos') {
    move('head', s * 6, 0); move('rElbow', 20 + c * 15, -20); move('rHand', 125 + (index % 4 === 2 ? 130 : c * 35), -30 + s * 18);
    move('lElbow', -20, 10); move('lHand', -50, -50); move('pelvis', -20, 0);
  } else if (cycle === 'Patada giratoria') {
    move('chest', s * 20, -15); move('head', s * 25, -12); move('rElbow', 30, -35); move('rHand', 70, -60);
    move('lElbow', -30, -20); move('lHand', -70, -40); move('rKnee', 65 + index * 10, -55); move('rFoot', 180 + index * 26, -150);
    move('lKnee', -35, 5); move('lFoot', -55, 10);
  } else if (cycle === 'Salto / aterrizaje') {
    const lift = index === 1 || index === 2 ? -105 : 0;
    for (const key of ['head', 'neck', 'chest', 'pelvis', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lFoot', 'rFoot']) move(key, 0, lift);
    if (index === 1 || index === 2) { move('lHand', -15, -70); move('rHand', 15, -70); move('lKnee', -22, -45); move('rKnee', 22, -45); move('lFoot', -40, -30); move('rFoot', 40, -30); }
    else { move('lKnee', -10, -22); move('rKnee', 10, -22); }
  } else if (cycle === 'Guardia de pelea') {
    move('lElbow', 25, -35); move('lHand', 105, -105); move('rElbow', -20, -50); move('rHand', -65, -85);
    move('pelvis', -14, 5); move('lFoot', -25, 0); move('rFoot', 35, 8);
  } else if (cycle === 'Bloqueo / guardia') {
    move('lElbow', 30, -50); move('lHand', 34, -116); move('rElbow', -28, -42); move('rHand', -58, -106); move('head', 8, -15); move('pelvis', -18, 10);
  } else if (cycle === 'Caída') {
    for (const key of ['head', 'neck', 'chest', 'pelvis', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lFoot', 'rFoot']) move(key, index % 2 ? 90 : -20, index % 2 ? 105 : 30);
    move('lHand', -80, -95); move('rHand', 100, -105); move('lKnee', -45, -55); move('rKnee', 70, -40); move('head', 30, 20);
  } else if (cycle === 'Esquive rápido') {
    const side = index % 2 ? 1 : -1; move('head', side * 90, -42); move('chest', side * 62, -18); move('pelvis', -side * 28, 10);
    move('lKnee', -side * 35, -40); move('rKnee', side * 45, 18); move('lHand', -side * 80, -46); move('rHand', side * 48, -85);
  } else if (cycle === 'Salto') {
    const lift = index % 4 === 1 || index % 4 === 2 ? -118 : 0;
    for (const key of ['head', 'neck', 'chest', 'pelvis', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lFoot', 'rFoot']) move(key, 0, lift);
    move('lHand', -24, -64); move('rHand', 24, -64); move('lKnee', -35, -26); move('rKnee', 35, -26);
  }
  return Object.fromEntries(Object.entries(base).map(([key, value]) => [key, { x: value[0], y: value[1] }]));
}
function paintRig(ctx, pose, muted = false) {
  const bones = [['head', 'neck'], ['neck', 'chest'], ['chest', 'pelvis'], ['neck', 'lShoulder'], ['neck', 'rShoulder'], ['lShoulder', 'lElbow'], ['lElbow', 'lHand'], ['rShoulder', 'rElbow'], ['rElbow', 'rHand'], ['pelvis', 'lHip'], ['pelvis', 'rHip'], ['lHip', 'lKnee'], ['lKnee', 'lFoot'], ['rHip', 'rKnee'], ['rKnee', 'rFoot']];
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 6;
  ctx.strokeStyle = muted ? 'rgba(116,93,195,.72)' : 'rgba(175,137,255,.82)';
  ctx.setLineDash([11, 8]);
  for (const [a, b] of bones) { const p = pose[a], q = pose[b]; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
  ctx.setLineDash([]);
  for (const [key, point] of Object.entries(pose)) {
    const radius = key === 'head' ? 31 : key === 'chest' || key === 'pelvis' ? 12 : 10;
    ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = key === 'head' ? 'rgba(175,137,255,.15)' : '#17151f'; ctx.fill();
    ctx.strokeStyle = key === 'head' ? '#c4a8ff' : '#d0b8ff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(point.x, point.y, 3, 0, Math.PI * 2); ctx.fillStyle = '#f1ebff'; ctx.fill();
  }
  ctx.restore();
}

function Thumb({ frame, selected, onClick, index }) {
  const ref = useRef(null);
  useEffect(() => {
    let alive = true;
    const canvas = ref.current; const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;
    ctx.fillStyle = frame.background || '#f7f6f1'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    Promise.all(frame.layers.filter((l) => l.visible && l.image).map((layer) => loadImage(layer.image).then((image) => ({ layer, image })))).then((items) => {
      if (!alive) return;
      items.forEach(({ layer, image }) => {
        if (!image) return;
        ctx.save(); ctx.globalAlpha = layer.opacity ?? 1; ctx.translate(canvas.width / 2 + (layer.x || 0) * .1, canvas.height / 2 + (layer.y || 0) * .1); ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
        ctx.drawImage(image, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height); ctx.restore();
      });
    });
    return () => { alive = false; };
  }, [frame]);
  return <button className={`frame-card ${selected ? 'selected' : ''}`} onClick={onClick} title={`Fotograma ${index + 1}`}>
    <div className="frame-thumb"><canvas ref={ref} width="128" height="72" /><span className="exposure-badge">{frame.duration}s</span></div>
    <div className="frame-caption"><span>{frame.label}</span><span>{index + 1}</span></div>
  </button>;
}

function write16(view, offset, value) { view.setUint16(offset, value, true); }
function write32(view, offset, value) { view.setUint32(offset, value >>> 0, true); }
function crc32(bytes) {
  let crc = -1;
  for (let i = 0; i < bytes.length; i++) { crc ^= bytes[i]; for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320); }
  return (crc ^ -1) >>> 0;
}
function zipFiles(files) {
  const encoder = new TextEncoder(); const local = []; const central = []; let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name); const data = new Uint8Array(file.data); const crc = crc32(data);
    const head = new Uint8Array(30 + name.length); const view = new DataView(head.buffer);
    write32(view, 0, 0x04034b50); write16(view, 4, 20); write16(view, 6, 0); write16(view, 8, 0); write16(view, 10, 0); write16(view, 12, 0);
    write32(view, 14, crc); write32(view, 18, data.length); write32(view, 22, data.length); write16(view, 26, name.length); write16(view, 28, 0); head.set(name, 30);
    local.push(head, data);
    const dir = new Uint8Array(46 + name.length); const dv = new DataView(dir.buffer);
    write32(dv, 0, 0x02014b50); write16(dv, 4, 20); write16(dv, 6, 20); write16(dv, 8, 0); write16(dv, 10, 0); write16(dv, 12, 0); write16(dv, 14, 0);
    write32(dv, 16, crc); write32(dv, 20, data.length); write32(dv, 24, data.length); write16(dv, 28, name.length); write16(dv, 30, 0); write16(dv, 32, 0); write16(dv, 34, 0); write16(dv, 36, 0); write32(dv, 38, 0); write32(dv, 42, offset); dir.set(name, 46);
    central.push(dir); offset += head.length + data.length;
  }
  const dirSize = central.reduce((n, part) => n + part.length, 0); const end = new Uint8Array(22); const ev = new DataView(end.buffer);
  write32(ev, 0, 0x06054b50); write16(ev, 4, 0); write16(ev, 6, 0); write16(ev, 8, files.length); write16(ev, 10, files.length); write32(ev, 12, dirSize); write32(ev, 16, offset); write16(ev, 20, 0);
  return new Blob([...local, ...central, end], { type: 'application/zip' });
}
function download(blob, name) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export default function App() {
  const [project, setProject] = useState(() => freshProject());
  const [frameIndex, setFrameIndex] = useState(0);
  const [activeLayerId, setActiveLayerId] = useState(project.frames[0].layers[0].id);
  const [tool, setTool] = useState('pen');
  const [brushSize, setBrushSize] = useState(5);
  const [brushColor, setBrushColor] = useState('#282238');
  const [brushOpacity, setBrushOpacity] = useState(100);
  const [stabilizer, setStabilizer] = useState(0);
  const [fillTolerance, setFillTolerance] = useState(10);
  const [gridEnabled, setGridEnabled] = useState(false);
  const [gridSize, setGridSize] = useState(40);
  const [mirrorMode, setMirrorMode] = useState('off');
  const [zoom, setZoom] = useState(.68);
  const [onionEnabled, setOnionEnabled] = useState(true);
  const [onionCount, setOnionCount] = useState(2);
  const [guideEnabled, setGuideEnabled] = useState(false);
  const [guideCategory, setGuideCategory] = useState('body');
  const [rigTransformMode, setRigTransformMode] = useState(false);
  const [cycle, setCycle] = useState('Caminata normal');
  const [poseOverrides, setPoseOverrides] = useState({});
  const [playing, setPlaying] = useState(false);
  const [menu, setMenu] = useState('');
  const [modal, setModal] = useState('');
  const [saved, setSaved] = useState('Guardado local');
  const [toast, setToast] = useState('');
  const [localProjects, setLocalProjects] = useState([]);
  const [busy, setBusy] = useState(false);
  const [inspectorWidth, setInspectorWidth] = useState(260);
  const [timelineHeight, setTimelineHeight] = useState(219);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [audioLaneOpen, setAudioLaneOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [referenceTime, setReferenceTime] = useState(0);
  const canvasRef = useRef(null);
  const stageScrollRef = useRef(null);
  const bitmapRef = useRef(null);
  const bitmapOwnerRef = useRef({ frameId: null, layerId: null, image: null });
  const bitmapReadyRef = useRef(true);
  const dragRef = useRef(null);
  const drawingRef = useRef(null);
  const selectionRef = useRef(null);
  const lassoRef = useRef(null);
  const shapeRef = useRef(null);
  const videoRef = useRef(null);
  const referenceInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const recorderRef = useRef(null);
  const microphoneStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const renderRef = useRef(null);
  const projectRef = useRef(project);
  const frameIndexRef = useRef(frameIndex);
  const poseOverridesRef = useRef(poseOverrides);
  const guideRef = useRef(guideEnabled);
  const cycleRef = useRef(cycle);
  const guideCategoryRef = useRef(guideCategory);
  const mirrorModeRef = useRef(mirrorMode);
  const activeLayerRef = useRef(activeLayerId);
  const historyRef = useRef({ past: [], future: [] });
  const playTimerRef = useRef(null);

  useEffect(() => { projectRef.current = project; }, [project]);
  useEffect(() => { frameIndexRef.current = frameIndex; }, [frameIndex]);
  useEffect(() => { poseOverridesRef.current = poseOverrides; }, [poseOverrides]);
  useEffect(() => { guideRef.current = guideEnabled; }, [guideEnabled]);
  useEffect(() => { cycleRef.current = cycle; }, [cycle]);
  useEffect(() => { guideCategoryRef.current = guideCategory; }, [guideCategory]);
  useEffect(() => { mirrorModeRef.current = mirrorMode; }, [mirrorMode]);
  useEffect(() => { activeLayerRef.current = activeLayerId; }, [activeLayerId]);
  const frame = project.frames[frameIndex] || project.frames[0];
  const activeLayer = frame.layers.find((layer) => layer.id === activeLayerId) || frame.layers[0];
  const previewCamera = playing ? (frame.camera || { x: 0, y: 0, zoom: 1 }) : { x: 0, y: 0, zoom: 1 };

  const showToast = useCallback((message) => { setToast(message); window.clearTimeout(showToast.timer); showToast.timer = window.setTimeout(() => setToast(''), 2600); }, []);
  const pushHistory = useCallback((snapshot = projectRef.current) => {
    const history = historyRef.current;
    history.past.push(snapshot);
    if (history.past.length > 40) history.past.shift();
    history.future = [];
  }, []);
  const replaceProject = useCallback((next) => { setProject(next); projectRef.current = next; }, []);

  const currentLocalPoint = useCallback((event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * WIDTH / rect.width, y: (event.clientY - rect.top) * HEIGHT / rect.height };
  }, []);
  const toLayerPoint = useCallback((point, layer) => {
    const dx = point.x - WIDTH / 2 - (layer.x || 0); const dy = point.y - HEIGHT / 2 - (layer.y || 0);
    const angle = -((layer.rotation || 0) * Math.PI) / 180;
    return { x: WIDTH / 2 + dx * Math.cos(angle) - dy * Math.sin(angle), y: HEIGHT / 2 + dx * Math.sin(angle) + dy * Math.cos(angle) };
  }, []);

  const renderComposition = useCallback(async () => {
    const canvas = canvasRef.current; const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const currentProject = projectRef.current; const currentIndex = frameIndexRef.current;
    const current = currentProject.frames[currentIndex] || currentProject.frames[0];
    if (!current) return;
    const token = (renderRef.current?.token || 0) + 1;
    renderRef.current = { ...(renderRef.current || {}), token };
    const prevFrames = onionEnabled && !playing ? currentProject.frames.slice(Math.max(0, currentIndex - onionCount), currentIndex) : [];
    const nextFrames = onionEnabled && !playing ? currentProject.frames.slice(currentIndex + 1, currentIndex + onionCount + 1) : [];
    const prepare = async (f) => Promise.all(f.layers.map(async (layer) => ({ layer, image: layer.image ? await loadImage(layer.image) : null })));
    const referenceImagePromise = currentProject.reference?.type === 'image' ? loadImage(currentProject.reference.src) : Promise.resolve(null);
    const [before, after, layers, referenceImage] = await Promise.all([Promise.all(prevFrames.map(prepare)), Promise.all(nextFrames.map(prepare)), prepare(current), referenceImagePromise]);
    if (renderRef.current.token !== token) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT); ctx.fillStyle = current.background || '#f7f6f1'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (!playing && guideRef.current && guideCategory === 'background') paintMotionBackground(ctx, cycleRef.current, currentIndex);
    const reference = currentProject.reference;
    if (!playing && reference?.visible !== false && reference) {
      const image = reference.type === 'video' ? videoRef.current : referenceImage;
      if (image && (reference.type !== 'video' || image.readyState >= 2)) { ctx.save(); ctx.globalAlpha = reference.opacity ?? .32; drawContained(ctx, image); ctx.restore(); }
    }
    before.forEach((items) => items.forEach(({ layer, image }) => drawLayer(ctx, layer, image, '#f15e72', .17)));
    after.forEach((items) => items.forEach(({ layer, image }) => drawLayer(ctx, layer, image, '#55c894', .15)));
    const moved = dragRef.current?.type === 'layer' ? dragRef.current.temp : null;
    layers.forEach(({ layer, image }) => {
      if (layer.id === activeLayerRef.current && bitmapRef.current && bitmapRef.current.width) {
        const selection = selectionRef.current?.frameId === current.id && selectionRef.current?.layerId === layer.id ? selectionRef.current : null;
        if (selection && dragRef.current?.type === 'selection') {
          const cut = document.createElement('canvas'); cut.width = WIDTH; cut.height = HEIGHT; const cutCtx = cut.getContext('2d'); cutCtx.drawImage(bitmapRef.current, 0, 0);
          cutCtx.globalCompositeOperation = 'destination-out'; cutCtx.beginPath(); selection.path.forEach((p, index) => index ? cutCtx.lineTo(p.x, p.y) : cutCtx.moveTo(p.x, p.y)); cutCtx.closePath(); cutCtx.fill();
          drawLayer(ctx, moved ? { ...layer, ...moved } : layer, cut);
          drawSelection(ctx, moved ? { ...layer, ...moved } : layer, selection);
        } else {
          drawLayer(ctx, moved ? { ...layer, ...moved } : layer, bitmapRef.current, '', 1);
          if (selection) drawSelection(ctx, layer, selection, true, false);
        }
      } else drawLayer(ctx, moved && layer.id === activeLayerRef.current ? { ...layer, ...moved } : layer, image);
    });
    if (shapeRef.current) {
      const active = current.layers.find((layer) => layer.id === activeLayerRef.current);
      if (active) { ctx.save(); ctx.translate(WIDTH / 2 + (active.x || 0), HEIGHT / 2 + (active.y || 0)); ctx.rotate(((active.rotation || 0) * Math.PI) / 180); ctx.translate(-WIDTH / 2, -HEIGHT / 2); paintShapeMirrored(ctx, shapeRef.current, brushColor, brushSize, mirrorMode, brushOpacity / 100); ctx.restore(); }
    }
    if (lassoRef.current?.frameId === current.id && lassoRef.current.path.length > 1) {
      const layer = current.layers.find((item) => item.id === lassoRef.current.layerId);
      if (layer) { ctx.save(); ctx.translate(WIDTH / 2 + (layer.x || 0), HEIGHT / 2 + (layer.y || 0)); ctx.rotate(((layer.rotation || 0) * Math.PI) / 180); ctx.beginPath(); lassoRef.current.path.forEach((p, index) => index ? ctx.lineTo(p.x - WIDTH / 2, p.y - HEIGHT / 2) : ctx.moveTo(p.x - WIDTH / 2, p.y - HEIGHT / 2)); ctx.strokeStyle = '#ffdc77'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
    }
    if (!playing && guideRef.current) {
      if (guideCategory === 'body') paintRig(ctx, poseOverridesRef.current[current.id] || poseFor(cycleRef.current, currentIndex));
      else if (guideCategory === 'head') paintHeadGuide(ctx, cycleRef.current, currentIndex);
      else if (guideCategory === 'secondary') { paintSecondaryGuide(ctx, cycleRef.current, currentIndex); paintSecondaryGuide(ctx, cycleRef.current, currentIndex, true); }
    }
    if (!playing && (gridEnabled || mirrorMode !== 'off')) paintGrid(ctx, gridSize, mirrorMode);
  }, [onionEnabled, onionCount, guideCategory, gridEnabled, gridSize, mirrorMode, brushColor, brushSize, playing]);

  useEffect(() => { renderComposition(); }, [renderComposition, project, frameIndex, poseOverrides, guideEnabled, guideCategory, cycle, gridEnabled, gridSize, mirrorMode]);

  useEffect(() => {
    const target = bitmapRef.current;
    if (!target || !activeLayer) return;
    if (bitmapOwnerRef.current.frameId === frame.id && bitmapOwnerRef.current.layerId === activeLayerId && bitmapOwnerRef.current.image === activeLayer.image) return;
    selectionRef.current = null; lassoRef.current = null;
    target.width = WIDTH; target.height = HEIGHT;
    const ctx = target.getContext('2d'); ctx.clearRect(0, 0, WIDTH, HEIGHT);
    let alive = true; const source = activeLayer.image;
    bitmapReadyRef.current = !source;
    if (!source) { bitmapOwnerRef.current = { frameId: frame.id, layerId: activeLayerId, image: source }; renderComposition(); }
    else loadImage(source).then((image) => {
      if (!alive) return;
      if (image) ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
      bitmapOwnerRef.current = { frameId: frame.id, layerId: activeLayerId, image: source }; bitmapReadyRef.current = true; renderComposition();
    });
    return () => { alive = false; };
  }, [frame.id, activeLayerId, activeLayer?.image, renderComposition]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSaved('Guardando…');
      try { await storeProject(project); if (!cancelled) setSaved('Guardado local'); }
      catch { if (!cancelled) setSaved('Sin espacio'); }
    }, 900);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [project]);

  useEffect(() => () => window.clearInterval(playTimerRef.current), []);
  useEffect(() => {
    if (!playing) return undefined;
    const current = project.frames[frameIndexRef.current] || project.frames[0];
    playTimerRef.current = window.setTimeout(() => setFrameIndex((index) => (index + 1) % projectRef.current.frames.length), Math.max(80, (current.duration || 1) * 1000));
    return () => window.clearTimeout(playTimerRef.current);
  }, [playing, frameIndex, project]);

  useEffect(() => {
    const keydown = (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target?.isContentEditable) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); undo(); }
      else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); }
      else if (event.code === 'Space') { event.preventDefault(); setPlaying((value) => !value); }
      else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); saveLocal(); }
      else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') { event.preventDefault(); newProject(); }
      else if (event.key.toLowerCase() === 'b') setTool('pen');
      else if (event.key.toLowerCase() === 'e') setTool('eraser');
      else if (event.key.toLowerCase() === 'v') setTool('select');
      else if (event.key.toLowerCase() === 'l') setTool('lasso');
      else if (event.key.toLowerCase() === 'h') setTool('hand');
      else if (event.key === 'F6' && event.shiftKey) { event.preventDefault(); addFrame(true); }
      else if (event.key === 'F6') { event.preventDefault(); addFrame(false); }
      else if (event.key === '[') setBrushSize((size) => Math.max(1, size - 1));
      else if (event.key === ']') setBrushSize((size) => Math.min(80, size + 1));
      else if (event.key === 'ArrowRight') setFrameIndex((index) => Math.min(projectRef.current.frames.length - 1, index + 1));
      else if (event.key === 'ArrowLeft') setFrameIndex((index) => Math.max(0, index - 1));
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });

  function undo() {
    const history = historyRef.current; if (!history.past.length) return;
    history.future.push(projectRef.current); const previous = history.past.pop(); replaceProject(previous);
    setFrameIndex((index) => Math.min(index, previous.frames.length - 1)); setActiveLayerId(previous.frames[Math.min(frameIndexRef.current, previous.frames.length - 1)].layers[0]?.id || ''); setPoseOverrides(previous.poseGuides || {}); setCycle(previous.poseCycle || 'Caminata normal'); setGuideCategory(previous.guideCategory || 'body');
  }
  function redo() {
    const history = historyRef.current; if (!history.future.length) return;
    history.past.push(projectRef.current); const next = history.future.pop(); replaceProject(next);
    setFrameIndex((index) => Math.min(index, next.frames.length - 1)); setActiveLayerId(next.frames[Math.min(frameIndexRef.current, next.frames.length - 1)].layers[0]?.id || ''); setPoseOverrides(next.poseGuides || {}); setCycle(next.poseCycle || 'Caminata normal'); setGuideCategory(next.guideCategory || 'body');
  }
  function updateCurrentLayer(changes) {
    pushHistory();
    setProject((current) => ({ ...current, updatedAt: Date.now(), frames: current.frames.map((f, i) => i !== frameIndexRef.current ? f : { ...f, layers: f.layers.map((l) => l.id === activeLayerRef.current ? { ...l, ...changes } : l) }) }));
  }
  function addLayer() {
    const name = window.prompt('Nombre de la capa', `Capa ${frame.layers.length + 1}`); if (!name) return;
    pushHistory(); const layer = freshLayer(name);
    setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i === frameIndexRef.current ? { ...f, layers: [...f.layers, layer] } : f) })); setActiveLayerId(layer.id);
  }
  function deleteLayer() {
    if (frame.layers.length < 2) { showToast('Un fotograma debe conservar al menos una capa.'); return; }
    pushHistory(); const nextLayers = frame.layers.filter((layer) => layer.id !== activeLayerId);
    setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i === frameIndexRef.current ? { ...f, layers: nextLayers } : f) })); setActiveLayerId(nextLayers[0].id);
  }
  function reorderLayer(index, offset) {
    const nextIndex = index + offset; if (nextIndex < 0 || nextIndex >= frame.layers.length) return;
    pushHistory(); const next = [...frame.layers]; [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i === frameIndexRef.current ? { ...f, layers: next } : f) }));
  }
  function addFrame(duplicate = false) {
    pushHistory(); const newFrame = freshFrame(projectRef.current.frames.length + 1, frame, !duplicate);
    const nextFrames = relabelFrames([...projectRef.current.frames.slice(0, frameIndexRef.current + 1), newFrame, ...projectRef.current.frames.slice(frameIndexRef.current + 1)]);
    replaceProject({ ...projectRef.current, frames: nextFrames }); setFrameIndex(frameIndexRef.current + 1); setActiveLayerId(newFrame.layers[0].id); setPlaying(false);
  }
  function deleteFrame() {
    if (project.frames.length < 2) { showToast('El proyecto debe conservar al menos un fotograma.'); return; }
    pushHistory(); const next = relabelFrames(project.frames.filter((_, index) => index !== frameIndex));
    replaceProject({ ...project, frames: next }); const nextIndex = Math.max(0, frameIndex - 1); setFrameIndex(nextIndex); setActiveLayerId(next[nextIndex].layers[0].id);
  }
  function newProject() {
    if (!window.confirm('¿Crear un proyecto nuevo? El proyecto actual ya está guardado en este dispositivo.')) return;
    const next = freshProject(); historyRef.current = { past: [], future: [] }; replaceProject(next); setFrameIndex(0); setActiveLayerId(next.frames[0].layers[0].id); setPoseOverrides({}); poseOverridesRef.current = {}; setCycle(next.poseCycle); setGuideCategory(next.guideCategory); setRigTransformMode(false); setModal(''); setMenu('');
  }
  async function saveLocal() {
    try { await storeProject(projectRef.current); setSaved('Guardado local'); showToast('Proyecto guardado en este dispositivo.'); }
    catch { showToast('No se pudo guardar. Comprueba el almacenamiento disponible.'); }
    setMenu('');
  }
  async function openLoadDialog() {
    try { setLocalProjects(await readProjects()); setModal('load'); setMenu(''); }
    catch { showToast('IndexedDB no está disponible en este navegador.'); }
  }
  function loadProject(next) {
    const loaded = { ...next, poseCycle: next.poseCycle || 'Caminata normal', guideCategory: next.guideCategory || 'body', poseGuides: next.poseGuides || {}, audioTracks: next.audioTracks || [], reference: next.reference || null };
    historyRef.current = { past: [], future: [] }; replaceProject(loaded); setFrameIndex(0); setActiveLayerId(next.frames[0].layers[0].id); setPoseOverrides(loaded.poseGuides); poseOverridesRef.current = loaded.poseGuides; setCycle(loaded.poseCycle); setGuideCategory(loaded.guideCategory); setAudioLaneOpen(loaded.audioTracks.length > 0); setModal(''); showToast(`Abierto: ${next.name}`);
  }

  function pointToPoseNode(point, currentPose) {
    let closest = null; let distance = 30;
    for (const [key, p] of Object.entries(currentPose)) { const d = Math.hypot(p.x - point.x, p.y - point.y); if (d < distance) { closest = key; distance = d; } }
    return closest;
  }
  function savePose(nextPose, shouldRecord = true) {
    if (shouldRecord) pushHistory();
    poseOverridesRef.current = { ...poseOverridesRef.current, [frame.id]: nextPose };
    setPoseOverrides(poseOverridesRef.current);
    setProject((current) => ({ ...current, poseGuides: { ...(current.poseGuides || {}), [frame.id]: nextPose } }));
  }
  function transformPose(action) {
    const currentPose = poseOverridesRef.current[frame.id] || poseFor(cycle, frameIndex); const center = currentPose.pelvis;
    const next = Object.fromEntries(Object.entries(currentPose).map(([key, point]) => {
      let x = point.x - center.x; let y = point.y - center.y;
      if (action === 'larger') { x *= 1.08; y *= 1.08; }
      if (action === 'smaller') { x *= .92; y *= .92; }
      if (action === 'left' || action === 'right') { const a = (action === 'left' ? -6 : 6) * Math.PI / 180; [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }
      return [key, { x: center.x + x, y: center.y + y }];
    }));
    savePose(next);
  }
  function resizeDock(event, type) {
    event.preventDefault(); event.stopPropagation();
    const start = { x: event.clientX, y: event.clientY, inspector: inspectorWidth, timeline: timelineHeight };
    const move = (nextEvent) => {
      if (type === 'inspector') setInspectorWidth(Math.max(210, Math.min(420, start.inspector + start.x - nextEvent.clientX)));
      else { const maxHeight = Math.max(170, Math.min(430, window.innerHeight - 56 - 46 - 260 - 16)); setTimelineHeight(Math.max(170, Math.min(maxHeight, start.timeline + start.y - nextEvent.clientY))); }
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up, { once: true }); window.addEventListener('pointercancel', up, { once: true });
  }
  function floodFill(x, y) {
    const canvas = bitmapRef.current; const ctx = canvas.getContext('2d');
    const pixels = ctx.getImageData(0, 0, WIDTH, HEIGHT); const data = pixels.data;
    const sx = Math.max(0, Math.min(WIDTH - 1, Math.floor(x))); const sy = Math.max(0, Math.min(HEIGHT - 1, Math.floor(y)));
    const start = (sy * WIDTH + sx) * 4; const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
    const fill = [parseInt(brushColor.slice(1, 3), 16), parseInt(brushColor.slice(3, 5), 16), parseInt(brushColor.slice(5, 7), 16), Math.round(brushOpacity * 2.55)];
    if (target.every((value, i) => Math.abs(value - fill[i]) < 4)) return;
    const tolerance = Math.round(fillTolerance * 2.55);
    const visited = new Uint8Array(WIDTH * HEIGHT); const stack = [sy * WIDTH + sx]; let work = 0;
    while (stack.length && work++ < WIDTH * HEIGHT) {
      const pos = stack.pop(); if (pos < 0 || pos >= WIDTH * HEIGHT || visited[pos]) continue; visited[pos] = 1;
      const offset = pos * 4;
      if (Math.abs(data[offset] - target[0]) > tolerance || Math.abs(data[offset + 1] - target[1]) > tolerance || Math.abs(data[offset + 2] - target[2]) > tolerance || Math.abs(data[offset + 3] - target[3]) > tolerance) continue;
      data[offset] = fill[0]; data[offset + 1] = fill[1]; data[offset + 2] = fill[2]; data[offset + 3] = fill[3];
      if (pos % WIDTH) stack.push(pos - 1); if (pos % WIDTH < WIDTH - 1) stack.push(pos + 1); stack.push(pos - WIDTH, pos + WIDTH);
    }
    ctx.putImageData(pixels, 0, 0); renderComposition();
  }
  function onPointerDown(event) {
    if (!activeLayer) return;
    const point = currentLocalPoint(event); const currentPose = poseOverrides[frame.id] || poseFor(cycle, frameIndex);
    if (guideEnabled && (tool === 'select' || tool === 'hand')) {
      const joint = pointToPoseNode(point, currentPose);
      if (joint) { pushHistory(); dragRef.current = { type: 'rig', joint, pointerId: event.pointerId }; event.currentTarget.setPointerCapture(event.pointerId); return; }
      if (rigTransformMode && tool === 'select') { pushHistory(); dragRef.current = { type: 'rig-all', start: point, initial: clone(currentPose), pointerId: event.pointerId }; event.currentTarget.setPointerCapture(event.pointerId); return; }
    }
    if (tool === 'hand') {
      const viewport = stageScrollRef.current; dragRef.current = { type: 'pan', start: { x: event.clientX, y: event.clientY }, scroll: { x: viewport.scrollLeft, y: viewport.scrollTop }, pointerId: event.pointerId }; event.currentTarget.setPointerCapture(event.pointerId); return;
    }
    if (tool === 'eyedropper') {
      const pixel = canvasRef.current.getContext('2d').getImageData(Math.max(0, Math.min(WIDTH - 1, Math.floor(point.x))), Math.max(0, Math.min(HEIGHT - 1, Math.floor(point.y))), 1, 1).data;
      if (pixel[3]) setBrushColor(`#${[pixel[0], pixel[1], pixel[2]].map((value) => value.toString(16).padStart(2, '0')).join('')}`);
      return;
    }
    if (!bitmapReadyRef.current) { showToast('Cargando contenido de la capa…'); return; }
    if (activeLayer.locked) { showToast('Esta capa está bloqueada.'); return; }
    const local = toLayerPoint(point, activeLayer);
    if (tool === 'lasso') {
      const selection = selectionRef.current;
      if (selection?.frameId === frame.id && selection?.layerId === activeLayer.id && pointInPolygon(local, selection.path)) {
        dragRef.current = { type: 'selection', start: local, initial: { x: selection.x, y: selection.y }, pointerId: event.pointerId };
      } else {
        selectionRef.current = null; pushHistory(); lassoRef.current = { frameId: frame.id, layerId: activeLayer.id, path: [local] };
      }
      event.currentTarget.setPointerCapture(event.pointerId); renderComposition(); return;
    }
    if (tool === 'select') {
      dragRef.current = { type: 'layer', start: point, initial: { x: activeLayer.x || 0, y: activeLayer.y || 0, rotation: activeLayer.rotation || 0 }, temp: { x: activeLayer.x || 0, y: activeLayer.y || 0, rotation: activeLayer.rotation || 0 }, pointerId: event.pointerId };
      event.currentTarget.setPointerCapture(event.pointerId); return;
    }
    if (tool === 'text') {
      const value = window.prompt('Texto para el fotograma'); if (!value) return;
      const ctx = bitmapRef.current.getContext('2d'); pushHistory(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = brushOpacity / 100; ctx.shadowBlur = 0; ctx.fillStyle = brushColor; ctx.font = `600 ${Math.max(22, brushSize * 9)}px sans-serif`; ctx.textBaseline = 'top';
      value.split('\n').forEach((line, index) => ctx.fillText(line, local.x, local.y + index * Math.max(22, brushSize * 10))); commitBitmap(); return;
    }
    if (tool === 'fill') {
      pushHistory(); const points = [{ x: local.x, y: local.y }];
      if (mirrorMode === 'vertical' || mirrorMode === 'both') points.push({ x: WIDTH - local.x, y: local.y });
      if (mirrorMode === 'horizontal' || mirrorMode === 'both') points.push({ x: local.x, y: HEIGHT - local.y });
      if (mirrorMode === 'both') points.push({ x: WIDTH - local.x, y: HEIGHT - local.y });
      points.forEach((target) => floodFill(target.x, target.y)); commitBitmap(); return;
    }
    if (tool === 'ruleLine' || tool === 'ruleCircle' || tool === 'ruleSquare') {
      pushHistory(); shapeRef.current = { type: tool, start: local, end: local }; drawingRef.current = { before: projectRef.current, pointerId: event.pointerId, shape: true };
      event.currentTarget.setPointerCapture(event.pointerId); renderComposition(); return;
    }
    drawingRef.current = { before: projectRef.current, pointerId: event.pointerId, last: local };
    const ctx = bitmapRef.current.getContext('2d'); const size = brushSize;
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : tool === 'marker' ? 'multiply' : 'source-over'; ctx.globalAlpha = (brushOpacity / 100) * (tool === 'marker' ? .5 : 1);
    ctx.strokeStyle = brushColor; ctx.fillStyle = brushColor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = tool === 'pencil' ? Math.max(1, size * .6) : tool === 'airbrush' ? size * 2.7 : tool === 'brush' ? size * 1.45 : tool === 'marker' ? size * 2.2 : size;
    ctx.shadowColor = brushColor; ctx.shadowBlur = tool === 'airbrush' ? size * 2.3 : 0;
    if (tool === 'pencil') ctx.globalAlpha *= .72;
    const pressure = event.pressure > 0 ? .35 + .65 * event.pressure : 1;
    strokeSegment(ctx, local, { x: local.x + .01, y: local.y + .01 }, tool, size, mirrorMode, pressure);
    event.currentTarget.setPointerCapture(event.pointerId); renderComposition();
  }
  function onPointerMove(event) {
    const drag = dragRef.current;
    if (drag?.type === 'pan') {
      const viewport = stageScrollRef.current; viewport.scrollLeft = drag.scroll.x - (event.clientX - drag.start.x); viewport.scrollTop = drag.scroll.y - (event.clientY - drag.start.y); return;
    }
    if (drag?.type === 'selection') {
      const point = toLayerPoint(currentLocalPoint(event), activeLayer); const selection = selectionRef.current;
      if (selection) { selection.x = drag.initial.x + point.x - drag.start.x; selection.y = drag.initial.y + point.y - drag.start.y; }
      renderComposition(); return;
    }
    if (lassoRef.current?.frameId === frame.id && lassoRef.current?.layerId === activeLayer?.id) {
      const point = toLayerPoint(currentLocalPoint(event), activeLayer); const points = lassoRef.current.path; const last = points[points.length - 1];
      if (Math.hypot(last.x - point.x, last.y - point.y) > 4) points.push(point);
      renderComposition(); return;
    }
    if (drag?.type === 'rig') {
      const point = currentLocalPoint(event); const nextPose = clone(poseOverridesRef.current[frame.id] || poseFor(cycle, frameIndex)); nextPose[drag.joint] = point; savePose(nextPose, false); return;
    }
    if (drag?.type === 'rig-all') {
      const point = currentLocalPoint(event); const dx = point.x - drag.start.x; const dy = point.y - drag.start.y;
      const center = drag.initial.pelvis; const angle = event.shiftKey ? (dx / 3) * Math.PI / 180 : 0;
      const scale = event.altKey ? Math.max(.3, Math.min(2, 1 + dy / 300)) : 1;
      const nextPose = Object.fromEntries(Object.entries(drag.initial).map(([key, item]) => {
        const x = (item.x - center.x) * scale; const y = (item.y - center.y) * scale;
        return [key, { x: center.x + dx + x * Math.cos(angle) - y * Math.sin(angle), y: center.y + dy + x * Math.sin(angle) + y * Math.cos(angle) }];
      }));
      savePose(nextPose, false); return;
    }
    if (drag?.type === 'layer') {
      const point = currentLocalPoint(event); const dx = point.x - drag.start.x; const dy = point.y - drag.start.y;
      if (event.shiftKey) {
        const center = { x: WIDTH / 2 + drag.initial.x, y: HEIGHT / 2 + drag.initial.y };
        const a = Math.atan2(drag.start.y - center.y, drag.start.x - center.x); const b = Math.atan2(point.y - center.y, point.x - center.x);
        drag.temp.rotation = drag.initial.rotation + ((b - a) * 180) / Math.PI;
      } else { drag.temp.x = drag.initial.x + dx; drag.temp.y = drag.initial.y + dy; }
      renderComposition(); return;
    }
    if (!drawingRef.current || !bitmapRef.current) return;
    const point = toLayerPoint(currentLocalPoint(event), activeLayer);
    if (drawingRef.current.shape && shapeRef.current) { shapeRef.current.end = point; renderComposition(); return; }
    const rawPoint = point; const previous = drawingRef.current.last || rawPoint; const smoothing = Math.max(.12, 1 - stabilizer / 115);
    const smoothPoint = { x: previous.x + (rawPoint.x - previous.x) * smoothing, y: previous.y + (rawPoint.y - previous.y) * smoothing }; const ctx = bitmapRef.current.getContext('2d');
    const pressure = event.pressure > 0 ? .35 + .65 * event.pressure : 1;
    ctx.lineWidth = (tool === 'pencil' ? Math.max(1, brushSize * .6) : tool === 'airbrush' ? brushSize * 2.7 : tool === 'brush' ? brushSize * 1.45 : tool === 'marker' ? brushSize * 2.2 : brushSize) * pressure;
    strokeSegment(ctx, previous, smoothPoint, tool, brushSize, mirrorModeRef.current, pressure); drawingRef.current.last = smoothPoint;
    renderComposition();
  }
  function commitBitmap() {
    const image = bitmapRef.current.toDataURL('image/png');
    bitmapOwnerRef.current = { frameId: frame.id, layerId: activeLayerRef.current, image }; bitmapReadyRef.current = true;
    setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i !== frameIndexRef.current ? f : { ...f, layers: f.layers.map((layer) => layer.id === activeLayerRef.current ? { ...layer, image } : layer) }) }));
  }
  function onPointerUp(event) {
    const drag = dragRef.current;
    if (drag?.type === 'pan') { dragRef.current = null; return; }
    if (drag?.type === 'selection') {
      const selection = selectionRef.current;
      if (selection && bitmapRef.current) {
        const ctx = bitmapRef.current.getContext('2d'); ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); selection.path.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(selection.image, selection.x, selection.y);
      }
      selectionRef.current = null; dragRef.current = null; commitBitmap(); renderComposition(); return;
    }
    if (shapeRef.current && drawingRef.current?.shape) {
      shapeRef.current.end = toLayerPoint(currentLocalPoint(event), activeLayer);
      const ctx = bitmapRef.current.getContext('2d'); ctx.globalAlpha = brushOpacity / 100; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
      paintShapeMirrored(ctx, shapeRef.current, brushColor, brushSize, mirrorModeRef.current, brushOpacity / 100); shapeRef.current = null; drawingRef.current = null; commitBitmap(); renderComposition(); return;
    }
    if (lassoRef.current) {
      const drawn = lassoRef.current; const points = drawn.path;
      if (points.length >= 3 && bitmapRef.current) {
        const image = document.createElement('canvas'); image.width = WIDTH; image.height = HEIGHT; const ctx = image.getContext('2d');
        ctx.beginPath(); points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)); ctx.closePath(); ctx.clip(); ctx.drawImage(bitmapRef.current, 0, 0);
        selectionRef.current = { ...drawn, image, path: points, x: 0, y: 0 };
      }
      lassoRef.current = null; renderComposition(); return;
    }
    if (drag?.type === 'layer') { pushHistory(); updateLayerWithoutHistory(drag.temp); dragRef.current = null; return; }
    if (drag?.type === 'rig' || drag?.type === 'rig-all') { dragRef.current = null; return; }
    if (drawingRef.current) { pushHistory(drawingRef.current.before); drawingRef.current = null; commitBitmap(); }
  }
  function updateLayerWithoutHistory(changes) {
    setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i !== frameIndexRef.current ? f : { ...f, layers: f.layers.map((l) => l.id === activeLayerRef.current ? { ...l, ...changes } : l) }) }));
  }

  async function composeFrame(targetFrame) {
    const canvas = document.createElement('canvas'); canvas.width = WIDTH; canvas.height = HEIGHT;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = targetFrame.background || '#f7f6f1'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (const layer of targetFrame.layers) drawLayer(ctx, layer, layer.image ? await loadImage(layer.image) : null);
    const camera = targetFrame.camera || { x: 0, y: 0, zoom: 1 };
    if (camera.zoom !== 1 || camera.x || camera.y) {
      const output = document.createElement('canvas'); output.width = WIDTH; output.height = HEIGHT; const out = output.getContext('2d'); out.fillStyle = targetFrame.background || '#f7f6f1'; out.fillRect(0, 0, WIDTH, HEIGHT);
      out.translate(WIDTH / 2 + (camera.x || 0), HEIGHT / 2 + (camera.y || 0)); out.scale(camera.zoom || 1, camera.zoom || 1); out.drawImage(canvas, -WIDTH / 2, -HEIGHT / 2); return output;
    }
    return canvas;
  }
  async function exportPngSequence() {
    setBusy(true); setMenu(''); showToast('Preparando la secuencia PNG…');
    try {
      const files = [];
      for (let i = 0; i < project.frames.length; i++) {
        const canvas = await composeFrame(project.frames[i]);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) files.push({ name: `frame-${String(i + 1).padStart(4, '0')}.png`, data: await blob.arrayBuffer() });
      }
      download(zipFiles(files), `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-png.zip`); showToast(`Secuencia lista: ${files.length} imágenes PNG.`);
    } catch { showToast('No se pudo exportar la secuencia.'); }
    setBusy(false);
  }
  async function exportWebm() {
    setMenu('');
    const canvas = document.createElement('canvas'); canvas.width = WIDTH; canvas.height = HEIGHT;
    if (!canvas?.captureStream || !window.MediaRecorder) { showToast('Este navegador no permite grabar WebM sin conexión.'); return; }
    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) { showToast('No hay un codificador WebM o MP4 disponible en este navegador.'); return; }
    setBusy(true); setPlaying(false); showToast('Renderizando animación…');
    const frames = projectRef.current.frames; const ctx = canvas.getContext('2d');
    try { ctx.drawImage(await composeFrame(frames[0]), 0, 0); }
    catch { setBusy(false); showToast('No se pudo preparar el primer fotograma.'); return; }
    const stream = canvas.captureStream(projectRef.current.fps); const recorder = new MediaRecorder(stream, { mimeType }); const chunks = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; }); recorder.start();
    try {
      for (let i = 0; i < frames.length; i++) {
        if (i > 0) { const rendered = await composeFrame(frames[i]); ctx.clearRect(0, 0, WIDTH, HEIGHT); ctx.drawImage(rendered, 0, 0); }
        await new Promise((resolve) => setTimeout(resolve, Math.max(120, frames[i].duration * 1000)));
      }
      recorder.stop(); await stopped; const extension = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
      download(new Blob(chunks, { type: mimeType }), `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${extension}`);
      showToast(`Video ${extension.toUpperCase()} exportado localmente.`);
    } catch { if (recorder.state !== 'inactive') recorder.stop(); showToast('La exportación se interrumpió.'); }
    setBusy(false); stream.getTracks().forEach((track) => track.stop());
  }
  function exportProject() {
    const json = new Blob([JSON.stringify(projectRef.current)], { type: 'application/json' });
    download(json, `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.alc`); setMenu(''); showToast('Archivo de proyecto descargado.');
  }
  function importProjectFile(event) {
    const file = event.target.files?.[0]; if (!file) return;
    file.text().then((text) => { const imported = JSON.parse(text); if (!Array.isArray(imported.frames) || !imported.frames.length) throw new Error('Proyecto inválido'); loadProject({ ...imported, id: uid() }); }).catch(() => showToast('El archivo seleccionado no es un proyecto válido.'));
    event.target.value = '';
  }
  function applyTween() {
    const start = Number(document.getElementById('tween-start')?.value || 1) - 1;
    const end = Number(document.getElementById('tween-end')?.value || project.frames.length) - 1;
    const amount = Math.abs(end - start); if (amount < 2) { showToast('Elige al menos tres fotogramas para interpolar.'); return; }
    pushHistory(); const direction = end > start ? 1 : -1; const aFrame = project.frames[start]; const bFrame = project.frames[end];
    const a = aFrame?.layers.find((l) => l.id === activeLayerId); const b = bFrame?.layers.find((l) => l.id === activeLayerId);
    if (!a || !b) { showToast('La capa activa debe existir al inicio y al final.'); return; }
    const next = clone(project.frames);
    for (let step = 1; step < amount; step++) {
      const t = step / amount; const target = next[start + direction * step].layers.find((l) => l.id === activeLayerId);
      if (target) { target.x = a.x + (b.x - a.x) * t; target.y = a.y + (b.y - a.y) * t; target.rotation = a.rotation + (b.rotation - a.rotation) * t; }
    }
    setProject({ ...project, frames: next }); setModal(''); showToast('Movimiento interpolado entre fotogramas.');
  }
  function changeGuideCategory(category) {
    const nextCycle = guideOptions[category][0]; pushHistory(); setGuideCategory(category); setCycle(nextCycle); setPoseOverrides({}); poseOverridesRef.current = {}; setRigTransformMode(false);
    setProject((current) => ({ ...current, guideCategory: category, poseCycle: nextCycle, poseGuides: {} })); setGuideEnabled(true);
  }
  function changeGuideCycle(nextCycle) {
    pushHistory(); setCycle(nextCycle); setPoseOverrides({}); poseOverridesRef.current = {};
    setProject((current) => ({ ...current, poseCycle: nextCycle, poseGuides: {} }));
  }
  function applyCameraEffect(effect) {
    pushHistory(); const start = frameIndexRef.current; const patterns = {
      boom: [{ zoom: 1 }, { zoom: 1.14 }, { zoom: 1.62 }, { zoom: 1.36 }, { zoom: 1 }],
      shake: [{ x: -15, y: 8 }, { x: 13, y: -10 }, { x: -10, y: -6 }, { x: 12, y: 7 }, { x: -5, y: 4 }, { x: 0, y: 0 }],
      pan: [{ x: -90 }, { x: -55 }, { x: -20 }, { x: 20 }, { x: 55 }, { x: 90 }, { x: 120 }, { x: 145 }],
    };
    const values = patterns[effect]; const frames = projectRef.current.frames.map((item, index) => {
      const step = index - start; if (step < 0 || step >= values.length) return item;
      const value = values[step]; return { ...item, camera: { x: value.x ?? 0, y: value.y ?? 0, zoom: value.zoom ?? 1, effect } };
    });
    replaceProject({ ...projectRef.current, frames }); setCameraOpen(true); showToast(effect === 'boom' ? 'Zoom Boom aplicado a la cámara.' : effect === 'shake' ? 'Camera Shake aplicado a la cámara.' : 'Paneo cinematográfico aplicado.');
  }
  function updateCamera(changes) {
    pushHistory(); setProject((current) => ({ ...current, frames: current.frames.map((item, index) => index === frameIndexRef.current ? { ...item, camera: { x: 0, y: 0, zoom: 1, ...(item.camera || {}), ...changes } } : item) }));
  }
  async function importReference(event) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) { showToast('Elige una imagen o un video local.'); return; }
    try {
      const src = await readFileData(file); const type = file.type.startsWith('video/') ? 'video' : 'image'; pushHistory();
      setProject((current) => ({ ...current, reference: { type, src, name: file.name, visible: true, opacity: .32 } })); setReferenceTime(0); setTimelineHeight((height) => Math.max(height, 270));
      showToast(type === 'video' ? 'Video local listo para calcar fotograma a fotograma.' : 'Imagen local añadida como guía de rotoscopia.');
    } catch { showToast('No se pudo leer el archivo seleccionado.'); }
  }
  function captureReferenceFrame() {
    const video = videoRef.current; const reference = project.reference;
    const source = reference?.type === 'video' ? video : null;
    if (reference?.type === 'video' && (!video || video.readyState < 2)) { showToast('Espera a que el video cargue el fotograma.'); return; }
    if (!reference) return;
    const capture = document.createElement('canvas'); capture.width = WIDTH; capture.height = HEIGHT;
    const draw = (image) => { if (!image) return; drawContained(capture.getContext('2d'), image); pushHistory(); const layer = freshLayer(reference.type === 'video' ? `Rotoscopia ${frame.label}` : `Referencia ${frame.label}`); layer.image = capture.toDataURL('image/png'); setProject((current) => ({ ...current, frames: current.frames.map((item, index) => index !== frameIndexRef.current ? item : { ...item, layers: [...item.layers, layer] }) })); setActiveLayerId(layer.id); showToast('Referencia fijada en una capa raster.'); };
    if (reference.type === 'image') loadImage(reference.src).then(draw); else draw(source);
  }
  function importAudio(event) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|webm)$/i.test(file.name)) { showToast('Importa una pista MP3, WAV, M4A u OGG.'); return; }
    readFileData(file).then((src) => {
      pushHistory(); const track = { id: uid(), name: file.name, src, volume: 1, trimStart: 0, trimEnd: 0, duration: 0 };
      setProject((current) => ({ ...current, audioTracks: [...(current.audioTracks || []), track] })); setAudioLaneOpen(true); setTimelineHeight((height) => Math.max(height, cameraOpen ? 370 : 285)); showToast('Pista de audio local añadida.');
    }).catch(() => showToast('No se pudo leer el archivo de audio.'));
  }
  function updateAudioTrack(id, changes, record = true) {
    if (record) pushHistory(); setProject((current) => ({ ...current, audioTracks: (current.audioTracks || []).map((track) => track.id === id ? { ...track, ...changes } : track) }));
  }
  function removeAudioTrack(id) {
    pushHistory(); setProject((current) => ({ ...current, audioTracks: (current.audioTracks || []).filter((track) => track.id !== id) }));
  }
  async function toggleVoiceRecording() {
    if (recorderRef.current?.state === 'recording') { recorderRef.current.stop(); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { showToast('La grabación requiere un navegador con soporte de micrófono.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); microphoneStreamRef.current = stream;
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined); recorderRef.current = recorder; audioChunksRef.current = []; const startedAt = Date.now();
      recorder.ondataavailable = (event) => { if (event.data.size) audioChunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        const duration = Math.max(.1, (Date.now() - startedAt) / 1000); const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop()); microphoneStreamRef.current = null; setRecording(false);
        try { const src = await readFileData(blob); pushHistory(); const track = { id: uid(), name: `Voz ${new Date().toLocaleTimeString()}`, src, volume: 1, trimStart: 0, trimEnd: duration, duration }; setProject((current) => ({ ...current, audioTracks: [...(current.audioTracks || []), track] })); setAudioLaneOpen(true); setTimelineHeight((height) => Math.max(height, cameraOpen ? 370 : 285)); showToast('Grabación de voz guardada en este proyecto.'); }
        catch { showToast('No se pudo guardar la grabación local.'); }
      };
      recorder.start(); setRecording(true); showToast('Grabando voz desde el micrófono… Pulsa de nuevo para detener.');
    } catch { showToast('No se concedió acceso al micrófono.'); }
  }
  function deleteReference() { pushHistory(); setProject((current) => ({ ...current, reference: null })); setReferenceTime(0); }
  function handleReferenceScrub(value) { const video = videoRef.current; if (video) { video.currentTime = Number(value); setReferenceTime(Number(value)); renderComposition(); } }

  return <div className="studio-shell" style={{ gridTemplateRows: `56px 46px minmax(260px, 1fr) ${timelineHeight}px` }}>
    <header className="topbar">
      <div className="brand-block"><div className="brand-mark"><span>L</span><i /></div><div className="brand-copy"><b>ANIME LEUDY CRACK</b><small>ANIMATION STUDIO <span>•</span> OFFLINE READY</small></div></div>
      <div className="top-divider" />
      <div className="project-name"><span className="project-dot"/><input aria-label="Nombre del proyecto" value={project.name} onChange={(event) => setProject({ ...project, name: event.target.value })} /><span className="save-state"><i />{saved}</span></div>
      <div className="topbar-spacer" />
      <div className="undo-group"><RoundButton icon="undo" title="Deshacer (Ctrl+Z)" onClick={undo} disabled={!historyRef.current.past.length} /><RoundButton icon="redo" title="Rehacer (Ctrl+Y)" onClick={redo} disabled={!historyRef.current.future.length} /></div>
      <div className="top-divider short" />
      <div className="project-menu-wrap">
        <button className={`menu-button ${menu === 'project' ? 'menu-open' : ''}`} onClick={() => setMenu(menu === 'project' ? '' : 'project')}>Proyecto <Icon name="down" size={13}/></button>
        {menu === 'project' && <div className="dropdown-menu"><button onClick={newProject}><Icon name="plus"/>Nuevo proyecto <kbd>Ctrl+N</kbd></button><button onClick={saveLocal}><Icon name="save"/>Guardar local <kbd>Ctrl+S</kbd></button><button onClick={openLoadDialog}><Icon name="folder"/>Cargar proyecto</button><label className="menu-label"><Icon name="download"/>Importar archivo<input type="file" accept=".alc,.json,application/json" onChange={importProjectFile}/></label><div className="menu-separator"/><button onClick={exportProject}><Icon name="download"/>Exportar proyecto (.alc)</button></div>}
      </div>
      <div className="export-wrap"><button className="export-button" onClick={() => setMenu(menu === 'export' ? '' : 'export')} disabled={busy}><Icon name="download" size={16}/><span>{busy ? 'Procesando…' : 'Exportar'}</span><Icon name="down" size={12}/></button>
        {menu === 'export' && <div className="dropdown-menu export-menu"><button onClick={exportWebm}><span className="format-chip webm">WEBM</span>Exportar video</button><button onClick={exportPngSequence}><span className="format-chip png">PNG</span>Secuencia PNG (.zip)</button><button onClick={exportProject}><span className="format-chip alc">ALC</span>Proyecto editable</button><div className="export-note">WebM o MP4 si el navegador lo admite. Todo se procesa aquí.</div></div>}
      </div>
    </header>

    <div className="contextbar">
      <div className="context-tool"><span className="context-icon"><Icon name={toolItems.find((item) => item[0] === tool)?.[2] || 'pen'} size={15}/></span><span>{toolItems.find((item) => item[0] === tool)?.[1]}</span><span className="context-divider"/></div>
      <div className="brush-control"><span>Tamaño</span><input aria-label="Tamaño del pincel" type="range" min="1" max="80" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))}/><b>{brushSize}px</b></div>
      <div className="context-divider" />
      <label className="color-control"><span className="color-swatch" style={{ background: brushColor }}><input aria-label="Color de pincel" type="color" value={brushColor} onChange={(event) => setBrushColor(event.target.value)}/></span><span>Color</span></label>
      <div className="context-divider" />
      <div className="brush-control opacity-control"><span>Opacidad</span><input aria-label="Opacidad del pincel" type="range" min="5" max="100" value={brushOpacity} onChange={(event) => setBrushOpacity(Number(event.target.value))}/><b>{brushOpacity}%</b></div>
      {['pen', 'pencil', 'brush', 'marker', 'pixel', 'airbrush'].includes(tool) && <div className="brush-control stabilizer-control"><span>Estabilizador</span><input aria-label="Suavizado del trazo" type="range" min="0" max="100" value={stabilizer} onChange={(event) => setStabilizer(Number(event.target.value))}/><b>{stabilizer}</b></div>}
      {tool === 'fill' && <div className="brush-control tolerance-control"><span>Tolerancia</span><input aria-label="Tolerancia de cubeta" type="range" min="0" max="100" value={fillTolerance} onChange={(event) => setFillTolerance(Number(event.target.value))}/><b>{fillTolerance}</b></div>}
      <button className={`context-chip ${gridEnabled ? 'chip-on' : ''}`} onClick={() => setGridEnabled(!gridEnabled)}><Icon name="grid" size={14}/>Cuadrícula</button>
      {gridEnabled && <div className="brush-control grid-size-control"><span>{gridSize}px</span><input aria-label="Tamaño de cuadrícula" type="range" min="12" max="100" step="4" value={gridSize} onChange={(event) => setGridSize(Number(event.target.value))}/></div>}
      <button className={`context-chip ${mirrorMode !== 'off' ? 'chip-on' : ''}`} title="Alternar simetría vertical, horizontal, ambas o apagada" onClick={() => setMirrorMode((mode) => mode === 'off' ? 'vertical' : mode === 'vertical' ? 'horizontal' : mode === 'horizontal' ? 'both' : 'off')}><Icon name="mirror" size={15}/>Espejo <span className="mirror-label">{mirrorMode === 'off' ? 'Off' : mirrorMode === 'vertical' ? 'V' : mirrorMode === 'horizontal' ? 'H' : 'V+H'}</span></button>
      <div className="context-spacer" />
      <div className="onion-control"><button className={`context-chip ${onionEnabled ? 'chip-on' : ''}`} onClick={() => setOnionEnabled(!onionEnabled)}><Icon name="onion" size={15}/>Cebolla</button><button className="chip-count" title="Cambiar cuadros visibles: 1, 2 o 3" onClick={() => setOnionCount((count) => count % 3 + 1)}>{onionCount}</button></div>
      <button className={`context-chip ${guideEnabled ? 'chip-on' : ''}`} onClick={() => setGuideEnabled(!guideEnabled)}><Icon name="rig" size={15}/>Maniquí</button>
      <div className="context-divider" />
      <div className="zoom-control"><button onClick={() => setZoom((z) => Math.max(.25, Math.round((z - .05) * 100) / 100))}>−</button><input aria-label="Zoom del lienzo" type="range" min="25" max="110" value={Math.round(zoom * 100)} onChange={(event) => setZoom(Number(event.target.value) / 100)}/><button onClick={() => setZoom((z) => Math.min(1.1, Math.round((z + .05) * 100) / 100))}>+</button><b>{Math.round(zoom * 100)}%</b></div>
    </div>

    <main className="editor-main">
      <aside className="tool-rail"><div className="tool-stack">{toolItems.map((item) => <ToolButton key={item[0]} item={item} active={tool === item[0]} onClick={() => setTool(item[0])}/>)}</div><div className="rail-separator"/><button className="tool-button effects-tool" title="Efectos anime" onClick={() => setModal('effects')}><Icon name="sparkle" size={20}/></button><div className="rail-bottom"><div className="shortcut-key">B</div><span>atajos</span></div></aside>
      <section className="canvas-area">
        <div className="canvas-toolbar"><div className="canvas-breadcrumb"><span>LIENZO</span><Icon name="chevron" size={13}/><b>{project.name}</b><span className="canvas-size-tag">1280 × 720</span></div><div className="canvas-toolbar-right"><span className="offline-chip"><i/>MODO LOCAL</span><button className="reference-button" onClick={() => referenceInputRef.current?.click()}><Icon name="image" size={14}/>Importar referencia</button>{project.reference && <><button className="reference-button" title="Fijar imagen/video a una capa" onClick={captureReferenceFrame}>Fijar en capa</button>{project.reference.type === 'video' && <div className="reference-scrub"><button onClick={() => handleReferenceScrub(Math.max(0, referenceTime - 1 / project.fps))}>−</button><input aria-label="Fotograma de referencia de video" type="range" min="0" max={videoRef.current?.duration || 1} step={1 / project.fps} value={Math.min(referenceTime, videoRef.current?.duration || 1)} onChange={(event) => handleReferenceScrub(event.target.value)}/><button onClick={() => handleReferenceScrub(Math.min(videoRef.current?.duration || 1, referenceTime + 1 / project.fps))}>+</button></div>}<input className="reference-opacity" aria-label="Opacidad de referencia" type="range" min="5" max="100" value={Math.round((project.reference.opacity ?? .32) * 100)} onChange={(event) => setProject((current) => ({ ...current, reference: { ...current.reference, opacity: Number(event.target.value) / 100 } }))}/><RoundButton icon={project.reference.visible === false ? 'eyeOff' : 'eye'} title="Mostrar/ocultar referencia" onClick={() => setProject((current) => ({ ...current, reference: { ...current.reference, visible: current.reference.visible === false } }))}/><RoundButton icon="close" title="Quitar referencia" onClick={deleteReference}/></>}<RoundButton icon="grid" title="Centrar lienzo" onClick={() => setZoom(.68)}/><input ref={referenceInputRef} type="file" accept="image/*,video/*" hidden onChange={importReference}/></div><video ref={videoRef} className="hidden-video" src={project.reference?.type === 'video' ? project.reference.src : undefined} preload="auto" muted onLoadedMetadata={() => setReferenceTime(0)} onTimeUpdate={(event) => { setReferenceTime(event.currentTarget.currentTime); renderComposition(); }}/></div>
        <div className={`stage-scroll ${tool === 'hand' ? 'panning' : ''}`} ref={stageScrollRef}><div className="stage-shell" style={{ width: `${WIDTH * zoom}px`, height: `${HEIGHT * zoom}px` }}><canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="drawing-canvas" style={{ width: WIDTH, height: HEIGHT, transform: `translate(${previewCamera.x * zoom}px, ${previewCamera.y * zoom}px) scale(${zoom * (previewCamera.zoom || 1)})`, transformOrigin: playing ? 'center' : 'top left', pointerEvents: playing ? 'none' : 'auto', cursor: tool === 'hand' ? 'grab' : tool === 'select' || tool === 'lasso' ? 'default' : 'crosshair' }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} /></div></div>
        <div className="canvas-status"><span><i className="status-cursor"/>X {Math.round(WIDTH / 2)} · Y {Math.round(HEIGHT / 2)}</span><span className="status-separator"/><span><span className="status-key">{tool === 'pen' ? 'B' : tool === 'eraser' ? 'E' : tool === 'lasso' ? 'L' : tool === 'hand' ? 'H' : tool === 'select' ? 'V' : ''}</span>{toolItems.find((item) => item[0] === tool)?.[1]}</span><span className="status-spacer"/><span>{frame.label} / {project.frames.length}</span></div>
      </section>
      <div className="inspector-resize" role="separator" aria-orientation="vertical" aria-label="Redimensionar panel lateral" onPointerDown={(event) => resizeDock(event, 'inspector')}/>
      <aside className="inspector" style={{ width: `${inspectorWidth}px`, flexBasis: `${inspectorWidth}px` }}>
        <div className="inspector-tabs"><button className={!guideEnabled ? 'active' : ''} onClick={() => setGuideEnabled(false)}><Icon name="layers" size={15}/>Capas <span>{frame.layers.length}</span></button><button className={guideEnabled ? 'active' : ''} onClick={() => setGuideEnabled(true)}><Icon name="rig" size={15}/>Guía pose</button></div>
        {!guideEnabled ? <>
          <div className="panel-heading"><div><b>Capas</b><small>Fotograma {String(frameIndex + 1).padStart(2, '0')}</small></div><div className="panel-heading-actions"><RoundButton icon="plus" title="Nueva capa" onClick={addLayer}/><RoundButton icon="more" title="Opciones de capa" onClick={() => setMenu(menu === 'layers' ? '' : 'layers')}/></div></div>
          {menu === 'layers' && <div className="layer-options"><button onClick={() => { setModal('tween'); setMenu(''); }}>Auto-tween…</button><button onClick={() => { if (activeLayer) updateCurrentLayer({ opacity: 1 }); setMenu(''); }}>Restablecer capa</button></div>}
          <div className="layer-list">{[...frame.layers].reverse().map((layer, reverseIndex) => {
            const index = frame.layers.length - reverseIndex - 1;
            return <div key={layer.id} className={`layer-row ${activeLayerId === layer.id ? 'active' : ''}`} onClick={() => setActiveLayerId(layer.id)}>
              <button className="layer-visibility" title={layer.visible ? 'Ocultar capa' : 'Mostrar capa'} onClick={(event) => { event.stopPropagation(); pushHistory(); setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i !== frameIndexRef.current ? f : { ...f, layers: f.layers.map((l) => l.id === layer.id ? { ...l, visible: !l.visible } : l) }) })); }}><Icon name={layer.visible ? 'eye' : 'eyeOff'} size={15}/></button>
              <div className="layer-thumb"><Icon name={layer.name.toLowerCase().includes('fondo') ? 'grid' : 'pencil'} size={16}/></div>
              <div className="layer-name"><span>{layer.name}</span><small>{layer.opacity < 1 ? `${Math.round(layer.opacity * 100)}% opacidad` : 'Capa raster'}</small></div>
              <button className={`layer-lock ${layer.locked ? 'locked' : ''}`} title={layer.locked ? 'Desbloquear' : 'Bloquear'} onClick={(event) => { event.stopPropagation(); pushHistory(); setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i !== frameIndexRef.current ? f : { ...f, layers: f.layers.map((l) => l.id === layer.id ? { ...l, locked: !l.locked } : l) }) })); }}><Icon name={layer.locked ? 'lock' : 'unlock'} size={14}/></button>
              {activeLayerId === layer.id && <div className="layer-reorder"><button title="Subir capa" onClick={(event) => { event.stopPropagation(); reorderLayer(index, 1); }}>↑</button><button title="Bajar capa" onClick={(event) => { event.stopPropagation(); reorderLayer(index, -1); }}>↓</button></div>}
            </div>;
          })}</div>
          <div className="layer-properties"><div className="properties-title">PROPIEDADES</div><div className="property-line"><span>Opacidad</span><b>{Math.round((activeLayer?.opacity ?? 1) * 100)}%</b></div><input aria-label="Opacidad de capa" type="range" min="0" max="100" value={Math.round((activeLayer?.opacity ?? 1) * 100)} onChange={(event) => updateCurrentLayer({ opacity: Number(event.target.value) / 100 })}/><div className="layer-transform"><button onClick={() => updateCurrentLayer({ x: 0, y: 0, rotation: 0 })}><Icon name="move" size={14}/>Restablecer posición</button><button className="delete-layer" onClick={deleteLayer}><Icon name="trash" size={14}/></button></div></div>
          <div className="dock-footer"><span><i/>IndexedDB activo</span><span>LOCAL</span></div>
        </> : <>
          <div className="panel-heading"><div><b>Papel cebolla automático</b><small>Guías de anime · todo offline</small></div><span className="offline-pill">SMART</span></div>
          <div className="guide-categories">{[['body', 'Acción'], ['head', 'Cabeza'], ['secondary', 'Cabello / ropa'], ['background', 'Fondos']].map(([key, label]) => <button key={key} className={guideCategory === key ? 'active' : ''} onClick={() => changeGuideCategory(key)}>{label}</button>)}</div>
          <div className="pose-preview"><div className="pose-avatar"><Icon name={guideCategory === 'background' ? 'image' : guideCategory === 'secondary' ? 'waveform' : 'rig'} size={30}/><span>{guideCategory.toUpperCase()}</span></div><div className="pose-summary"><b>{cycle}</b><span>Guía cuadro {String((frameIndex % 4) + 1).padStart(2, '0')} · progresión automática</span></div></div>
          <div className="pose-form"><label>{guideCategory === 'body' ? 'CUERPO COMPLETO · ACCIÓN' : guideCategory === 'head' ? 'VISTAS DE CABEZA Y ROSTRO' : guideCategory === 'secondary' ? 'FÍSICA SECUNDARIA' : 'FONDOS DINÁMICOS'}</label><select value={cycle} onChange={(event) => changeGuideCycle(event.target.value)}>{guideOptions[guideCategory].map((item) => <option key={item}>{item}</option>)}</select>
            <div className="pose-note"><Icon name="sparkle" size={15}/><span>{guideCategory === 'head' ? 'Las líneas de ojos, nariz y boca giran con la secuencia. Avanza los cuadros para seguir la rotación.' : guideCategory === 'secondary' ? 'La curva verde anticipa el movimiento de cabello y ropa en el siguiente cuadro.' : guideCategory === 'background' ? 'Guía de perspectiva y desplazamiento lateral para calcar escenas en movimiento.' : 'Avanza automáticamente al crear o cambiar de fotograma. Arrastra las articulaciones para ajustar la pose.'}</span></div>
            <div className="pose-steps"><button onClick={() => setFrameIndex((index) => Math.max(0, index - 1))}>← Pose anterior</button><button onClick={() => setFrameIndex((index) => Math.min(project.frames.length - 1, index + 1))}>Siguiente pose →</button></div>
            {guideCategory === 'body' && <><button className={`rig-move-toggle ${rigTransformMode ? 'active' : ''}`} onClick={() => { setGuideEnabled(true); setRigTransformMode(!rigTransformMode); setTool('select'); }}><Icon name="move" size={13}/>{rigTransformMode ? 'Mover maniquí: activo' : 'Mover / escalar / rotar todo'}</button><div className="rig-transform-buttons"><button title="Reducir maniquí" onClick={() => transformPose('smaller')}>− Escala</button><button title="Aumentar maniquí" onClick={() => transformPose('larger')}>＋ Escala</button><button title="Rotar maniquí a la izquierda" onClick={() => transformPose('left')}><Icon name="rotate" size={13}/>−6°</button><button title="Rotar maniquí a la derecha" onClick={() => transformPose('right')}><Icon name="rotate" size={13}/>+6°</button></div></>}
          </div>
          <div className="rig-instructions"><div><span className="joint-dot"/>Articulación activa</div><p>Usa la herramienta <b>Mover / seleccionar</b> para ajustar cabeza, codos, manos, rodillas y pies sobre el lienzo. La guía se guarda con cada fotograma.</p></div>
          <div className="dock-footer"><span><i/>Cinemática local</span><span>{frame.label.toUpperCase()}</span></div>
        </>}
      </aside>
    </main>

    <section className="timeline">
      <div className="timeline-resize" role="separator" aria-orientation="horizontal" aria-label="Redimensionar línea de tiempo" onPointerDown={(event) => resizeDock(event, 'timeline')}/>
      <div className="timeline-top"><div className="timeline-title"><Icon name="layers" size={16}/><b>LÍNEA DE TIEMPO</b><span>{project.frames.length} fotogramas</span></div><div className="timeline-controls"><div className="transport"><RoundButton icon="stop" title="Detener" onClick={() => { setPlaying(false); setFrameIndex(0); }}/><RoundButton icon={playing ? 'pause' : 'play'} title={playing ? 'Pausar (Espacio)' : 'Reproducir (Espacio)'} onClick={() => setPlaying(!playing)} active={playing} className="play-control"/></div><div className="fps-picker"><span>FPS</span><select aria-label="Fotogramas por segundo" value={project.fps} onChange={(event) => setProject({ ...project, fps: Number(event.target.value) })}><option>8</option><option>12</option><option>24</option><option>30</option></select></div><div className="timeline-actions"><RoundButton icon="plus" title="Añadir fotograma" onClick={() => addFrame(false)}/><RoundButton icon="layers" title="Duplicar fotograma" onClick={() => addFrame(true)}/><RoundButton icon="trash" title="Eliminar fotograma" onClick={deleteFrame}/><div className="timeline-divider"/><div className="duration-picker"><span>EXPOSICIÓN</span><select aria-label="Duración de exposición" value={frame.duration} onChange={(event) => { pushHistory(); setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i !== frameIndexRef.current ? f : { ...f, duration: Number(event.target.value) }) })); }}><option value="1">1s</option><option value="2">2s</option><option value="3">3s</option></select></div><RoundButton icon="camera" title="Mostrar pista de cámara" active={cameraOpen} onClick={() => { setCameraOpen(!cameraOpen); if (!cameraOpen) setTimelineHeight((height) => Math.max(height, audioLaneOpen ? 370 : 315)); }}/><button className={`timeline-small-btn ${audioLaneOpen ? 'active' : ''}`} onClick={() => { setAudioLaneOpen(!audioLaneOpen); if (!audioLaneOpen) setTimelineHeight((height) => Math.max(height, cameraOpen ? 370 : 300)); }}><Icon name="audio" size={14}/>Audio</button><button className="timeline-small-btn" onClick={() => audioInputRef.current?.click()}><Icon name="plus" size={14}/>Importar pista</button><RoundButton icon="record" title={recording ? 'Detener grabación' : 'Grabar voz'} active={recording} onClick={toggleVoiceRecording}/><input ref={audioInputRef} className="hidden-media" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg" onChange={importAudio}/></div></div></div>
      <div className="timeline-scroll"><div className="frame-strip">{project.frames.map((item, index) => <Thumb key={item.id} frame={item} index={index} selected={index === frameIndex} onClick={() => { setPlaying(false); setFrameIndex(index); setActiveLayerId(item.layers[0]?.id || ''); }}/>)}</div><button className="add-frame-card" onClick={() => addFrame(false)}><Icon name="plus" size={20}/><span>Añadir cuadro</span><kbd>F6</kbd></button></div>
      {cameraOpen && <div className="camera-lane"><div className="camera-lane-controls"><span><Icon name="camera" size={14}/>CÁMARA</span><button onClick={() => applyCameraEffect('boom')}><Icon name="boom" size={13}/>Zoom Boom</button><button onClick={() => applyCameraEffect('shake')}><Icon name="move" size={13}/>Shake</button><button onClick={() => applyCameraEffect('pan')}><Icon name="move" size={13}/>Paneo</button><label>Zoom <input aria-label="Zoom de cámara" type="range" min="70" max="200" value={Math.round((frame.camera?.zoom || 1) * 100)} onChange={(event) => updateCamera({ zoom: Number(event.target.value) / 100, effect: 'manual' })}/></label><label>Paneo <input aria-label="Paneo de cámara" type="range" min="-180" max="180" value={frame.camera?.x || 0} onChange={(event) => updateCamera({ x: Number(event.target.value), effect: 'manual' })}/></label></div><div className="camera-key-strip">{project.frames.map((item, index) => <button key={item.id} className={index === frameIndex ? 'selected' : ''} onClick={() => { setPlaying(false); setFrameIndex(index); setActiveLayerId(item.layers[0]?.id || ''); }}><b>{item.label}</b><small>{item.camera?.effect && item.camera.effect !== 'none' ? item.camera.effect : `${Math.round((item.camera?.zoom || 1) * 100)}%`}</small></button>)}</div></div>}
      {audioLaneOpen && (project.audioTracks || []).length > 0 && <div className="audio-lanes">{project.audioTracks.map((track) => <div className="audio-track" key={track.id}><div className="audio-track-name"><Icon name="waveform" size={14}/><span title={track.name}>{track.name}</span><button title="Eliminar pista" onClick={() => removeAudioTrack(track.id)}><Icon name="trash" size={13}/></button></div><audio controls src={track.src} ref={(element) => { if (element) element.volume = track.volume ?? 1; }} onLoadedMetadata={(event) => { const duration = event.currentTarget.duration; if (duration && !track.duration) updateAudioTrack(track.id, { duration, trimEnd: duration }, false); }} onPlay={(event) => { const end = track.trimEnd || track.duration; if (event.currentTarget.currentTime < track.trimStart || (end && event.currentTarget.currentTime >= end)) event.currentTarget.currentTime = track.trimStart || 0; }} onTimeUpdate={(event) => { const end = track.trimEnd || track.duration; if (end && event.currentTarget.currentTime >= end) event.currentTarget.currentTime = track.trimStart || 0; }}/><label className="audio-volume">VOL<input aria-label={`Volumen ${track.name}`} type="range" min="0" max="100" value={Math.round((track.volume ?? 1) * 100)} onChange={(event) => updateAudioTrack(track.id, { volume: Number(event.target.value) / 100 }, false)}/></label><div className="audio-trim"><span>IN</span><input aria-label={`Recorte inicial ${track.name}`} type="range" min="0" max={Math.max(1, track.duration || 1)} step="0.05" value={Math.min(track.trimStart || 0, Math.max(0, (track.trimEnd || track.duration || 1) - .05))} onChange={(event) => updateAudioTrack(track.id, { trimStart: Number(event.target.value) })}/><span>OUT</span><input aria-label={`Recorte final ${track.name}`} type="range" min="0.1" max={Math.max(1, track.duration || 1)} step="0.05" value={track.trimEnd || track.duration || 1} onChange={(event) => updateAudioTrack(track.id, { trimEnd: Math.max(Number(event.target.value), (track.trimStart || 0) + .05) })}/><small>{track.duration ? `${track.duration.toFixed(1)}s` : '…'}</small></div></div>)}</div>}
      {audioLaneOpen && !(project.audioTracks || []).length && <div className="audio-empty-lane"><Icon name="audio" size={15}/>Importa una pista local o graba voz para crear la primera capa de audio.</div>}
      <div className="timeline-bottom"><div className="timeline-hint"><span className="hint-dot red"/>Anterior <span className="hint-dot green"/>Siguiente <span className="timeline-hint-divider"/>Doble clic en miniatura para seleccionar</div><div className="timeline-bottom-right"><span>Duración total</span><b>{project.frames.reduce((sum, item) => sum + item.duration, 0)}s</b><span className="timeline-bottom-divider"/><span className="storage-label"><Icon name="save" size={13}/>Guardado en este dispositivo</span></div></div>
    </section>

    {menu && <button className="dismiss-layer" aria-label="Cerrar menú" onClick={() => setMenu('')}/>}
    {modal === 'load' && <div className="modal-backdrop" onClick={() => setModal('')}><div className="modal-card load-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-kicker">BIBLIOTECA LOCAL</span><h2>Abrir proyecto</h2></div><RoundButton icon="close" title="Cerrar" onClick={() => setModal('')}/></div><p className="modal-description">Tus proyectos están guardados de forma privada en este dispositivo.</p>{localProjects.length ? <div className="saved-project-list">{localProjects.map((item) => <button key={item.id} onClick={() => loadProject(item)}><span className="saved-project-icon"><Icon name="monitor" size={18}/></span><span><b>{item.name}</b><small>{item.frames.length} fotogramas · {new Date(item.updatedAt).toLocaleDateString()}</small></span><Icon name="chevron" size={16}/></button>)}</div> : <div className="empty-projects"><Icon name="folder" size={28}/><b>Aún no hay proyectos guardados</b><span>Guarda un proyecto para encontrarlo aquí.</span></div>}<label className="modal-import">Importar archivo .alc<input type="file" accept=".alc,.json,application/json" onChange={importProjectFile}/></label></div></div>}
    {modal === 'tween' && <div className="modal-backdrop" onClick={() => setModal('')}><div className="modal-card tween-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-kicker">ANIMACIÓN INTERPOLADA</span><h2>Auto-tween de posición</h2></div><RoundButton icon="close" title="Cerrar" onClick={() => setModal('')}/></div><p className="modal-description">Interpola posición y rotación de «{activeLayer?.name}» entre dos claves.</p><div className="tween-fields"><label>Desde el cuadro<input id="tween-start" type="number" min="1" max={project.frames.length} defaultValue="1"/></label><Icon name="chevron" size={18}/><label>Hasta el cuadro<input id="tween-end" type="number" min="1" max={project.frames.length} defaultValue={project.frames.length}/></label></div><div className="tween-callout"><Icon name="sparkle" size={16}/>Las imágenes de la capa se conservan; se interpolan sus transformaciones.</div><button className="modal-primary" onClick={applyTween}>Calcular fotogramas intermedios</button></div></div>}
    {modal === 'effects' && <div className="modal-backdrop" onClick={() => setModal('')}><div className="modal-card effects-modal" onClick={(event) => event.stopPropagation()}><div className="modal-header"><div><span className="modal-kicker">RECURSOS DE ANIMACIÓN</span><h2>Efectos anime</h2></div><RoundButton icon="close" title="Cerrar" onClick={() => setModal('')}/></div><p className="modal-description">Añade un recurso editable en una capa nueva del fotograma actual.</p><div className="effect-grid">{[['Líneas de velocidad', 'speed'], ['Destello de impacto', 'impact'], ['Rayo de energía', 'energy'], ['Partículas', 'particles']].map(([label, type]) => <button key={type} onClick={() => {
      const effectLayer = freshLayer(label); const canvas = document.createElement('canvas'); canvas.width = WIDTH; canvas.height = HEIGHT; const ctx = canvas.getContext('2d'); ctx.strokeStyle = type === 'energy' ? '#84e1ff' : '#322845'; ctx.fillStyle = type === 'energy' ? '#84e1ff' : '#322845'; ctx.lineWidth = type === 'impact' ? 9 : 5; ctx.lineCap = 'round';
      if (type === 'speed') { for (let i = 0; i < 25; i++) { const y = 90 + i * 23; ctx.globalAlpha = .25 + Math.random() * .55; ctx.beginPath(); ctx.moveTo(Math.random() * 420, y); ctx.lineTo(480 + Math.random() * 800, y - (Math.random() - .5) * 80); ctx.stroke(); } }
      if (type === 'impact') { for (let i = 0; i < 18; i++) { const a = i * Math.PI * 2 / 18; ctx.beginPath(); ctx.moveTo(640 + Math.cos(a) * 35, 360 + Math.sin(a) * 35); ctx.lineTo(640 + Math.cos(a) * (140 + Math.random() * 100), 360 + Math.sin(a) * (140 + Math.random() * 100)); ctx.stroke(); } }
      if (type === 'energy') { ctx.lineWidth = 28; ctx.shadowColor = '#8adfff'; ctx.shadowBlur = 28; ctx.beginPath(); ctx.moveTo(640, 620); ctx.bezierCurveTo(460, 450, 840, 250, 660, 80); ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke(); }
      if (type === 'particles') { for (let i = 0; i < 80; i++) { const x = 280 + Math.random() * 720; const y = 100 + Math.random() * 520; const r = 2 + Math.random() * 8; ctx.globalAlpha = .3 + Math.random() * .7; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); } }
      effectLayer.image = canvas.toDataURL('image/png'); pushHistory(); setProject((current) => ({ ...current, frames: current.frames.map((f, i) => i !== frameIndexRef.current ? f : { ...f, layers: [...f.layers, effectLayer] }) })); setActiveLayerId(effectLayer.id); setModal(''); showToast(`${label} añadido a una nueva capa.`);
    }}><span className={`effect-preview ${type}`}><Icon name="sparkle" size={25}/></span><b>{label}</b><small>Crear efecto →</small></button>)}</div></div></div>}
    {toast && <div className="toast"><span className="toast-check">✓</span>{toast}</div>}
    <canvas ref={bitmapRef} width={WIDTH} height={HEIGHT} className="offscreen-canvas" aria-hidden="true" />
  </div>;
}
