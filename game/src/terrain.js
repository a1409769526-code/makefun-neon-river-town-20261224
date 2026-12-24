// 霓虹河谷小镇 · 地形、河流、桥梁与光影底图
// 静态底图（草地、广场、农田、山丘、公路、静态投影）与辉光层只绘制一次并缓存；
// 河水波光、桥面、灯串、灯塔光柱等每帧动态叠加。
(function (NRT) {
  'use strict';
  const U = NRT.Utils;
  const W = NRT.WORLD;
  const layerCache = new WeakMap();
  const HALF = W.riverHalf;
  const HILL = { x: 2095, y: 662, rx: 150, ry: 124 };
  const CAPE = { x: 2500, y: 1358, rx: 156, ry: 142 };

  function getLayers(D) {
    let layers = layerCache.get(D);
    if (layers) return layers;
    const base = document.createElement('canvas');
    base.width = W.width; base.height = W.height;
    paintBaseLayer(base.getContext('2d'), D);
    const glow = document.createElement('canvas');
    glow.width = W.width; glow.height = W.height;
    paintGlowLayer(glow.getContext('2d'), D);
    layers = { base: base, glow: glow };
    layerCache.set(D, layers);
    return layers;
  }

  function strokePoly(ctx, pts, width, color, close) {
    U.polyPath(ctx, pts, !!close);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // =====================================================================
  // 底图
  // =====================================================================
  function paintBaseLayer(ctx, D) {
    const rand = U.mulberry32((NRT.META.seed ^ 0x17a4c9d1) >>> 0);
    paintGrass(ctx, rand);
    paintField(ctx, D, rand);
    paintMarketPlaza(ctx, rand);
    paintClockPlaza(ctx, rand);
    paintStationForecourt(ctx, rand);
    paintOverlookHill(ctx, D, rand);
    paintLighthouseCape(ctx, D, rand);
    paintTownSignMound(ctx, rand);
    paintRailsAndPlatform(ctx, D, rand);
    paintRiverBank(ctx, D, rand);
    paintRoads(ctx, D, rand);
    paintStaticShadows(ctx, D);
  }

  function paintGrass(ctx, rand) {
    ctx.fillStyle = '#78845e';
    ctx.fillRect(0, 0, W.width, W.height);
    let g = ctx.createLinearGradient(0, 0, W.width, W.height);
    g.addColorStop(0, '#8a8b5f'); g.addColorStop(0.35, '#77855f'); g.addColorStop(0.72, '#68795f'); g.addColorStop(1, '#5e6f5f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W.width, W.height);

    // 大块暖色/冷色草地色斑，避免空旷平涂
    const tints = ['#b3a165', '#5e8370', '#c58d65', '#7b7091', '#95a064', '#d0a66a'];
    for (let i = 0; i < 46; i++) {
      const x = rand() * W.width, y = rand() * W.height;
      const rx = 130 + rand() * 330, ry = 70 + rand() * 190;
      ctx.save();
      ctx.globalAlpha = 0.06 + rand() * 0.10;
      ctx.fillStyle = tints[Math.floor(rand() * tints.length)];
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rand() * 3.1, 0, U.TAU); ctx.fill();
      ctx.restore();
    }
    // 草地细纹与草簇
    const tuftCols = ['#9eab70', '#516c58', '#c2b979', '#668267', '#d1b277'];
    for (let i = 0; i < 3600; i++) {
      const x = rand() * W.width, y = rand() * W.height;
      ctx.strokeStyle = tuftCols[Math.floor(rand() * tuftCols.length)];
      ctx.globalAlpha = 0.16 + rand() * 0.22;
      ctx.lineWidth = 1 + rand() * 0.8;
      const len = 2.5 + rand() * 4.5;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 3, y - len);
      ctx.moveTo(x + 2, y + 1); ctx.lineTo(x + 2 + (rand() - 0.5) * 4, y - len * 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // 野花簇
    const flowerCols = ['#ffe3a4', '#ffb3c7', '#f7f2df', '#d8b4f0', '#ffd071', '#a9e6f0'];
    for (let c = 0; c < 230; c++) {
      const cx = rand() * W.width, cy = rand() * W.height;
      const col = flowerCols[Math.floor(rand() * flowerCols.length)];
      const n = 3 + Math.floor(rand() * 6);
      for (let i = 0; i < n; i++) {
        const fx = cx + (rand() - 0.5) * 24, fy = cy + (rand() - 0.5) * 16;
        ctx.fillStyle = col; ctx.globalAlpha = 0.55 + rand() * 0.3;
        ctx.beginPath(); ctx.arc(fx, fy, 1.3 + rand() * 1.3, 0, U.TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function paintField(ctx, D, rand) {
    const f = NRT.WorldData && NRT.WorldData.buildWorld ? { x: 760, y: 1650, w: 350, d: 170 } : { x: 760, y: 1650, w: 350, d: 170 };
    // 农场地坪
    ctx.save();
    ctx.fillStyle = 'rgba(156,118,86,0.55)';
    ctx.beginPath(); ctx.ellipse(610, 1748, 255, 120, -0.1, 0, U.TAU); ctx.fill();
    ctx.fillStyle = 'rgba(212,170,118,0.20)';
    ctx.beginPath(); ctx.ellipse(560, 1730, 150, 70, 0.2, 0, U.TAU); ctx.fill();
    ctx.restore();

    // 大田
    ctx.save();
    U.roundRect(ctx, f.x, f.y, f.w, f.d, 10);
    ctx.fillStyle = '#74533f'; ctx.fill();
    ctx.strokeStyle = '#4f3b3e'; ctx.lineWidth = 4; ctx.stroke();
    ctx.save();
    U.roundRect(ctx, f.x + 4, f.y + 4, f.w - 8, f.d - 8, 7); ctx.clip();
    const cols = 1;
    const rows = 14, rowH = (f.d - 14) / rows;
    for (let r = 0; r < rows; r++) {
      const ry = f.y + 9 + r * rowH;
      if (r < 5) {
        // 麦浪：金黄垄沟
        ctx.fillStyle = 'rgba(205,156,74,0.34)'; ctx.fillRect(f.x + 4, ry, f.w - 8, rowH - 3);
        for (let x = f.x + 9; x < f.x + f.w - 6; x += 5) {
          const sway = Math.sin(x * 0.08 + r) * 1.6;
          ctx.strokeStyle = ['#e3b357', '#f2cb6e', '#c89140', '#ffe08e'][Math.floor(rand() * 4)];
          ctx.globalAlpha = 0.86; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x, ry + rowH - 4); ctx.lineTo(x + sway, ry - 3); ctx.stroke();
          if (rand() > 0.55) {
            ctx.fillStyle = '#ffe08e'; ctx.beginPath(); ctx.ellipse(x + sway, ry - 3.5, 2.2, 3.6, sway * 0.1, 0, U.TAU); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      } else if (r < 9) {
        // 薰衣草带
        ctx.fillStyle = 'rgba(86,72,128,0.46)'; ctx.fillRect(f.x + 4, ry, f.w - 8, rowH - 3);
        for (let x = f.x + 10; x < f.x + f.w - 8; x += 7) {
          ctx.fillStyle = ['#b18cdb', '#8f73c4', '#d2b2ef', '#7766b0'][Math.floor(rand() * 4)];
          ctx.beginPath(); ctx.arc(x, ry + 3 + rand() * 4, 1.8 + rand() * 1.3, 0, U.TAU); ctx.fill();
          ctx.strokeStyle = '#4f6a58'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(x, ry + 9); ctx.lineTo(x, ry + 2); ctx.stroke();
        }
      } else {
        // 南瓜垄
        ctx.fillStyle = 'rgba(121,85,62,0.5)'; ctx.fillRect(f.x + 4, ry, f.w - 8, rowH - 3);
        for (let x = f.x + 16; x < f.x + f.w - 12; x += 27) {
          const px = x + (rand() - 0.5) * 7, py = ry + 4 + rand() * 4;
          ctx.fillStyle = '#4f7a58';
          ctx.beginPath(); ctx.ellipse(px - 7, py + 1, 4.8, 2.6, 0.4, 0, U.TAU); ctx.fill();
          ctx.beginPath(); ctx.ellipse(px + 7, py + 1, 4.4, 2.4, -0.4, 0, U.TAU); ctx.fill();
          ctx.fillStyle = ['#f28b4b', '#ffa24f', '#e8763e', '#ffb35b'][Math.floor(rand() * 4)];
          ctx.beginPath(); ctx.ellipse(px, py, 6.2, 5.1, 0, 0, U.TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(132,70,40,0.55)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(px, py, 3.4, -1.2, 1.2); ctx.stroke();
          ctx.fillStyle = '#5e7d4d'; ctx.fillRect(px - 1, py - 7, 2, 3.5);
        }
      }
    }
    ctx.restore();
    ctx.restore();

    // 木栅栏
    const fence = function (x1, y1, x2, y2) {
      const len = Math.hypot(x2 - x1, y2 - y1), n = Math.floor(len / 24);
      ctx.strokeStyle = '#d2aa7d'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x1, y1 - 12); ctx.lineTo(x2, y2 - 12); ctx.stroke();
      ctx.strokeStyle = 'rgba(68,44,50,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x1, y1 + 1); ctx.lineTo(x2, y2 + 1); ctx.stroke();
      for (let i = 0; i <= n; i++) {
        const t = n === 0 ? 0 : i / n;
        const px = U.lerp(x1, x2, t), py = U.lerp(y1, y2, t);
        ctx.fillStyle = '#6d4c45'; ctx.fillRect(px - 2, py - 16, 4, 18);
        ctx.fillStyle = '#e2bd8d'; ctx.fillRect(px - 2, py - 16, 2, 18);
      }
    };
    fence(f.x - 12, f.y - 5, f.x + f.w + 12, f.y - 5);
    fence(f.x - 12, f.y + f.d + 5, f.x + f.w + 12, f.y + f.d + 5);
    fence(f.x - 12, f.y - 5, f.x - 12, f.y + f.d + 5);
    fence(f.x + f.w + 12, f.y - 5, f.x + f.w + 12, f.y + f.d + 5);
  }

  function paintMarketPlaza(ctx, rand) {
    const cx = 1370, cy = 1596, rx = 250, ry = 134;
    ctx.save();
    // 外沿石台
    ctx.fillStyle = '#8c5b63';
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, rx + 10, ry + 9, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#d9a27e';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx + 6, ry + 6, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#b97c6f';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, U.TAU); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, U.TAU); ctx.clip();
    // 暖色石板棋盘
    for (let gy = cy - ry; gy < cy + ry; gy += 26) {
      for (let gx = cx - rx; gx < cx + rx; gx += 30) {
        const ox = (Math.round((gy - cy) / 26) % 2) * 15;
        if (rand() > 0.45) {
          ctx.fillStyle = rand() > 0.5 ? 'rgba(255,218,176,0.16)' : 'rgba(102,60,88,0.13)';
          U.roundRect(ctx, gx + ox + 1, gy + 1, 28, 24, 4); ctx.fill();
        }
      }
    }
    // 中心灯徽：同心圆与八角星
    const mx = 1370, my = 1594;
    ctx.strokeStyle = 'rgba(255,220,168,0.34)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx, my, 52, 0, U.TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,168,0.24)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, 34, 0, U.TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,146,0.16)';
    U.starPath(ctx, mx, my, 30, 12, 8, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,170,0.36)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a) * 56, my + Math.sin(a) * 56);
      ctx.lineTo(mx + Math.cos(a) * 72, my + Math.sin(a) * 72);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,222,172,0.42)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, U.TAU); ctx.stroke();
    ctx.restore();
  }

  function paintClockPlaza(ctx, rand) {
    const cx = 1435, cy = 880, rx = 220, ry = 86;
    ctx.save();
    ctx.fillStyle = '#88616a';
    ctx.beginPath(); ctx.ellipse(cx, cy + 3, rx + 8, ry + 7, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#c59c84';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, U.TAU); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, U.TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(86,54,72,0.24)'; ctx.lineWidth = 2;
    for (let r = 28; r < 230; r += 34) {
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * (ry / rx), 0, 0, U.TAU); ctx.stroke();
    }
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * U.TAU;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34 * (ry / rx));
      ctx.lineTo(cx + Math.cos(a) * (rx + 20), cy + Math.sin(a) * (ry + 10));
      ctx.stroke();
    }
    // 钟盘纹样
    const dx = 1372, dy = 900;
    ctx.fillStyle = 'rgba(255,226,176,0.22)';
    ctx.beginPath(); ctx.ellipse(dx, dy, 60, 24, 0, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,176,0.42)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(dx, dy, 48, 19, 0, 0, U.TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,228,180,0.28)';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * U.TAU;
      ctx.beginPath(); ctx.arc(dx + Math.cos(a) * 38, dy + Math.sin(a) * 15, 2.6, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,228,184,0.4)'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, U.TAU); ctx.stroke();
    ctx.restore();
  }

  function paintStationForecourt(ctx, rand) {
    const x = 642, y = 790, w = 436, h = 150;
    ctx.save();
    U.roundRect(ctx, x - 5, y - 3, w + 10, h + 10, 22);
    ctx.fillStyle = '#866774'; ctx.fill();
    U.roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = '#b8998e'; ctx.fill();
    ctx.save();
    U.roundRect(ctx, x, y, w, h, 18); ctx.clip();
    ctx.strokeStyle = 'rgba(255,228,200,0.12)'; ctx.lineWidth = 1.2;
    for (let xx = x; xx < x + w; xx += 24) { ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx, y + h); ctx.stroke(); }
    for (let yy = y; yy < y + h; yy += 24) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
    // 地面站名镶嵌
    ctx.save();
    ctx.translate(1082, 812);
    ctx.strokeStyle = 'rgba(255,218,170,0.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, U.TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, U.TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -11); ctx.moveTo(0, 0); ctx.lineTo(-9, 4); ctx.stroke();
    ctx.restore();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,222,180,0.35)'; ctx.lineWidth = 4;
    U.roundRect(ctx, x, y, w, h, 18); ctx.stroke();
    ctx.restore();
  }

  function paintOverlookHill(ctx, D, rand) {
    const cx = HILL.x, cy = HILL.y;
    ctx.save();
    // 多层阶梯草坡
    const tiers = [
      { rx: 160, ry: 134, col: '#566a58' }, { rx: 148, ry: 124, col: '#6e805b' },
      { rx: 133, ry: 110, col: '#84925f' }, { rx: 117, ry: 96, col: '#99a369' }, { rx: 101, ry: 82, col: '#a9ae70' }
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.col;
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, t.rx, t.ry, 0, 0, U.TAU); ctx.fill();
    }
    // 夕照受光面
    const g = ctx.createRadialGradient(cx - 48, cy - 45, 8, cx, cy, 136);
    g.addColorStop(0, 'rgba(255,221,150,0.36)'); g.addColorStop(0.55, 'rgba(255,204,132,0.08)'); g.addColorStop(1, 'rgba(30,24,62,0.24)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, 148, 124, 0, 0, U.TAU); ctx.fill();
    // 挡土石弧
    ctx.strokeStyle = 'rgba(230,205,176,0.68)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(cx, cy + 12, 124, 100, 0, 0.22, Math.PI - 0.22); ctx.stroke();
    ctx.strokeStyle = 'rgba(84,64,72,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 16, 124, 100, 0, 0.22, Math.PI - 0.22); ctx.stroke();
    // 环坡小灯与花丛
    for (let i = 0; i < 14; i++) {
      const a = 0.45 + i * (Math.PI - 0.9) / 13;
      const px = cx + Math.cos(a) * 115, py = cy + 16 + Math.sin(a) * 92;
      ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(px, py, 2.8, 0, U.TAU); ctx.fill();
      U.glowCircle(ctx, px, py, 14, '#ffcf70', 0.36);
    }
    for (let i = 0; i < 26; i++) {
      const a = rand() * U.TAU, r = 0.82 + rand() * 0.15;
      const px = cx + Math.cos(a) * 140 * r, py = cy + Math.sin(a) * 116 * r;
      ctx.fillStyle = ['#ffd071', '#ff9fc5', '#fff0d2', '#b8a6ef'][i % 4];
      ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(px, py, 2, 0, U.TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 山顶木平台
    const dx = 1984, dy = 592, dw = 222, dh = 142;
    ctx.fillStyle = 'rgba(24,20,50,0.32)';
    U.roundRect(ctx, dx + 5, dy + 7, dw, dh, 9); ctx.fill();
    U.roundRect(ctx, dx, dy, dw, dh, 9);
    ctx.fillStyle = '#a36f52'; ctx.fill();
    ctx.save();
    U.roundRect(ctx, dx, dy, dw, dh, 9); ctx.clip();
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,218,165,0.16)' : 'rgba(58,32,55,0.14)';
      ctx.fillRect(dx + i * 13, dy, 13, dh);
      ctx.strokeStyle = 'rgba(55,32,46,0.34)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(dx + i * 13, dy); ctx.lineTo(dx + i * 13, dy + dh); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,221,164,0.24)'; ctx.fillRect(dx, dy, dw, 5);
    ctx.restore();
    ctx.strokeStyle = '#e9bf8e'; ctx.lineWidth = 3.5;
    U.roundRect(ctx, dx + 2, dy + 2, dw - 4, dh - 4, 8); ctx.stroke();
    // 黄铜包角
    for (const b of [[dx + 8, dy + 8], [dx + dw - 8, dy + 8], [dx + 8, dy + dh - 8], [dx + dw - 8, dy + dh - 8]]) {
      ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(b[0], b[1], 3, 0, U.TAU); ctx.fill();
    }
    // 观景台台阶（朝南）
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#d7ad8b' : '#bf9178';
      U.roundRect(ctx, 2050, 733 + i * 9, 70, 10, 3); ctx.fill();
      ctx.fillStyle = 'rgba(30,22,52,0.22)'; ctx.fillRect(2050, 741 + i * 9, 70, 2);
    }
    ctx.restore();
  }

  function paintLighthouseCape(ctx, D, rand) {
    const cx = CAPE.x, cy = CAPE.y;
    ctx.save();
    // 海岬岩石台地
    const layers = [
      { rx: 170, ry: 152, col: '#6d6670' }, { rx: 156, ry: 140, col: '#8d8078' },
      { rx: 140, ry: 124, col: '#a7917c' }, { rx: 122, ry: 106, col: '#7d8c63' }, { rx: 104, ry: 89, col: '#95a16d' }
    ];
    for (const l of layers) {
      ctx.fillStyle = l.col;
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, l.rx, l.ry, 0, 0, U.TAU); ctx.fill();
    }
    const g = ctx.createRadialGradient(cx - 46, cy - 48, 8, cx, cy, 140);
    g.addColorStop(0, 'rgba(255,220,152,0.38)'); g.addColorStop(0.55, 'rgba(255,204,132,0.06)'); g.addColorStop(1, 'rgba(28,22,58,0.28)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, 140, 124, 0, 0, U.TAU); ctx.fill();
    // 岩石块
    const rockCols = ['#b6a59b', '#8d8087', '#d0b9a2', '#766d7e'];
    for (let i = 0; i < 42; i++) {
      const a = rand() * U.TAU, rr = 0.88 + rand() * 0.14;
      const rx = cx + Math.cos(a) * 154 * rr, ry = cy + Math.sin(a) * 134 * rr;
      const rw = 7 + rand() * 13, rh = 5 + rand() * 8;
      ctx.fillStyle = 'rgba(26,22,52,0.25)';
      ctx.beginPath(); ctx.ellipse(rx + 3, ry + 4, rw, rh, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = rockCols[Math.floor(rand() * rockCols.length)];
      ctx.beginPath(); ctx.ellipse(rx, ry, rw, rh, rand() * 0.8, 0, U.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,228,186,0.26)';
      ctx.beginPath(); ctx.ellipse(rx - rw * 0.25, ry - rh * 0.25, rw * 0.45, rh * 0.35, 0, 0, U.TAU); ctx.fill();
    }
    // 通往灯塔的石板路
    ctx.strokeStyle = '#dac3a3'; ctx.lineWidth = 20; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(2462, 1450); ctx.quadraticCurveTo(2455, 1412, 2482, 1398); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,208,0.45)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(2461, 1448); ctx.quadraticCurveTo(2456, 1416, 2474, 1399); ctx.stroke();
    ctx.restore();
  }

  function paintTownSignMound(ctx, rand) {
    ctx.save();
    ctx.fillStyle = '#6b7f5c';
    ctx.beginPath(); ctx.ellipse(1850, 716, 116, 33, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#8b9965';
    ctx.beginPath(); ctx.ellipse(1850, 711, 104, 26, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,146,0.22)';
    ctx.beginPath(); ctx.ellipse(1824, 706, 66, 15, 0, 0, U.TAU); ctx.fill();
    for (let i = 0; i < 18; i++) {
      const a = rand() * Math.PI, x = 1850 + Math.cos(a) * (70 + rand() * 28), y = 720 + Math.sin(a) * (18 + rand() * 8);
      ctx.fillStyle = ['#ffe09a', '#ffb2c8', '#fff1d2'][i % 3];
      ctx.beginPath(); ctx.arc(x, y, 2, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
  }

  function paintRailsAndPlatform(ctx, D, rand) {
    const t = D.tracks;
    // 碎石道床
    ctx.fillStyle = '#655b62';
    U.roundRect(ctx, t.x1, t.y - 27, t.x2 - t.x1, 54, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,224,186,0.12)';
    U.roundRect(ctx, t.x1 + 5, t.y - 22, t.x2 - t.x1 - 10, 12, 5); ctx.fill();
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(214,190,170,0.3)' : 'rgba(42,36,58,0.3)';
      ctx.beginPath();
      ctx.arc(t.x1 + rand() * (t.x2 - t.x1), t.y - 24 + rand() * 48, 1 + rand() * 1.8, 0, U.TAU); ctx.fill();
    }
    // 枕木
    for (let x = t.x1 + 10; x < t.x2 - 4; x += 22) {
      ctx.fillStyle = '#523d43'; U.roundRect(ctx, x - 4, t.y - 20, 8, 40, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,206,150,0.22)'; ctx.fillRect(x - 4, t.y - 20, 2, 40);
    }
    // 钢轨
    for (const dy of [-12, 12]) {
      ctx.strokeStyle = '#2c2a40'; ctx.lineWidth = 6.5; ctx.beginPath(); ctx.moveTo(t.x1, t.y + dy + 2); ctx.lineTo(t.x2, t.y + dy + 2); ctx.stroke();
      ctx.strokeStyle = '#b8b2c5'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(t.x1, t.y + dy); ctx.lineTo(t.x2, t.y + dy); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,235,200,0.62)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(t.x1, t.y + dy - 1); ctx.lineTo(t.x2, t.y + dy - 1); ctx.stroke();
    }
    // 月台
    const p = t.platform;
    ctx.fillStyle = 'rgba(24,20,48,0.3)';
    U.roundRect(ctx, p.x + 4, p.y + 5, p.w, p.d, 6); ctx.fill();
    U.roundRect(ctx, p.x, p.y, p.w, p.d, 6);
    ctx.fillStyle = '#c9a88c'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,228,190,0.36)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(91,61,72,0.22)'; ctx.lineWidth = 1.2;
    for (let x = p.x + 18; x < p.x + p.w; x += 26) { ctx.beginPath(); ctx.moveTo(x, p.y + 2); ctx.lineTo(x, p.y + p.d - 2); ctx.stroke(); }
    // 黄色盲道
    ctx.fillStyle = '#ffd071'; ctx.fillRect(p.x + 8, p.y + 3, p.w - 16, 4);
    ctx.fillStyle = 'rgba(60,42,55,0.42)'; ctx.fillRect(p.x + 8, p.y + 7, p.w - 16, 2);
  }

  function paintRiverBank(ctx, D, rand) {
    // 金沙色河岸宽边：动态水面会覆盖中间，只露出两侧河滩
    strokePoly(ctx, D.riverDense, (HALF + 24) * 2, '#b7866d', false);
    strokePoly(ctx, D.riverDense, (HALF + 17) * 2, '#d3a27b', false);
    strokePoly(ctx, D.riverDense, (HALF + 8) * 2, '#e5b98e', false);
    // 河滩鹅卵石与芦苇
    for (let i = 0; i < D.riverDense.length; i += 3) {
      const p = D.riverDense[i];
      const a = D.riverDense[Math.max(0, i - 1)], b = D.riverDense[Math.min(D.riverDense.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const ux = -dy / len, uy = dx / len;
      for (const side of [-1, 1]) {
        if (rand() < 0.45) continue;
        const off = HALF + 11 + rand() * 9;
        const x = p[0] + ux * side * off, y = p[1] + uy * side * off;
        if (Math.abs(x - W.bridgeX) < 110) continue;
        const kind = rand();
        if (kind < 0.45) {
          // 鹅卵石
          ctx.fillStyle = 'rgba(42,36,64,0.22)';
          ctx.beginPath(); ctx.ellipse(x + 2, y + 2, 5 + rand() * 3, 3.5 + rand() * 2, 0, 0, U.TAU); ctx.fill();
          ctx.fillStyle = ['#cdb8a4', '#9d90a1', '#e2c7a9'][Math.floor(rand() * 3)];
          ctx.beginPath(); ctx.ellipse(x, y, 4.5 + rand() * 3, 3 + rand() * 2, rand() * 2, 0, U.TAU); ctx.fill();
        } else if (kind < 0.8) {
          // 芦苇叶
          ctx.strokeStyle = '#6f8e5f'; ctx.lineWidth = 1.6;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath(); ctx.moveTo(x + k * 2 - 2, y + 2); ctx.quadraticCurveTo(x + k * 2 - 3 + (rand() - 0.5) * 4, y - 8, x + k * 2 - 2 + (rand() - 0.5) * 8, y - 15 - rand() * 5); ctx.stroke();
          }
        }
      }
    }
  }

  function paintRoads(ctx, D, rand) {
    // 人行道外沿 + 路缘 + 沥青 + 中线
    for (const r of D.roads) {
      strokePoly(ctx, r.dense, (NRT.ROAD.half + NRT.ROAD.sidewalk) * 2 + 7, '#a57f72', false);
    }
    for (const r of D.roads) {
      strokePoly(ctx, r.dense, (NRT.ROAD.half + NRT.ROAD.sidewalk) * 2, '#d8b797', false);
    }
    for (const r of D.roads) {
      strokePoly(ctx, r.dense, (NRT.ROAD.half + 3) * 2, '#292840', false);
    }
    for (const r of D.roads) {
      strokePoly(ctx, r.dense, NRT.ROAD.half * 2, '#403e5b', false);
    }
    // 沥青中央磨亮与暖色高光
    for (const r of D.roads) {
      strokePoly(ctx, r.dense, 58, 'rgba(98,88,118,0.22)', false);
      ctx.save();
      ctx.globalAlpha = 0.22;
      strokePoly(ctx, r.dense, 3, '#ffcf9f', false);
      ctx.restore();
    }
    // 人行道砖缝
    ctx.save();
    ctx.lineCap = 'round';
    for (const r of D.roads) {
      const pts = r.dense;
      for (let i = 4; i < pts.length - 4; i += 4) {
        const a = pts[i - 1], b = pts[i + 1];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const cx = pts[i][0], cy = pts[i][1];
        ctx.strokeStyle = 'rgba(100,70,76,0.26)'; ctx.lineWidth = 1.2;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + nx * side * (NRT.ROAD.half + 5), cy + ny * side * (NRT.ROAD.half + 5));
          ctx.lineTo(cx + nx * side * (NRT.ROAD.half + NRT.ROAD.sidewalk - 3), cy + ny * side * (NRT.ROAD.half + NRT.ROAD.sidewalk - 3));
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    // 中心虚线
    ctx.save();
    ctx.lineCap = 'round';
    for (const r of D.roads) {
      ctx.setLineDash([19, 21]);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255,216,146,0.62)';
      U.polyPath(ctx, r.dense, false); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    // 斑马线
    drawCrosswalk(ctx, 1560, 900, -Math.PI / 2);
    drawCrosswalk(ctx, 1560, 1318, -Math.PI / 2);
    drawCrosswalk(ctx, 1188, 812, 0.1);
    drawCrosswalk(ctx, 2042, 1510, 0);
    // 快车道方向箭头（手工几个，增加公路可读性）
    drawRoadArrow(ctx, 1560, 978, -Math.PI / 2);
    drawRoadArrow(ctx, 1560, 1232, Math.PI / 2);
    drawRoadArrow(ctx, 1792, 1475, 0.1);
    drawRoadArrow(ctx, 960, 1442, -2.98);
  }

  function drawCrosswalk(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = 'rgba(255,236,204,0.62)';
    for (let i = -4; i <= 4; i++) {
      U.roundRect(ctx, i * 9.6 - 3, -23, 6, 46, 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawRoadArrow(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = 'rgba(255,220,156,0.46)';
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(4, -11); ctx.lineTo(4, -4); ctx.lineTo(-20, -4); ctx.lineTo(-20, 4); ctx.lineTo(4, 4); ctx.lineTo(4, 11); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // 统一向西侧低角度夕阳投下的长投影
  function shadeRect(ctx, cx, cy, w, d, h, alpha) {
    const dx = h * 0.64, dy = h * 0.12;
    const ax = cx - w / 2, ay = cy - d / 2, bx = cx + w / 2, by = cy + d / 2;
    ctx.fillStyle = `rgba(27,22,62,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(ax, ay); ctx.lineTo(bx, ay); ctx.lineTo(bx + dx, ay + dy);
    ctx.lineTo(bx + dx, by + dy); ctx.lineTo(ax + dx, by + dy); ctx.lineTo(ax, by);
    ctx.closePath(); ctx.fill();
  }
  function shadeCircle(ctx, x, y, r, h, alpha) {
    ctx.fillStyle = `rgba(27,22,62,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x + h * 0.62, y + h * 0.12, r * 1.55, r * 0.8, 0, 0, U.TAU);
    ctx.fill();
  }

  function paintStaticShadows(ctx, D) {
    // 建筑与地标
    for (const b of D.houses.concat(NRT.Buildings.EXTRA_BUILDINGS)) {
      shadeRect(ctx, b.x, b.y, b.w + 4, b.d + 4, b.h + b.d * 0.55 + 8, 0.30);
      shadeRect(ctx, b.x + 8, b.y + 2, b.w * 0.86, b.d * 0.86, b.h * 0.44, 0.12);
    }
    shadeRect(ctx, 1420, 780, 118, 80, 255, 0.34);
    shadeRect(ctx, 1490, 790, 40, 44, 190, 0.14);
    shadeRect(ctx, 860, 735, 312, 102, 178, 0.32);
    shadeRect(ctx, 860, 680, 448, 46, 100, 0.22);
    shadeRect(ctx, 790, 636, 620, 40, 62, 0.24);
    shadeRect(ctx, 470, 1650, 204, 140, 190, 0.34);
    shadeRect(ctx, 598, 1602, 64, 56, 142, 0.30);
    shadeCircle(ctx, 345, 1810, 40, 190, 0.28);
    shadeRect(ctx, 2138, 635, 122, 92, 138, 0.30);
    shadeCircle(ctx, 2048, 662, 25, 74, 0.24);
    shadeCircle(ctx, 2500, 1345, 52, 258, 0.34);
    shadeRect(ctx, 1850, 712, 160, 22, 126, 0.28);
    shadeRect(ctx, 1450, 1575, 66, 32, 68, 0.26);
    for (const s of D.stalls) shadeRect(ctx, s.x, s.y, s.w + 4, s.d + 6, s.h + s.d + 8, 0.30);
    for (const p of D.poles) {
      ctx.strokeStyle = 'rgba(27,22,62,0.20)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 42, p.y + 8); ctx.stroke();
    }
    // 树影
    for (const t of D.trees) {
      ctx.fillStyle = 'rgba(27,22,62,0.25)';
      ctx.beginPath();
      ctx.ellipse(t.x + t.size * 0.6, t.y + t.size * 0.12, t.size * 0.52, t.size * 0.34, 0.1, 0, U.TAU);
      ctx.fill();
    }
    // 小摆件淡淡投影
    for (const p of D.props) {
      if (p.type === 'scarecrow' || p.type === 'flagpole' || p.type === 'signpost') continue;
      ctx.fillStyle = 'rgba(27,22,62,0.20)';
      ctx.beginPath(); ctx.ellipse(p.x + 7, p.y + 2, 12, 5, 0, 0, U.TAU); ctx.fill();
    }
  }

  // =====================================================================
  // 辉光层
  // =====================================================================
  function paintGlowLayer(ctx, D) {
    const add = function (x, y, r, color, alpha) { U.glowCircle(ctx, x, y, r, color, alpha); };
    // 路灯：灯头光晕 + 地面暖光
    for (const l of D.lamps) {
      U.glowEllipse(ctx, l.x, l.y + 2, 118, 54, '#ffb95e', 0.18);
      add(l.x, l.y - 38, 66, '#ffd68a', 0.34);
    }
    for (const l of D.bridgeLamps) {
      U.glowEllipse(ctx, l.x, l.y + 2, 74, 38, '#ffb95e', 0.16);
      add(l.x, l.y - 38, 56, '#ffd68a', 0.36);
    }
    // 集市立杆顶灯与灯串
    for (const p of D.poles) {
      add(p.x, p.y - 78, 38, '#ffcf70', 0.36);
      U.glowEllipse(ctx, p.x, p.y + 2, 80, 34, '#ffb95e', 0.14);
    }
    for (const b of D.stringBulbs) add(b.x, b.y - b.h, 19, b.color, 0.45);
    // 建筑窗光、店招、地标灯
    for (const s of NRT.Buildings.collectGlowSpecs(D)) add(s.x, s.y, s.r, s.color, s.alpha);
  }

  // =====================================================================
  // 动态河水
  // =====================================================================
  function getWaterSpecs(D) {
    if (D._waterSpecs) return D._waterSpecs;
    const r = U.mulberry32(0x515ea111);
    const specs = [];
    const cols = ['#ffd071', '#ff8d72', '#ff9ec7', '#7fe7ef', '#ffe8b8', '#ffb45c', '#ff7967', '#9af0e2'];
    for (let i = 0; i < 82; i++) {
      const x = 20 + r() * (W.width - 40);
      const center = D.riverAt(x).y;
      const warm = r() > 0.42;
      specs.push({
        x: x, y: center + (r() * 2 - 1) * (HALF - 16),
        len: 16 + r() * 52, w: 1.8 + r() * 4.8,
        color: warm ? cols[Math.floor(r() * 5)] : cols[2 + Math.floor(r() * 4)],
        phase: r() * 6.28, speed: 0.5 + r() * 1.1, alpha: 0.16 + r() * 0.3, seg: 3 + Math.floor(r() * 4)
      });
    }
    D._waterSpecs = specs;
    return specs;
  }

  function getWaveSpecs() {
    if (getWaveSpecs._a) return getWaveSpecs._a;
    const r = U.mulberry32(0x7711aa22), arr = [];
    for (let i = 0; i < 78; i++) {
      arr.push({ x: r() * W.width, off: (r() * 2 - 1) * (HALF - 10), len: 18 + r() * 48, speed: 4 + r() * 14, phase: r() * 6.28, amp: 1.5 + r() * 2.4, warm: r() > 0.45 });
    }
    getWaveSpecs._a = arr;
    return arr;
  }

  function drawWater(ctx, D, clock) {
    ctx.save();
    U.polyPath(ctx, D.riverBanks.polygon, true);
    ctx.clip();
    // 水面基础渐变：靠北岸映着暖橙晚霞，往下过渡到青蓝与深靛
    const g = ctx.createLinearGradient(0, 960, 0, 1270);
    g.addColorStop(0, '#f0a07e');
    g.addColorStop(0.11, '#cf8e91');
    g.addColorStop(0.28, '#4e97a7');
    g.addColorStop(0.58, '#28738e');
    g.addColorStop(0.84, '#1e5a7a');
    g.addColorStop(1, '#194565');
    ctx.fillStyle = g;
    ctx.fillRect(0, 900, W.width, 440);
    // 两岸暗影
    const topShade = ctx.createLinearGradient(0, 1000, 0, 1080);
    topShade.addColorStop(0, 'rgba(42,28,68,0.32)'); topShade.addColorStop(1, 'rgba(42,28,68,0)');
    ctx.fillStyle = topShade; ctx.fillRect(0, 980, W.width, 120);
    // 大块晚霞倒影
    U.glowEllipse(ctx, 460, 1118, 460, 56, '#ffb16d', 0.26);
    U.glowEllipse(ctx, 1050, 1135, 320, 44, '#ff9782', 0.18);
    U.glowEllipse(ctx, 2200, 1132, 380, 48, '#ff9c8e', 0.16);
    U.glowEllipse(ctx, 2520, 1148, 260, 42, '#ffd071', 0.18);
    U.glowEllipse(ctx, 1820, 1116, 220, 38, '#77e2ee', 0.12);

    // 细碎波光
    const waves = getWaveSpecs();
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i];
      const x = U.mod(w.x + clock * w.speed, W.width + 120) - 60;
      const cy = D.riverAt(x).y;
      const y = cy + w.off + Math.sin(clock * 0.9 + w.phase) * w.amp;
      const a = 0.2 + 0.16 * Math.sin(clock * 1.3 + w.phase);
      ctx.strokeStyle = w.warm ? `rgba(255,214,160,${a})` : `rgba(150,234,236,${a * 0.85})`;
      ctx.lineWidth = 1.6 + (i % 3) * 0.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - w.len / 2, y);
      ctx.quadraticCurveTo(x, y + Math.sin(clock * 1.1 + w.phase) * 2.2, x + w.len / 2, y + Math.sin(clock * 1.1 + w.phase + 1) * 1.2);
      ctx.stroke();
    }
    // 霓虹倒影柱：柔和、摇摆、一段一段
    const specs = getWaterSpecs(D);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of specs) {
      for (let k = 0; k < s.seg; k++) {
        const yy = s.y - s.len / 2 + (k / s.seg) * s.len;
        const wob = Math.sin(clock * s.speed * 1.5 + s.phase + k * 0.85) * (3 + k * 0.5);
        const a = s.alpha * (0.55 + 0.45 * Math.sin(clock * s.speed * 2.1 + s.phase + k * 1.3));
        if (a <= 0.02) continue;
        ctx.fillStyle = U.rgba(s.color, a);
        U.roundRect(ctx, s.x + wob - s.w / 2 - k * 0.3, yy, s.w + k * 0.6, 2.4, 1.2);
        ctx.fill();
      }
    }
    // 灯塔与桥灯的倒影柱
    drawReflectionColumn(ctx, 2500, 1172, 88, 2.6, '#ffd071', clock, 0.28);
    drawReflectionColumn(ctx, 1488, 1150, 56, 2.2, '#ffcf70', clock, 0.22);
    drawReflectionColumn(ctx, 1632, 1152, 56, 2.2, '#7fe7ef', clock, 0.2);
    drawReflectionColumn(ctx, 1370, 1182, 50, 2.2, '#ff9ec7', clock, 0.16);
    ctx.restore();

    // 上游波光圆点
    for (let i = 0; i < 20; i++) {
      const x = 100 + i * 155 + Math.sin(clock * 0.4 + i) * 24;
      const cy = D.riverAt(x).y + Math.sin(i * 2.3) * 52;
      ctx.fillStyle = 'rgba(255,241,210,0.38)';
      ctx.beginPath(); ctx.ellipse(x, cy + Math.sin(clock + i) * 1.8, 7, 2.2, 0, 0, U.TAU); ctx.fill();
    }
    ctx.restore();

    // 水岸描边
    ctx.save();
    U.polyPath(ctx, D.riverBanks.polygon, true);
    ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(255,224,175,0.36)'; ctx.stroke();
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,246,222,0.30)'; ctx.stroke();
    ctx.restore();
  }

  function drawReflectionColumn(ctx, x, y0, len, w, color, clock, alpha) {
    const n = Math.round(len / 6);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const yy = y0 + t * len;
      const wob = Math.sin(clock * 1.6 + k * 0.72) * (2 + t * 6);
      const a = alpha * (1 - t * 0.72) * (0.55 + 0.45 * Math.sin(clock * 2.2 + k * 1.4));
      if (a <= 0.015) continue;
      ctx.fillStyle = U.rgba(color, a);
      U.roundRect(ctx, x + wob - w / 2 - t * 2, yy, w + t * 4, 2.8, 1.4); ctx.fill();
    }
  }

  // =====================================================================
  // 桥面、木栈道（在水面之后、实体之前绘制）
  // =====================================================================
  function drawStaticOverWater(ctx, D, clock) {
    drawBridgeDeck(ctx, D, clock);
    drawJetty(ctx, D, clock);
  }

  function drawBridgeDeck(ctx, D, clock) {
    const bx = W.bridgeX, y1 = W.bridgeY1, y2 = W.bridgeY2, hw = W.bridgeHalf;
    ctx.save();
    // 桥在水面上的长影与桥墩
    ctx.fillStyle = 'rgba(10,18,44,0.28)';
    U.roundRect(ctx, bx - hw + 14, y1 + 16, hw * 2, y2 - y1, 6); ctx.fill();
    for (const py of [1018, 1112, 1204]) {
      for (const side of [-1, 1]) {
        const px = bx + side * (hw - 2);
        ctx.fillStyle = '#6f637d';
        ctx.beginPath(); ctx.ellipse(px, py, 14, 24, 0, 0, U.TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,218,170,0.28)';
        ctx.beginPath(); ctx.ellipse(px - 3, py - 4, 6, 14, 0, 0, U.TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(226,242,246,0.30)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(px, py + 19, 21, 5, 0, 0.1, Math.PI - 0.1); ctx.stroke();
      }
    }
    // 桥头引桥石台
    for (const endY of [y1, y2]) {
      ctx.fillStyle = '#9a7d86';
      U.roundRect(ctx, bx - hw - 6, endY - 9, hw * 2 + 12, 18, 4);
      ctx.save(); U.roundRect(ctx, bx - hw - 6, endY - 9, hw * 2 + 12, 18, 4); ctx.clip();
      ctx.fillStyle = 'rgba(255,218,164,0.28)'; ctx.fillRect(bx - hw - 6, endY - 9, hw * 2 + 12, 4);
      ctx.restore();
    }
    // 桥面人行道底
    U.roundRect(ctx, bx - hw, y1, hw * 2, y2 - y1, 5);
    ctx.fillStyle = '#d2b08f'; ctx.fill();
    // 沥青
    U.roundRect(ctx, bx - 59, y1, 118, y2 - y1, 2);
    ctx.fillStyle = '#3f3d5a'; ctx.fill();
    const gg = ctx.createLinearGradient(bx - 59, 0, bx + 59, 0);
    gg.addColorStop(0, 'rgba(255,210,150,0.14)'); gg.addColorStop(0.35, 'rgba(255,210,150,0)'); gg.addColorStop(1, 'rgba(20,14,48,0.2)');
    ctx.fillStyle = gg; U.roundRect(ctx, bx - 59, y1, 118, y2 - y1, 2); ctx.fill();
    // 路缘
    ctx.fillStyle = '#28273e'; ctx.fillRect(bx - 62, y1, 4, y2 - y1); ctx.fillRect(bx + 58, y1, 4, y2 - y1);
    // 桥面中线虚线
    ctx.save();
    ctx.strokeStyle = 'rgba(255,216,146,0.66)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.setLineDash([19, 21]);
    ctx.beginPath(); ctx.moveTo(bx, y1 + 8); ctx.lineTo(bx, y2 - 8); ctx.stroke();
    ctx.restore();
    // 桥面方向箭头
    drawRoadArrow(ctx, bx + 24, 1082, -Math.PI / 2);
    drawRoadArrow(ctx, bx - 24, 1150, Math.PI / 2);
    // 人行道砖缝
    ctx.strokeStyle = 'rgba(94,66,76,0.27)'; ctx.lineWidth = 1.2;
    for (let y = y1 + 16; y < y2; y += 18) {
      ctx.beginPath(); ctx.moveTo(bx - hw + 3, y); ctx.lineTo(bx - 63, y); ctx.moveTo(bx + 63, y); ctx.lineTo(bx + hw - 3, y); ctx.stroke();
    }
    // 两侧护栏
    for (const side of [-1, 1]) {
      const x = bx + side * (hw - 4);
      ctx.fillStyle = '#24233b'; ctx.fillRect(x - 4, y1 + 2, 8, y2 - y1 - 4);
      ctx.fillStyle = side < 0 ? '#ffb667' : '#67e2dc';
      ctx.fillRect(x - 2.5, y1 + 6, 2.5, y2 - y1 - 12);
      ctx.fillStyle = 'rgba(255,230,182,0.8)';
      for (let y = y1 + 13; y < y2 - 6; y += 26) {
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, U.TAU); ctx.fill();
      }
      // 红白路缘小段
      for (let y = y1 + 6; y < y2 - 6; y += 22) {
        ctx.fillStyle = ((y / 22) | 0) % 2 === 0 ? 'rgba(255,128,105,0.8)' : 'rgba(255,236,204,0.8)';
        ctx.fillRect(bx + side * 61 - 1.5, y, 3, 11);
      }
    }
    // 桥面路灯
    for (const l of D.bridgeLamps) {
      ctx.fillStyle = 'rgba(24,20,50,0.28)';
      ctx.beginPath(); ctx.ellipse(l.x + 5, l.y + 2, 10, 5, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#2d2a46'; ctx.fillRect(l.x - 2.6, l.y - 34, 5.2, 34);
      ctx.fillStyle = l.side < 0 ? '#ffd071' : '#8ef0ed';
      ctx.fillRect(l.x - 2.6, l.y - 32, 1.8, 30);
      U.glowCircle(ctx, l.x, l.y - 39, 34, l.side < 0 ? '#ffd071' : '#8ef0ed', 0.55);
      ctx.fillStyle = '#fff7dd'; ctx.beginPath(); ctx.arc(l.x, l.y - 39, 4.2, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawJetty(ctx, D, clock) {
    // 灯塔旁伸进镜河湾的木栈道、泊船与小灯
    ctx.save();
    ctx.translate(2598, 1184);
    ctx.rotate(Math.atan2(1128 - 1240, 2614 - 2570));
    ctx.fillStyle = 'rgba(12,18,42,0.28)';
    U.roundRect(ctx, -11, -52, 34, 112, 4); ctx.fill();
    U.roundRect(ctx, -14, -58, 28, 112, 3);
    ctx.fillStyle = '#a97455'; ctx.fill();
    ctx.save();
    U.roundRect(ctx, -14, -58, 28, 112, 3); ctx.clip();
    for (let y = -58; y < 60; y += 10) {
      ctx.fillStyle = 'rgba(50,30,46,0.34)'; ctx.fillRect(-14, y, 28, 2);
      ctx.fillStyle = y % 20 === 0 ? 'rgba(255,218,164,0.16)' : 'rgba(255,218,164,0.04)'; ctx.fillRect(-14, y + 2, 28, 3);
    }
    ctx.restore();
    ctx.strokeStyle = '#f0c792'; ctx.lineWidth = 2; ctx.stroke();
    // 木桩
    for (const py of [-54, -18, 20, 50]) {
      for (const px of [-15, 15]) {
        ctx.fillStyle = '#4a3447'; ctx.beginPath(); ctx.arc(px, py, 3.6, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(px, py, 1.5, 0, U.TAU); ctx.fill();
      }
    }
    // 尽头小灯
    ctx.fillStyle = '#3e2f4d'; ctx.fillRect(12, -64, 3, 18);
    U.glowCircle(ctx, 13.5, -66, 28, '#ffd071', 0.62);
    ctx.fillStyle = '#fff4d2'; ctx.beginPath(); ctx.arc(13.5, -66, 3.4, 0, U.TAU); ctx.fill();
    // 小划艇
    ctx.save();
    ctx.translate(30, -34); ctx.rotate(0.15);
    ctx.fillStyle = 'rgba(10,16,40,0.25)'; ctx.beginPath(); ctx.ellipse(2, 5, 24, 8, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#f2d5ad'; ctx.beginPath(); ctx.ellipse(0, 0, 23, 7.4, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#ff8069'; ctx.beginPath(); ctx.ellipse(0, -1.5, 12, 4.2, 0, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#6d4c4d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(8, 8); ctx.stroke();
    U.glowCircle(ctx, 15, -2, 14, '#ffcf70', 0.5);
    ctx.fillStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(15, -2, 2.4, 0, U.TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // =====================================================================
  // 桥顶霓虹拱门、灯串、灯塔光柱
  // =====================================================================
  function drawBridgeOverlay(ctx, D, clock) {
    const bx = W.bridgeX, hw = W.bridgeHalf;
    ctx.save();
    // 栏杆之间的彩灯串
    for (let y = 946; y < 1250; y += 24) {
      for (const side of [-1, 1]) {
        const px = bx + side * (hw - 7), py = y - 38;
        const col = (Math.floor(y / 24) + (side > 0 ? 1 : 0)) % 3;
        ctx.fillStyle = col === 0 ? '#ffd071' : col === 1 ? '#ff8b78' : '#7fe7ef';
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, U.TAU); ctx.fill();
        if (y % 48 === 0) U.glowCircle(ctx, px, py, 14, col === 0 ? '#ffd071' : col === 1 ? '#ff8b78' : '#7fe7ef', 0.38);
      }
    }
    // 三道跨越桥面的霓虹拱门
    const arches = [{ y: 976, label: '' }, { y: 1102, label: '霓虹大桥' }, { y: 1222, label: '' }];
    for (const a of arches) {
      const yy = a.y, rise = 46;
      const left = bx - hw - 4, right = bx + hw + 4;
      const topY = yy - 96;
      // 两侧门柱
      for (const px of [left, right]) {
        const g = ctx.createLinearGradient(px - 5, 0, px + 5, 0);
        g.addColorStop(0, '#4b3862'); g.addColorStop(0.5, '#2c2547'); g.addColorStop(1, '#1f1c38');
        ctx.fillStyle = g; U.roundRect(ctx, px - 5, topY, 10, 96, 3); ctx.fill();
        ctx.fillStyle = '#ffd071'; ctx.fillRect(px - 5, topY - 3, 10, 5);
        ctx.fillStyle = px < bx ? '#ff8b78' : '#6fe6dc'; ctx.fillRect(px - 1.4, topY + 8, 2.8, 78);
        U.glowCircle(ctx, px, topY + 2, 22, '#ffd071', 0.46);
      }
      // 发光拱梁（先画暖色底光，再叠亮芯）
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(left, topY + 2); ctx.quadraticCurveTo(bx, topY - rise - 24, right, topY + 2);
      ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(255,170,105,0.16)'; ctx.stroke();
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,190,110,0.28)'; ctx.stroke();
      ctx.lineWidth = 4.2; ctx.strokeStyle = '#ffd071'; ctx.stroke();
      ctx.lineWidth = 1.8; ctx.strokeStyle = '#fff4cb'; ctx.stroke();
      // 拱上小灯
      for (let i = 1; i < 9; i++) {
        const t = i / 9;
        const x = (1 - t) * (1 - t) * left + 2 * (1 - t) * t * bx + t * t * right;
        const y = (1 - t) * (1 - t) * (topY + 2) + 2 * (1 - t) * t * (topY - rise - 24) + t * t * (topY + 2);
        ctx.fillStyle = i % 2 === 0 ? '#7fe7ef' : '#fff1c2';
        ctx.beginPath(); ctx.arc(x, y - 1, 2.2, 0, U.TAU); ctx.fill();
      }
      ctx.restore();
      if (a.label) {
        const ly = topY - rise - 20;
        ctx.save();
        U.roundRect(ctx, bx - 44, ly - 12, 88, 24, 8);
        ctx.fillStyle = 'rgba(35,25,56,0.94)'; ctx.fill();
        ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#ffe8b6';
        NRT.Buildings.signText(ctx, a.label, bx, ly, 76, 14);
        // 牌匾下小挂灯
        ctx.fillStyle = '#ff8b78'; ctx.beginPath(); ctx.arc(bx - 33, ly + 16, 3.2, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#7fe7ef'; ctx.beginPath(); ctx.arc(bx + 33, ly + 16, 3.2, 0, U.TAU); ctx.fill();
        U.glowCircle(ctx, bx - 33, ly + 16, 15, '#ff8b78', 0.5);
        U.glowCircle(ctx, bx + 33, ly + 16, 15, '#7fe7ef', 0.5);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawMarketLights(ctx, D, clock) {
    // 集市上空交错的红黄蓝暖灯串
    ctx.save();
    for (let si = 0; si < D.lightStrings.length; si++) {
      const s = D.lightStrings[si];
      const ax = s.a.x, ay = s.a.y - 78, bx = s.b.x, by = s.b.y - 78;
      ctx.strokeStyle = 'rgba(45,30,58,0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const x = U.lerp(ax, bx, t);
        const y = U.lerp(ay, by, t) + Math.sin(t * Math.PI) * 18;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    const cols = ['#ffd071', '#ff8c76', '#7fe7ef', '#ff9ec7'];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < D.stringBulbs.length; i++) {
      const b = D.stringBulbs[i];
      const x = b.x, y = b.y - b.h + Math.sin(clock * 2.2 + b.phase) * 1.2;
      const col = cols[i % cols.length];
      const pulse = 0.72 + 0.28 * Math.sin(clock * 2.6 + b.phase);
      U.glowCircle(ctx, x, y, 16, col, 0.52 * pulse);
      ctx.fillStyle = '#fff7dd';
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
    // 小三角彩旗
    for (let si = 0; si < D.lightStrings.length; si += 2) {
      const s = D.lightStrings[si];
      const ax = s.a.x, ay = s.a.y - 78, bx = s.b.x, by = s.b.y - 78;
      for (const t of [0.3, 0.52, 0.74]) {
        const x = U.lerp(ax, bx, t), y = U.lerp(ay, by, t) + Math.sin(t * Math.PI) * 18;
        ctx.fillStyle = ['#ff8069', '#58e3d2', '#ffd071', '#ff9ec7'][(si + Math.round(t * 10)) % 4];
        ctx.beginPath(); ctx.moveTo(x - 5, y + 1); ctx.lineTo(x + 5, y + 1); ctx.lineTo(x + Math.sin(clock * 2 + t * 9) * 2, y + 12); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLighthouseBeam(ctx, clock) {
    const o = NRT.Buildings.lighthouseBeamOrigin();
    const baseA = clock * 0.55;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const dir of [0, Math.PI]) {
      const ang = baseA + dir;
      const len = 520, halfAngle = 0.115;
      const x1 = o.x + Math.cos(ang - halfAngle) * len, y1 = o.y + Math.sin(ang - halfAngle) * len;
      const x2 = o.x + Math.cos(ang + halfAngle) * len, y2 = o.y + Math.sin(ang + halfAngle) * len;
      const g = ctx.createLinearGradient(o.x, o.y, o.x + Math.cos(ang) * len, o.y + Math.sin(ang) * len);
      g.addColorStop(0, 'rgba(255,236,172,0.42)');
      g.addColorStop(0.28, 'rgba(255,214,120,0.20)');
      g.addColorStop(0.7, 'rgba(255,206,110,0.07)');
      g.addColorStop(1, 'rgba(255,206,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill();
      // 光束中线
      const g2 = ctx.createLinearGradient(o.x, o.y, o.x + Math.cos(ang) * len, o.y + Math.sin(ang) * len);
      g2.addColorStop(0, 'rgba(255,246,210,0.28)'); g2.addColorStop(1, 'rgba(255,246,210,0)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + Math.cos(ang - 0.02) * len, o.y + Math.sin(ang - 0.02) * len);
      ctx.lineTo(o.x + Math.cos(ang + 0.02) * len, o.y + Math.sin(ang + 0.02) * len);
      ctx.closePath(); ctx.fill();
    }
    U.glowCircle(ctx, o.x, o.y, 86, '#ffe39a', 0.58);
    ctx.restore();
  }

  NRT.Terrain = {
    HALF, HILL, CAPE, getLayers, drawWater, drawStaticOverWater, drawBridgeOverlay, drawMarketLights, drawLighthouseBeam
  };
})(window.NRT = window.NRT || {});