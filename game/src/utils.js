// 霓虹河谷小镇 · 数学、几何与画布工具
(function (NRT) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a), 0, 1));
  const smooth = (t) => t * t * (3 - 2 * t);
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
  const mod = (v, m) => ((v % m) + m) % m;

  function normAngle(a) {
    a = (a + Math.PI) % TAU;
    if (a < 0) a += TAU;
    return a - Math.PI;
  }
  function angleDiff(a, b) { return normAngle(b - a); }
  function angleLerp(a, b, t) { return a + normAngle(b - a) * t; }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, y, seed) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function hash1(n) { return hash2(n, n * 0.618 + 3.7, 91); }

  const pick = (arr, r) => arr[Math.floor(clamp(r, 0, 0.999999) * arr.length)];
  const pickInt = (arr, r) => arr[Math.floor(clamp(r, 0, 0.999999) * arr.length)];

  // ---- 颜色 ----
  function hexToRgb(hex) {
    if (hex[0] !== '#') return [255, 255, 255];
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    const c = hexToRgb(hex);
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  }
  function mix(c1, c2, t) {
    const a = typeof c1 === 'string' ? hexToRgb(c1) : c1;
    const b = typeof c2 === 'string' ? hexToRgb(c2) : c2;
    return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
  }
  function shade(hex, amt) {
    const c = hexToRgb(hex);
    const target = amt >= 0 ? [255, 241, 213] : [22, 18, 48];
    const t = Math.abs(amt);
    return `rgb(${Math.round(lerp(c[0], target[0], t))},${Math.round(lerp(c[1], target[1], t))},${Math.round(lerp(c[2], target[2], t))})`;
  }
  function mixHex(c1, c2, t) {
    const a = hexToRgb(c1), b = hexToRgb(c2);
    const to = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
    return '#' + to(lerp(a[0], b[0], t)) + to(lerp(a[1], b[1], t)) + to(lerp(a[2], b[2], t));
  }

  // ---- 路径与样条 ----
  function catmullRom(points, step, closed) {
    step = step || 12;
    const n = points.length;
    if (n < 3) return points.map((p) => [p[0], p[1]]);
    const get = (i) => (closed ? points[mod(i, n)] : points[clamp(i, 0, n - 1)]);
    const out = [];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const approx = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const steps = Math.max(2, Math.ceil(approx / step));
      for (let j = 0; j < steps; j++) {
        const t = j / steps, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        out.push([x, y]);
      }
    }
    if (closed) out.push([out[0][0], out[0][1]]);
    else out.push([points[n - 1][0], points[n - 1][1]]);
    return out;
  }

  function polylineLength(pts, closed) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    if (closed && pts.length > 1) total += dist(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1]);
    return total;
  }

  function resample(pts, spacing, closed) {
    if (pts.length < 2) return pts.slice();
    const src = pts.slice();
    if (closed) src.push([pts[0][0], pts[0][1]]);
    const total = polylineLength(src, false);
    if (total <= 0) return [src[0]];
    const count = Math.max(1, Math.round(total / spacing));
    const step = total / count;
    const out = [];
    let seg = 0;
    let segStart = 0;
    let segLen = dist(src[0][0], src[0][1], src[1][0], src[1][1]);
    for (let i = 0; i < count; i++) {
      const d = i * step;
      while (seg < src.length - 2 && d > segStart + segLen) {
        segStart += segLen; seg++;
        segLen = dist(src[seg][0], src[seg][1], src[seg + 1][0], src[seg + 1][1]);
      }
      const t = segLen > 0 ? clamp((d - segStart) / segLen, 0, 1) : 0;
      out.push([lerp(src[seg][0], src[seg + 1][0], t), lerp(src[seg][1], src[seg + 1][1], t)]);
    }
    if (!closed) out.push([src[src.length - 1][0], src[src.length - 1][1]]);
    return out;
  }

  function pointAtDistance(pts, d, closed) {
    const n = pts.length;
    if (n === 0) return { x: 0, y: 0, angle: 0, index: 0 };
    if (n === 1) return { x: pts[0][0], y: pts[0][1], angle: 0, index: 0 };
    const segCount = closed ? n : n - 1;
    let total = 0;
    for (let i = 0; i < segCount; i++) {
      total += dist(pts[i][0], pts[i][1], pts[(i + 1) % n][0], pts[(i + 1) % n][1]);
    }
    let dd = closed ? mod(d, total) : clamp(d, 0, total);
    for (let i = 0; i < segCount; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const len = dist(a[0], a[1], b[0], b[1]);
      if (dd <= len || i === segCount - 1) {
        const t = len > 0 ? clamp(dd / len, 0, 1) : 0;
        return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), angle: Math.atan2(b[1] - a[1], b[0] - a[0]), index: i, total };
      }
      dd -= len;
    }
    return { x: pts[0][0], y: pts[0][1], angle: 0, index: 0, total };
  }

  function nearestOnPolyline(px, py, pts) {
    let best = { dist: Infinity, x: 0, y: 0, t: 0, index: 0, segLen: 0, angle: 0, s: 0 };
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      const len = Math.sqrt(len2);
      let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
      t = clamp(t, 0, 1);
      const qx = ax + dx * t, qy = ay + dy * t;
      const dd = Math.hypot(px - qx, py - qy);
      if (dd < best.dist) {
        best = { dist: dd, x: qx, y: qy, t, index: i, segLen: len, angle: Math.atan2(dy, dx), s: acc + len * t };
      }
      acc += len;
    }
    best.total = acc;
    return best;
  }

  function pointInRect(x, y, cx, cy, w, d) {
    return x >= cx - w / 2 && x <= cx + w / 2 && y >= cy - d / 2 && y <= cy + d / 2;
  }
  function rectsOverlap(a, b, gap) {
    gap = gap || 0;
    return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.d + b.d) / 2 + gap;
  }
  function distToRect(px, py, cx, cy, w, d) {
    const dx = Math.max(Math.abs(px - cx) - w / 2, 0);
    const dy = Math.max(Math.abs(py - cy) - d / 2, 0);
    return Math.hypot(dx, dy);
  }

  // ---- 画布辅助 ----
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(typeof r === 'number' ? r : 8, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }
  function ellipse(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  }
  function polyPath(ctx, pts, close) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
  }
  function starPath(ctx, x, y, outer, inner, points, rot) {
    points = points || 5; rot = rot == null ? -Math.PI / 2 : rot;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rot + (i * Math.PI) / points;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function diamond(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.moveTo(x, y - ry); ctx.lineTo(x + rx, y); ctx.lineTo(x, y + ry); ctx.lineTo(x - rx, y); ctx.closePath();
  }
  function glowCircle(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, alpha == null ? 0.55 : alpha));
    g.addColorStop(0.45, rgba(color, (alpha == null ? 0.55 : alpha) * 0.36));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function glowEllipse(ctx, x, y, rx, ry, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.5, rgba(color, alpha * 0.35));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function formatTime(hour) {
    const h = Math.floor(hour) % 24;
    const m = Math.floor((hour - Math.floor(hour)) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  function formatDistance(worldUnits) {
    return `${Math.max(1, Math.round(worldUnits / 8))}m`;
  }

  // ---- 二叉堆优先队列，供 A* 寻路使用 ----
  class MinHeap {
    constructor() { this.a = []; }
    get size() { return this.a.length; }
    push(node, pri) {
      const a = this.a; a.push({ node, pri });
      let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[p].pri <= a[i].pri) break;
        const t = a[p]; a[p] = a[i]; a[i] = t; i = p;
      }
    }
    pop() {
      const a = this.a;
      if (!a.length) return null;
      const top = a[0], last = a.pop();
      if (a.length) {
        a[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < a.length && a[l].pri < a[m].pri) m = l;
          if (r < a.length && a[r].pri < a[m].pri) m = r;
          if (m === i) break;
          const t = a[m]; a[m] = a[i]; a[i] = t; i = m;
        }
      }
      return top;
    }
  }

  NRT.Utils = {
    TAU, clamp, lerp, invLerp, smooth, dist, dist2, mod,
    normAngle, angleDiff, angleLerp, mulberry32, hash1, hash2, pick, pickInt,
    hexToRgb, rgba, mix, mixHex, shade,
    catmullRom, polylineLength, resample, pointAtDistance, nearestOnPolyline,
    pointInRect, rectsOverlap, distToRect,
    roundRect, ellipse, polyPath, starPath, diamond, glowCircle, glowEllipse,
    formatTime, formatDistance, MinHeap
  };
})(window.NRT = window.NRT || {});