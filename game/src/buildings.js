// 霓虹河谷小镇 · 建筑与地标美术
// 所有建筑都用 Canvas 2D 画成带正面立面、屋顶、暖窗与招牌的 2.5D 插画；
// 每个可绘制物带 sortY，由渲染器统一做前后遮挡排序。
(function (NRT) {
  'use strict';
  const U = NRT.Utils;
  const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif';

  const EXTRA_BUILDINGS = [
    { id: 'hall', kind: 'hall', x: 1248, y: 802, w: 152, d: 94, h: 90, roof: '#3e7d80', wall: '#f2d5b8', shop: true, sign: '暮光镇公所', seed: 7771 },
    { id: 'farmhouse', kind: 'house', x: 450, y: 1855, w: 150, d: 100, h: 82, roof: '#b85b59', wall: '#f1d4b5', shop: true, sign: '禾婶小院', seed: 4242 },
    { id: 'keeper', kind: 'house', x: 2315, y: 1360, w: 118, d: 86, h: 78, roof: '#b85b59', wall: '#f1d6b8', shop: false, sign: '', seed: 4243 }
  ];

  const STALL_THEMES = [
    { a: '#ff8069', b: '#fff0d2', trim: '#ffd071', glow: '#ffb45c', cloth: '#b3423f' },
    { a: '#e64747', b: '#ffe4a6', trim: '#ffd071', glow: '#ffca68', cloth: '#8e2f3c' },
    { a: '#3b9b98', b: '#fff0d2', trim: '#ffd071', glow: '#ffc26d', cloth: '#28636d' },
    { a: '#3f92b0', b: '#f6ecd4', trim: '#9be8ed', glow: '#7fe7ef', cloth: '#2c5f80' },
    { a: '#e36b9b', b: '#fff0df', trim: '#ffd071', glow: '#ff9fc5', cloth: '#8c3c73' },
    { a: '#7a5aa6', b: '#f4e7d3', trim: '#ffd071', glow: '#d7a1ff', cloth: '#4d366f' },
    { a: '#b56c4c', b: '#f5e3ca', trim: '#ffd071', glow: '#ffb45c', cloth: '#6e423e' },
    { a: '#55a98f', b: '#fff1db', trim: '#ffd071', glow: '#ffcf70', cloth: '#2f6f6c' }
  ];

  function signText(ctx, text, cx, cy, maxW, fs) {
    ctx.save();
    ctx.font = `700 ${fs}px ${FONT}`;
    let size = fs;
    while (ctx.measureText(text).width > maxW && size > 7.5) {
      size -= 0.5;
      ctx.font = `700 ${size}px ${FONT}`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  function drawSignBoard(ctx, text, cx, cy, w, h, bg, fg, fs, border) {
    ctx.save();
    U.roundRect(ctx, cx - w / 2, cy - h / 2, w, h, Math.min(6, h / 2));
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = border || '#ffd071';
    ctx.stroke();
    ctx.fillStyle = fg || '#ffe9b8';
    signText(ctx, text, cx, cy, w - 8, fs || 12);
    ctx.restore();
  }

  function drawGlowOrb(ctx, x, y, r, color, alpha) {
    U.glowCircle(ctx, x, y, r, color, alpha == null ? 0.55 : alpha);
    ctx.fillStyle = '#fff7dd';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.5, r * 0.12), 0, U.TAU);
    ctx.fill();
  }

  // =====================================================================
  // 普通房屋 / 镇公所
  // =====================================================================
  function getHouseSpec(b) {
    if (b._spec) return b._spec;
    const r = U.mulberry32(((b.seed >>> 0) ^ 0x51ed270b) >>> 0);
    const w = b.w, h = b.h;
    const spec = { windows: [], shop: !!b.shop, sign: b.sign || '', kind: b.kind || 'house' };
    if (b.kind === 'hall') {
      spec.door = { x: 0, w: 32, h: 44 };
      spec.windows = [
        { x: -52, y: -58, w: 20, h: 32, lit: true, color: '#ffd686', arch: true, flower: false },
        { x: 52, y: -58, w: 20, h: 32, lit: true, color: '#ffd686', arch: true, flower: false }
      ];
      spec.signY = -h + 14;
      spec.signW = 106;
      spec.awning = false;
      spec.columns = true;
    } else {
      const doorX = b.shop ? w * 0.27 : (r() > 0.5 ? 1 : -1) * (w * 0.2);
      spec.door = { x: doorX, w: 24, h: b.shop ? 37 : 33 };
      const winTop = b.shop ? -51 : -h + 21;
      const winH = b.shop ? 27 : 23;
      const sides = [[-w / 2 + 11, doorX - 18], [doorX + 18, w / 2 - 11]];
      let count = 0;
      for (const side of sides) {
        const a = side[0], z = side[1], room = z - a;
        if (room < 25) continue;
        if (b.shop) {
          const ww = Math.min(44, room - 2);
          if (ww >= 24) {
            const cx = (a + z) / 2;
            spec.windows.push({ x: cx, y: winTop, w: ww, h: winH, lit: r() > 0.1, color: r() > 0.84 ? '#9ee7f1' : '#ffd686', flower: false, shopWin: true });
            count++;
          }
        } else {
          const n = Math.max(1, Math.floor((room + 10) / 40));
          for (let i = 0; i < n; i++) {
            const cx = a + ((i + 0.5) / n) * room;
            if (Math.min(cx - a, z - cx) < 11) continue;
            spec.windows.push({
              x: cx, y: winTop, w: 22, h: winH, lit: r() > 0.22,
              color: r() > 0.86 ? '#a2e8f0' : (r() > 0.9 ? '#ff9ec7' : '#ffd686'),
              flower: r() > 0.62
            });
            count++;
          }
        }
      }
      if (count === 0 && w > 70) spec.windows.push({ x: -w * 0.25, y: -h + 22, w: 20, h: 22, lit: r() > 0.2, color: '#ffd686', flower: false });
      spec.signY = -h + 11;
      spec.signW = Math.min(w - 22, Math.max(62, (b.sign || '').length * 14 + 18));
      spec.awning = !!b.shop;
    }
    spec.doorColor = U.pick(['#5e3d4a', '#4a4a6d', '#6b3f3f', '#3f5b67'], r());
    spec.chimney = r() > 0.45 ? { x: (r() > 0.5 ? 1 : -1) * (w * 0.24), y: -b.d - h + 8 + r() * 14 } : null;
    spec.skylight = r() > 0.55 ? { x: (r() > 0.5 ? 1 : -1) * (w * 0.18), lit: r() > 0.3, color: r() > 0.7 ? '#9ee7f1' : '#ffd686' } : null;
    spec.roofTone = 0.15 + r() * 0.2;
    spec.awningTone = b.seed % 2 === 0 ? ['#ff8069', '#fff0d2'] : ['#4ea9a5', '#fff0d2'];
    spec.loft = r() > 0.5;
    b._spec = spec;
    return spec;
  }

  function drawWindow(ctx, x, y, w, h, lit, color, flower, arch) {
    ctx.save();
    // 窗框
    U.roundRect(ctx, x - w / 2 - 2.5, y - 2.5, w + 5, h + 5, arch ? Math.min(w / 2 + 2, 8) : 3.5);
    ctx.fillStyle = '#3b2e47';
    ctx.fill();
    if (lit) {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#fff2c4');
      g.addColorStop(0.55, color);
      g.addColorStop(1, U.shade(color, -0.18));
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = '#33405e';
    }
    U.roundRect(ctx, x - w / 2, y, w, h, arch ? Math.min(w / 2, 6) : 2);
    ctx.fill();
    // 窗格
    ctx.strokeStyle = lit ? 'rgba(87,52,57,0.55)' : 'rgba(20,24,48,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y + 1); ctx.lineTo(x, y + h - 1);
    ctx.moveTo(x - w / 2 + 1, y + h * 0.48); ctx.lineTo(x + w / 2 - 1, y + h * 0.48);
    ctx.stroke();
    // 窗帘 / 亮芯
    if (lit) {
      ctx.fillStyle = 'rgba(255,250,225,0.46)';
      ctx.beginPath();
      ctx.ellipse(x - w * 0.16, y + h * 0.3, w * 0.18, h * 0.18, -0.4, 0, U.TAU);
      ctx.fill();
    }
    // 窗台
    ctx.fillStyle = '#e8c9a7';
    ctx.fillRect(x - w / 2 - 4, y + h + 2, w + 8, 3.5);
    ctx.fillStyle = 'rgba(36,26,52,0.28)';
    ctx.fillRect(x - w / 2 - 4, y + h + 5.5, w + 8, 1.8);
    if (flower) {
      ctx.fillStyle = '#6e4640';
      ctx.fillRect(x - w / 2 - 2, y + h + 1, w + 4, 5);
      const cols = ['#ff8c7c', '#ffd071', '#ff9ec7', '#93e9bd'];
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = cols[(i + Math.floor(w)) % cols.length];
        ctx.beginPath();
        ctx.arc(x - w / 2 + 3 + i * ((w - 6) / 4), y + h - 0.5, 2.7, 0, U.TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHouseLocal(ctx, b, clock) {
    const spec = getHouseSpec(b);
    const w = b.w, d = b.d, h = b.h;
    const isHall = b.kind === 'hall';

    // 右侧墙体厚度
    ctx.fillStyle = U.shade(b.wall, -0.42);
    ctx.beginPath();
    ctx.moveTo(w / 2, -h);
    ctx.lineTo(w / 2 + 7, -h + 5);
    ctx.lineTo(w / 2 + 7, -3);
    ctx.lineTo(w / 2, 0);
    ctx.closePath();
    ctx.fill();

    // 正面墙体
    const wg = ctx.createLinearGradient(0, -h, 0, 0);
    wg.addColorStop(0, U.shade(b.wall, 0.12));
    wg.addColorStop(0.55, b.wall);
    wg.addColorStop(1, U.shade(b.wall, -0.24));
    ctx.fillStyle = wg;
    ctx.fillRect(-w / 2, -h, w, h);

    // 夕照在墙面上沿留下的暖边
    const rim = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    rim.addColorStop(0, 'rgba(255,206,138,0.35)');
    rim.addColorStop(0.35, 'rgba(255,206,138,0.06)');
    rim.addColorStop(1, 'rgba(46,28,72,0.20)');
    ctx.fillStyle = rim;
    ctx.fillRect(-w / 2, -h, w, h);

    // 墙裙 / 砖纹
    ctx.fillStyle = 'rgba(77,49,62,0.22)';
    ctx.fillRect(-w / 2, -11, w, 11);
    ctx.fillStyle = 'rgba(255,238,210,0.25)';
    ctx.fillRect(-w / 2, -h + 3, w, 2);
    if (!isHall) {
      const r = U.mulberry32((b.seed ^ 0x7a11) >>> 0);
      ctx.strokeStyle = 'rgba(80,50,60,0.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const y = -h + 12 + i * 15 + r() * 4;
        ctx.beginPath();
        ctx.moveTo(-w / 2 + 7 + r() * 20, y);
        ctx.lineTo(w / 2 - 8 - r() * 20, y);
        ctx.stroke();
      }
    }

    // 房门
    const door = spec.door;
    ctx.fillStyle = '#e9c9a5';
    ctx.fillRect(door.x - door.w / 2 - 3, -door.h - 4, door.w + 6, 6);
    U.roundRect(ctx, door.x - door.w / 2, -door.h, door.w, door.h, 3);
    ctx.fillStyle = spec.doorColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,150,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    U.roundRect(ctx, door.x - door.w / 2 + 3, -door.h + 4, door.w - 6, door.h * 0.36, 2);
    ctx.fillStyle = 'rgba(255,209,130,0.82)';
    ctx.fill();
    ctx.fillStyle = '#ffd071';
    ctx.beginPath();
    ctx.arc(door.x + door.w * 0.27, -door.h * 0.42, 1.8, 0, U.TAU);
    ctx.fill();
    // 门口石阶
    ctx.fillStyle = '#d7b492';
    ctx.fillRect(door.x - door.w / 2 - 6, -1, door.w + 12, 4);
    ctx.fillStyle = 'rgba(30,22,52,0.25)';
    ctx.fillRect(door.x - door.w / 2 - 6, 3, door.w + 12, 2);

    // 窗户
    for (const win of spec.windows) {
      drawWindow(ctx, win.x, win.y, win.w, win.h, win.lit, win.color, win.flower, win.arch);
    }

    // 店铺遮阳篷
    if (spec.awning) {
      const wins = spec.windows.filter((x) => x.shopWin);
      if (wins.length) {
        for (const win of wins) {
          const ax = win.x - win.w / 2 - 5, aw = win.w + 10, ay = win.y - 13;
          ctx.save();
          ctx.fillStyle = 'rgba(24,18,48,0.24)';
          U.roundRect(ctx, ax + 2, ay + 4, aw, 15, 3);
          ctx.fill();
          U.roundRect(ctx, ax, ay, aw, 13, 3);
          ctx.fillStyle = spec.awningTone[1];
          ctx.fill();
          ctx.save();
          U.roundRect(ctx, ax, ay, aw, 13, 3);
          ctx.clip();
          const sw = aw / 7;
          for (let i = 0; i < 8; i += 2) {
            ctx.fillStyle = spec.awningTone[0];
            ctx.fillRect(ax + i * sw, ay, sw, 13);
          }
          ctx.fillStyle = 'rgba(255,240,210,0.25)';
          ctx.fillRect(ax, ay, aw, 3);
          ctx.restore();
          for (let i = 0; i < 7; i++) {
            ctx.fillStyle = i % 2 === 0 ? spec.awningTone[0] : spec.awningTone[1];
            ctx.beginPath();
            ctx.arc(ax + sw * (i + 0.5), ay + 13, sw * 0.48, 0, Math.PI);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // 镇公所壁柱
    if (spec.columns) {
      for (const cx of [-22, 22]) {
        ctx.fillStyle = '#f8e7cb';
        ctx.fillRect(cx - 4.5, -h + 6, 9, h - 6);
        ctx.fillStyle = 'rgba(92,61,72,0.25)';
        ctx.fillRect(cx + 2, -h + 6, 2.5, h - 6);
        ctx.fillStyle = '#ffd071';
        ctx.fillRect(cx - 6, -h + 4, 12, 4);
        ctx.fillRect(cx - 6, -5, 12, 5);
      }
    }

    // 店招
    if (spec.sign) {
      const sw = spec.signW || 70;
      const sy = spec.signY;
      const sx = isHall ? 0 : (spec.door.x > 0 ? -w * 0.12 : w * 0.12);
      drawSignBoard(ctx, spec.sign, sx, sy, sw, 19, isHall ? '#284e5c' : '#332341', '#ffe6b4', isHall ? 13 : 11.5, isHall ? '#ffd071' : '#ffb86e');
      if (!isHall) {
        ctx.fillStyle = '#ffcf70';
        ctx.beginPath(); ctx.arc(sx - sw / 2 + 4, sy, 1.5, 0, U.TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + sw / 2 - 4, sy, 1.5, 0, U.TAU); ctx.fill();
      }
    }

    // 屋顶（带瓦楞、屋脊、天窗与烟囱）
    const rx = -w / 2 - 7, ry = -d - h - 5, rw = w + 14, rh = d + 10;
    ctx.save();
    ctx.fillStyle = 'rgba(25,19,50,0.30)';
    U.roundRect(ctx, rx + 3, ry + 5, rw, rh, 5);
    ctx.fill();
    U.roundRect(ctx, rx, ry, rw, rh, 5);
    ctx.fillStyle = b.roof;
    ctx.fill();
    ctx.clip();
    const rg = ctx.createLinearGradient(0, ry, 0, ry + rh);
    rg.addColorStop(0, U.mix(b.roof, '#ffd9a6', 0.34));
    rg.addColorStop(0.42, U.mix(b.roof, '#ffd9a6', 0.08));
    rg.addColorStop(0.56, U.mix(b.roof, '#1c1a3d', 0.08));
    rg.addColorStop(1, U.mix(b.roof, '#1c1a3d', 0.32));
    ctx.fillStyle = rg;
    ctx.fillRect(rx, ry, rw, rh);
    // 暖色受光边
    const hl = ctx.createLinearGradient(rx, 0, rx + rw, 0);
    hl.addColorStop(0, 'rgba(255,206,138,0.30)');
    hl.addColorStop(0.4, 'rgba(255,206,138,0.03)');
    hl.addColorStop(1, 'rgba(22,16,46,0.24)');
    ctx.fillStyle = hl;
    ctx.fillRect(rx, ry, rw, rh);
    // 瓦楞
    ctx.strokeStyle = 'rgba(25,22,48,0.19)';
    ctx.lineWidth = 1.2;
    for (let x = rx + 8; x < rx + rw; x += 12) {
      ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,225,180,0.13)';
    for (let x = rx + 11; x < rx + rw; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); ctx.stroke();
    }
    // 屋脊
    const ridgeY = ry + rh * 0.49;
    ctx.fillStyle = 'rgba(22,18,45,0.26)';
    ctx.fillRect(rx, ridgeY + 2, rw, 4);
    ctx.fillStyle = 'rgba(255,224,176,0.42)';
    ctx.fillRect(rx, ridgeY - 2, rw, 3);
    // 檐口暗边
    ctx.fillStyle = 'rgba(20,15,43,0.34)';
    ctx.fillRect(rx, ry + rh - 3, rw, 4);
    ctx.restore();

    // 屋顶天窗
    if (spec.skylight) {
      const sk = spec.skylight;
      const sx = sk.x - 12, sy = ry + rh * 0.23;
      U.roundRect(ctx, sx - 2, sy - 2, 28, 18, 3);
      ctx.fillStyle = '#2d2942';
      ctx.fill();
      U.roundRect(ctx, sx, sy, 24, 14, 2);
      ctx.fillStyle = sk.lit ? (sk.color === '#9ee7f1' ? '#8fe4ee' : '#ffd686') : '#475677';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath(); ctx.moveTo(sx + 3, sy + 2); ctx.lineTo(sx + 11, sy + 2); ctx.lineTo(sx + 6, sy + 11); ctx.lineTo(sx + 3, sy + 11); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(45,36,62,0.6)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(sx + 12, sy); ctx.lineTo(sx + 12, sy + 14); ctx.stroke();
    }

    // 烟囱
    if (spec.chimney) {
      const c = spec.chimney;
      const cx = c.x, cy = c.y;
      ctx.fillStyle = '#8d5f59';
      ctx.fillRect(cx - 8, cy - 10, 16, 20);
      ctx.fillStyle = '#b77969';
      ctx.fillRect(cx - 10, cy - 13, 20, 6);
      ctx.fillStyle = 'rgba(24,18,45,0.32)';
      ctx.fillRect(cx + 2, cy - 7, 6, 17);
      ctx.fillStyle = '#5a3f48';
      ctx.fillRect(cx - 5, cy - 12, 10, 3);
    }

    // 屋顶小徽记 / 暖光小灯
    if (isHall) {
      ctx.save();
      ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, ry + rh * 0.27, 11, 0, U.TAU); ctx.stroke();
      U.starPath(ctx, 0, ry + rh * 0.27, 8, 3.5, 5); ctx.fillStyle = '#ffd071'; ctx.fill();
      ctx.restore();
    }
  }

  function drawHouseAt(ctx, b, clock) {
    ctx.save();
    ctx.translate(b.x, b.y + b.d / 2);
    drawHouseLocal(ctx, b, clock);
    ctx.restore();
  }

  // =====================================================================
  // 暮光钟楼
  // =====================================================================
  function drawClockTower(ctx, clock) {
    const fx = 1420, fy = 818;
    const w = 108, d = 74, h = 186;
    ctx.save();
    ctx.translate(fx, fy);

    // 底座台阶
    ctx.fillStyle = '#b38f86';
    U.roundRect(ctx, -w / 2 - 14, -5, w + 28, 10, 3); ctx.fill();
    ctx.fillStyle = '#e7c5a5';
    U.roundRect(ctx, -w / 2 - 8, -10, w + 16, 8, 3); ctx.fill();
    ctx.fillStyle = 'rgba(26,20,52,0.25)';
    ctx.fillRect(-w / 2 - 14, 4, w + 28, 2.5);

    // 右侧厚墙
    ctx.fillStyle = '#8d5f6d';
    ctx.beginPath();
    ctx.moveTo(w / 2, -h); ctx.lineTo(w / 2 + 8, -h + 5); ctx.lineTo(w / 2 + 8, -4); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill();

    // 正面砖墙
    let g = ctx.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, '#f1c9a7');
    g.addColorStop(0.5, '#dfa88d');
    g.addColorStop(1, '#bf837d');
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h, w, h);
    let rim = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    rim.addColorStop(0, 'rgba(255,214,150,0.36)');
    rim.addColorStop(0.45, 'rgba(255,214,150,0.04)');
    rim.addColorStop(1, 'rgba(35,22,66,0.25)');
    ctx.fillStyle = rim;
    ctx.fillRect(-w / 2, -h, w, h);

    // 横向砖带与角石
    ctx.strokeStyle = 'rgba(94,58,70,0.22)';
    ctx.lineWidth = 1.2;
    for (let y = -h + 14; y < -10; y += 17) {
      ctx.beginPath(); ctx.moveTo(-w / 2 + 4, y); ctx.lineTo(w / 2 - 4, y); ctx.stroke();
    }
    for (let y = -h + 8; y < -12; y += 34) {
      ctx.fillStyle = '#f5dfc1';
      ctx.fillRect(-w / 2, y, 9, 11);
      ctx.fillRect(w / 2 - 9, y, 9, 11);
    }

    // 拱门
    ctx.fillStyle = '#f7e1c1';
    U.roundRect(ctx, -23, -68, 46, 64, 23); ctx.fill();
    ctx.fillStyle = '#d6ad92';
    U.roundRect(ctx, -19, -64, 38, 60, 19); ctx.fill();
    ctx.fillStyle = '#4b3351';
    U.roundRect(ctx, -15, -59, 30, 55, 15); ctx.fill();
    g = ctx.createLinearGradient(0, -55, 0, -4);
    g.addColorStop(0, '#ffd98b'); g.addColorStop(1, '#df7d5d');
    ctx.fillStyle = g;
    U.roundRect(ctx, -12, -56, 24, 51, 12); ctx.fill();
    ctx.fillStyle = 'rgba(74,42,59,0.55)';
    ctx.fillRect(-1.2, -54, 2.4, 49);
    ctx.fillStyle = '#ffd071';
    ctx.beginPath(); ctx.arc(6, -25, 2, 0, U.TAU); ctx.fill();

    // 两侧长窗
    for (const sx of [-37, 37]) {
      ctx.fillStyle = '#f5dfc1';
      U.roundRect(ctx, sx - 7, -132, 14, 45, 7); ctx.fill();
      g = ctx.createLinearGradient(0, -128, 0, -92);
      g.addColorStop(0, '#fff2c2'); g.addColorStop(1, '#f4a95f');
      ctx.fillStyle = g;
      U.roundRect(ctx, sx - 4.5, -128, 9, 38, 4.5); ctx.fill();
      ctx.strokeStyle = 'rgba(74,45,62,0.55)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(sx - 4.5, -108); ctx.lineTo(sx + 4.5, -108); ctx.stroke();
      ctx.fillStyle = 'rgba(35,22,58,0.25)';
      ctx.fillRect(sx - 9, -136, 18, 4);
      // 壁灯
      drawGlowOrb(ctx, sx, -84, 25, '#ffbe6d', 0.5);
      ctx.fillStyle = '#4d3656'; ctx.fillRect(sx - 1.5, -82, 3, 10);
    }

    // 牌匾
    drawSignBoard(ctx, '暮光钟楼', 0, -88, 82, 21, '#382445', '#ffe6b4', 12.5, '#ffd071');

    // 大钟面
    const cy = -151, R = 37;
    U.glowCircle(ctx, 0, cy, 68, '#ffd071', 0.38);
    ctx.fillStyle = '#4a3556';
    ctx.beginPath(); ctx.arc(0, cy, R + 6, 0, U.TAU); ctx.fill();
    // 钟面刻度外的金边与装饰齿
    ctx.fillStyle = '#ffd071';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * U.TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6), i % 2 === 0 ? 3.6 : 2.4, 0, U.TAU);
      ctx.fill();
    }
    g = ctx.createRadialGradient(-10, cy - 12, 3, 0, cy, R);
    g.addColorStop(0, '#fffbe8'); g.addColorStop(0.65, '#ffe8ad'); g.addColorStop(1, '#f5bd6b');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, cy, R, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#c6844e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, cy, R - 3, 0, U.TAU); ctx.stroke();
    // 刻度
    ctx.strokeStyle = '#5e3d4f';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * U.TAU;
      const r1 = i % 3 === 0 ? R - 13 : R - 9;
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4));
      ctx.lineTo(Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    // 指针 18:42
    const hourA = ((6.7 / 12) * U.TAU) - Math.PI / 2;
    const minA = ((42 / 60) * U.TAU) - Math.PI / 2;
    const secA = (clock * 0.25 % U.TAU) - Math.PI / 2;
    ctx.strokeStyle = '#3a2a49'; ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(Math.cos(hourA) * (R * 0.48), cy + Math.sin(hourA) * (R * 0.48)); ctx.stroke();
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(Math.cos(minA) * (R * 0.72), cy + Math.sin(minA) * (R * 0.72)); ctx.stroke();
    ctx.strokeStyle = '#d65557'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, cy + 4); ctx.lineTo(Math.cos(secA) * (R * 0.78), cy + Math.sin(secA) * (R * 0.78)); ctx.stroke();
    ctx.fillStyle = '#ffd071';
    ctx.beginPath(); ctx.arc(0, cy, 4.5, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#b35d4d';
    ctx.beginPath(); ctx.arc(0, cy, 1.8, 0, U.TAU); ctx.fill();

    // 屋顶与尖顶
    const ry = -d - h - 6, rh = d + 10;
    U.roundRect(ctx, -w / 2 - 8, ry, w + 16, rh, 5);
    ctx.fillStyle = '#3d7779'; ctx.fill();
    ctx.save();
    U.roundRect(ctx, -w / 2 - 8, ry, w + 16, rh, 5); ctx.clip();
    g = ctx.createLinearGradient(0, ry, 0, ry + rh);
    g.addColorStop(0, '#6fae9f'); g.addColorStop(0.5, '#3f7a7c'); g.addColorStop(1, '#274e66');
    ctx.fillStyle = g; ctx.fillRect(-w / 2 - 8, ry, w + 16, rh);
    ctx.strokeStyle = 'rgba(20,36,58,0.25)'; ctx.lineWidth = 1.4;
    for (let x = -w / 2; x <= w / 2; x += 13) { ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,214,150,0.34)'; ctx.fillRect(-w / 2 - 8, ry + rh * 0.48, w + 16, 3);
    ctx.restore();

    // 尖顶（铜绿锥顶）
    const spireBaseY = ry - 2;
    ctx.beginPath();
    ctx.moveTo(-42, spireBaseY);
    ctx.quadraticCurveTo(-18, spireBaseY - 26, 0, spireBaseY - 50);
    ctx.quadraticCurveTo(18, spireBaseY - 26, 42, spireBaseY);
    ctx.closePath();
    g = ctx.createLinearGradient(-40, spireBaseY - 46, 40, spireBaseY);
    g.addColorStop(0, '#9ad0b1'); g.addColorStop(0.45, '#4f8a83'); g.addColorStop(1, '#2b4f65');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,222,160,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, spireBaseY - 48); ctx.lineTo(-34, spireBaseY - 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, spireBaseY - 48); ctx.lineTo(34, spireBaseY - 1); ctx.stroke();
    // 风向标与金球
    ctx.fillStyle = '#ffd071';
    ctx.beginPath(); ctx.arc(0, spireBaseY - 52, 5, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#ffe09a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, spireBaseY - 54); ctx.lineTo(0, spireBaseY - 75); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, spireBaseY - 69); ctx.lineTo(13, spireBaseY - 69); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, spireBaseY - 75); ctx.lineTo(15, spireBaseY - 69); ctx.lineTo(8, spireBaseY - 63); ctx.stroke();

    // 屋檐角旗
    ctx.fillStyle = '#ff8069';
    ctx.beginPath(); ctx.moveTo(-w / 2 - 8, ry + 2); ctx.lineTo(-w / 2 - 34, ry + 10); ctx.lineTo(-w / 2 - 8, ry + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#58e3d2';
    ctx.beginPath(); ctx.moveTo(w / 2 + 8, ry + 2); ctx.lineTo(w / 2 + 34, ry + 10); ctx.lineTo(w / 2 + 8, ry + 18); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // =====================================================================
  // 云杉车站：站房、月台雨棚、蒸汽火车
  // =====================================================================
  function drawStation(ctx, clock) {
    const fx = 860, fy = 783, w = 300, d = 96, h = 118;
    ctx.save();
    ctx.translate(fx, fy);
    // 台阶
    ctx.fillStyle = '#c6a58f';
    U.roundRect(ctx, -84, -6, 168, 12, 3); ctx.fill();
    ctx.fillStyle = '#efd2ad';
    U.roundRect(ctx, -74, -11, 148, 9, 3); ctx.fill();
    ctx.fillStyle = 'rgba(25,20,52,0.25)';
    ctx.fillRect(-84, 6, 168, 3);

    // 侧面厚度
    ctx.fillStyle = '#855a62';
    ctx.beginPath(); ctx.moveTo(w / 2, -h); ctx.lineTo(w / 2 + 8, -h + 5); ctx.lineTo(w / 2 + 8, -4); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill();

    // 墙体
    let g = ctx.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, '#f3cba7'); g.addColorStop(0.55, '#e2ad8c'); g.addColorStop(1, '#bd7d76');
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);
    g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, 'rgba(255,212,144,0.34)'); g.addColorStop(0.45, 'rgba(255,212,144,0.04)'); g.addColorStop(1, 'rgba(36,22,68,0.23)');
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);

    // 砖石基座与壁柱
    ctx.fillStyle = '#947785';
    ctx.fillRect(-w / 2, -17, w, 17);
    ctx.fillStyle = 'rgba(255,236,205,0.22)';
    for (let x = -w / 2 + 12; x < w / 2; x += 36) ctx.fillRect(x, -15, 24, 2);
    for (const px of [-143, -78, 78, 143]) {
      ctx.fillStyle = '#f7dcb8';
      ctx.fillRect(px - 7, -h + 4, 14, h - 12);
      ctx.fillStyle = 'rgba(93,57,67,0.22)';
      ctx.fillRect(px + 2, -h + 4, 5, h - 12);
      ctx.fillStyle = '#ffd071';
      ctx.fillRect(px - 9, -h + 2, 18, 5);
      ctx.fillRect(px - 9, -13, 18, 7);
    }

    // 中央拱门
    ctx.fillStyle = '#f7e3c4';
    U.roundRect(ctx, -37, -88, 74, 84, 37); ctx.fill();
    ctx.fillStyle = '#d6ac94';
    U.roundRect(ctx, -31, -82, 62, 78, 31); ctx.fill();
    g = ctx.createLinearGradient(0, -78, 0, -4);
    g.addColorStop(0, '#ffe6a2'); g.addColorStop(0.55, '#ffb45f'); g.addColorStop(1, '#c86850');
    ctx.fillStyle = g;
    U.roundRect(ctx, -26, -77, 52, 73, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(82,46,58,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -77); ctx.lineTo(0, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, -42); ctx.lineTo(26, -42); ctx.stroke();
    ctx.fillStyle = '#4a3553';
    ctx.fillRect(-2, -40, 4, 12);
    ctx.fillStyle = 'rgba(255,248,224,0.5)';
    ctx.beginPath(); ctx.ellipse(-11, -52, 9, 17, -0.2, 0, U.TAU); ctx.fill();

    // 两侧大拱窗
    for (const wx of [-107, 107]) {
      ctx.fillStyle = '#f7e3c4';
      U.roundRect(ctx, wx - 23, -88, 46, 54, 22); ctx.fill();
      g = ctx.createLinearGradient(0, -82, 0, -40);
      g.addColorStop(0, '#fff3c8'); g.addColorStop(1, '#ffb35f');
      ctx.fillStyle = g;
      U.roundRect(ctx, wx - 18, -83, 36, 44, 17); ctx.fill();
      ctx.strokeStyle = 'rgba(74,44,58,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(wx, -82); ctx.lineTo(wx, -39); ctx.stroke();
      ctx.moveTo(wx - 18, -60); ctx.lineTo(wx + 18, -60); ctx.stroke();
      ctx.fillStyle = 'rgba(35,22,55,0.26)';
      ctx.fillRect(wx - 26, -93, 52, 5);
    }

    // 站名牌
    drawSignBoard(ctx, '云杉车站', 0, -99, 104, 23, '#274d5b', '#fff0ce', 15, '#ffd071');

    // 屋顶
    const rx = -w / 2 - 10, ry = -d - h - 8, rw = w + 20, rh = d + 12;
    U.roundRect(ctx, rx + 3, ry + 5, rw, rh, 5); ctx.fillStyle = 'rgba(22,18,48,0.3)'; ctx.fill();
    U.roundRect(ctx, rx, ry, rw, rh, 5); ctx.fillStyle = '#3b7579'; ctx.fill();
    ctx.save();
    U.roundRect(ctx, rx, ry, rw, rh, 5); ctx.clip();
    g = ctx.createLinearGradient(0, ry, 0, ry + rh);
    g.addColorStop(0, '#78b6a4'); g.addColorStop(0.5, '#448386'); g.addColorStop(1, '#284f68');
    ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = 'rgba(20,38,60,0.22)'; ctx.lineWidth = 1.3;
    for (let x = rx + 10; x < rx + rw; x += 15) { ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,216,152,0.36)'; ctx.fillRect(rx, ry + rh * 0.47, rw, 3.5);
    ctx.fillStyle = 'rgba(24,18,45,0.25)'; ctx.fillRect(rx, ry + rh - 4, rw, 5);
    ctx.restore();

    // 屋顶中央山花与站钟
    ctx.fillStyle = '#2c5a6e';
    ctx.beginPath();
    ctx.moveTo(-66, ry + 4); ctx.lineTo(-60, ry - 32); ctx.lineTo(0, ry - 60); ctx.lineTo(60, ry - 32); ctx.lineTo(66, ry + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-60, ry - 31); ctx.lineTo(0, ry - 59); ctx.lineTo(60, ry - 31); ctx.stroke();
    ctx.fillStyle = '#ffd071';
    ctx.beginPath(); ctx.arc(0, ry - 60, 4, 0, U.TAU); ctx.fill();
    // 站钟
    U.glowCircle(ctx, 0, ry - 24, 38, '#ffd071', 0.42);
    ctx.fillStyle = '#3b2b4f';
    ctx.beginPath(); ctx.arc(0, ry - 24, 21, 0, U.TAU); ctx.fill();
    g = ctx.createRadialGradient(-5, ry - 30, 2, 0, ry - 24, 18);
    g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#f6bf69');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, ry - 24, 17.5, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#4c3347'; ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, ry - 24); ctx.lineTo(5, ry - 34); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, ry - 24); ctx.lineTo(-10, ry - 20); ctx.stroke();
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, ry - 24, 2.6, 0, U.TAU); ctx.fill();

    // 站房两侧挂灯
    drawGlowOrb(ctx, -57, -32, 30, '#ffbe6d', 0.5);
    drawGlowOrb(ctx, 57, -32, 30, '#ffbe6d', 0.5);
    ctx.fillStyle = '#46314f'; ctx.fillRect(-58.5, -30, 3, 14); ctx.fillRect(55.5, -30, 3, 14);

    // 招牌旁小旗
    for (const fx2 of [-130, 130]) {
      ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx2, ry); ctx.lineTo(fx2, ry - 38); ctx.stroke();
      ctx.fillStyle = fx2 < 0 ? '#ff8069' : '#58e3d2';
      ctx.beginPath(); ctx.moveTo(fx2, ry - 38); ctx.lineTo(fx2 + 24, ry - 31); ctx.lineTo(fx2, ry - 23); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawStationPlatform(ctx, clock) {
    const cx = 880, cy = 700;
    ctx.save();
    ctx.translate(cx, cy);
    // 月台雨棚后柱与顶棚
    const pw = 448, pd = 42, ph = 76;
    // 顶棚阴影
    ctx.fillStyle = 'rgba(24,20,52,0.24)';
    U.roundRect(ctx, -pw / 2 + 6, -pd - ph + 4, pw, pd + 8, 6); ctx.fill();
    // 立柱
    for (const px of [-206, -104, 0, 104, 206]) {
      ctx.fillStyle = '#d9b28f'; ctx.fillRect(px - 3, -ph, 6, ph);
      ctx.fillStyle = 'rgba(65,42,60,0.35)'; ctx.fillRect(px + 1.5, -ph, 2, ph);
    }
    // 带条纹的站台雨棚
    U.roundRect(ctx, -pw / 2, -pd - ph - 5, pw, pd + 8, 7);
    ctx.fillStyle = '#f3dfbf'; ctx.fill();
    ctx.save();
    U.roundRect(ctx, -pw / 2, -pd - ph - 5, pw, pd + 8, 7); ctx.clip();
    let g = ctx.createLinearGradient(0, -pd - ph, 0, -ph + 4);
    g.addColorStop(0, '#fff0d0'); g.addColorStop(0.5, '#e8c89e'); g.addColorStop(1, '#b58a77');
    ctx.fillStyle = g; ctx.fillRect(-pw / 2, -pd - ph - 5, pw, pd + 10);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,128,105,0.92)' : 'rgba(255,241,214,0.85)';
      ctx.fillRect(-pw / 2 + i * (pw / 26), -pd - ph - 5, pw / 26 + 0.5, pd + 10);
    }
    ctx.fillStyle = 'rgba(22,18,46,0.22)'; ctx.fillRect(-pw / 2, -ph + 1, pw, 4);
    ctx.fillStyle = 'rgba(255,225,170,0.26)'; ctx.fillRect(-pw / 2, -pd - ph - 1, pw, 4);
    ctx.restore();
    // 雨棚下吊灯
    for (const lx of [-180, -120, -60, 0, 60, 120, 180]) {
      const ly = -ph + 10 + (Math.abs(lx) === 60 ? 4 : 0);
      ctx.fillStyle = '#46314f'; ctx.fillRect(lx - 1, -ph, 2, 10);
      drawGlowOrb(ctx, lx, ly + 3, 22, '#ffbe6d', 0.48);
      ctx.fillStyle = '#ffe3a0';
      ctx.beginPath(); ctx.arc(lx, ly + 3, 3.2, 0, U.TAU); ctx.fill();
    }
    // 月台长椅
    for (const bx of [-150, 150]) {
      ctx.fillStyle = '#6a4844';
      U.roundRect(ctx, bx - 24, -18, 48, 8, 3); ctx.fill();
      ctx.fillStyle = '#ffd071';
      ctx.fillRect(bx - 24, -19, 48, 2.5);
      ctx.fillStyle = '#46314f'; ctx.fillRect(bx - 19, -11, 4, 10); ctx.fillRect(bx + 15, -11, 4, 10);
    }
    ctx.restore();
  }

  function drawTrain(ctx, clock) {
    // 停在站台后方的两节客车 + 一台小蒸汽机车，横向停在铁轨 y=618 上
    const baseY = 640;
    ctx.save();
    ctx.translate(770, baseY);
    // 车底/轮组
    ctx.fillStyle = 'rgba(22,18,46,0.36)';
    U.roundRect(ctx, -326, -8, 660, 11, 5); ctx.fill();
    for (let x = -300; x <= 296; x += 34) {
      ctx.fillStyle = '#2a2940';
      ctx.beginPath(); ctx.arc(x, -5, 6, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#8e7d95'; ctx.beginPath(); ctx.arc(x, -5, 2.2, 0, U.TAU); ctx.fill();
    }
    // 两节客车
    for (const cx of [-250, -108]) {
      // 车身
      let g = ctx.createLinearGradient(0, -50, 0, -4);
      g.addColorStop(0, '#fff0d2'); g.addColorStop(0.55, '#e8c497'); g.addColorStop(1, '#a7746d');
      U.roundRect(ctx, cx - 66, -46, 132, 42, 6); ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = '#c95858'; ctx.fillRect(cx - 66, -17, 132, 7);
      ctx.fillStyle = '#3d7a7c'; ctx.fillRect(cx - 66, -27, 132, 8);
      ctx.fillStyle = 'rgba(255,222,160,0.35)'; ctx.fillRect(cx - 64, -44, 128, 2.5);
      // 车窗
      for (let k = 0; k < 5; k++) {
        const wx = cx - 56 + k * 24;
        U.roundRect(ctx, wx, -38, 16, 14, 4);
        ctx.fillStyle = '#ffe4a4'; ctx.fill();
        ctx.strokeStyle = 'rgba(73,46,55,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(wx + 2, -36, 4, 10);
      }
      // 车门与踏板
      U.roundRect(ctx, cx + 54, -41, 12, 35, 3); ctx.fillStyle = '#5c4358'; ctx.fill();
      ctx.fillStyle = '#ffd071'; ctx.fillRect(cx + 56, -36, 8, 9);
      // 车顶
      U.roundRect(ctx, cx - 69, -58, 138, 17, 6); ctx.fillStyle = '#3e797c'; ctx.fill();
      ctx.fillStyle = 'rgba(255,220,165,0.42)'; ctx.fillRect(cx - 64, -57, 128, 3);
      ctx.fillStyle = 'rgba(22,18,46,0.28)'; ctx.fillRect(cx - 66, -43, 132, 3);
      // 车顶小灯
      drawGlowOrb(ctx, cx - 42, -63, 18, '#ffcf70', 0.5);
      drawGlowOrb(ctx, cx + 42, -63, 18, '#ffcf70', 0.5);
    }
    // 蒸汽机车（位于最右端）
    const lx = 200;
    let g2 = ctx.createLinearGradient(0, -64, 0, -4);
    g2.addColorStop(0, '#4b8e8d'); g2.addColorStop(0.55, '#2d6470'); g2.addColorStop(1, '#1f3b55');
    U.roundRect(ctx, lx - 78, -62, 150, 58, 7); ctx.fillStyle = g2; ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.fillRect(lx - 78, -32, 150, 5);
    // 锅炉前脸
    U.roundRect(ctx, lx + 70, -52, 54, 40, 16); ctx.fillStyle = '#28566a'; ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.fillRect(lx + 84, -53, 6, 42);
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(lx + 111, -32, 5.5, 0, U.TAU); ctx.fill();
    // 车头大灯
    U.glowCircle(ctx, lx + 116, -24, 38, '#ffe09a', 0.58);
    ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.arc(lx + 116, -24, 5, 0, U.TAU); ctx.fill();
    // 驾驶室
    U.roundRect(ctx, lx - 78, -80, 58, 30, 5); ctx.fillStyle = '#356f78'; ctx.fill();
    ctx.fillStyle = '#ffe3a1'; U.roundRect(ctx, lx - 64, -74, 28, 16, 3); ctx.fill();
    // 烟囱与蒸汽
    ctx.fillStyle = '#26324d'; ctx.fillRect(lx + 38, -76, 16, 26);
    ctx.fillStyle = '#ffd071'; ctx.fillRect(lx + 35, -80, 22, 6);
    for (let i = 0; i < 4; i++) {
      const px = lx + 46 + i * 13, py = -92 - i * 12;
      ctx.fillStyle = `rgba(255,232,208,${0.34 - i * 0.06})`;
      ctx.beginPath(); ctx.arc(px, py, 9 + i * 4, 0, U.TAU); ctx.fill();
    }
    // 车顶装饰
    drawGlowOrb(ctx, lx - 48, -83, 24, '#ffcf70', 0.55);
    ctx.resetTransform && null;
    ctx.restore();
  }

  // =====================================================================
  // 金穗农场：谷仓、筒仓、风车
  // =====================================================================
  function drawBarn(ctx, clock) {
    const fx = 470, fy = 1715, w = 190, d = 130, h = 124;
    ctx.save();
    ctx.translate(fx, fy);
    // 台阶/地台
    ctx.fillStyle = 'rgba(28,22,50,0.25)'; ctx.fillRect(-w / 2 - 8, 2, w + 16, 4);
    // 右侧墙
    ctx.fillStyle = '#78373f';
    ctx.beginPath(); ctx.moveTo(w / 2, -h); ctx.lineTo(w / 2 + 8, -h + 5); ctx.lineTo(w / 2 + 8, -4); ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill();
    // 红墙
    let g = ctx.createLinearGradient(0, -h, 0, 0);
    g.addColorStop(0, '#d66c5c'); g.addColorStop(0.55, '#b9514e'); g.addColorStop(1, '#8e3e4a');
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);
    g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, 'rgba(255,206,140,0.30)'); g.addColorStop(0.45, 'rgba(255,206,140,0.02)'); g.addColorStop(1, 'rgba(28,18,55,0.25)');
    ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);
    // 木板纹
    ctx.strokeStyle = 'rgba(75,32,48,0.26)'; ctx.lineWidth = 1.3;
    for (let x = -w / 2 + 12; x < w / 2; x += 15) { ctx.beginPath(); ctx.moveTo(x, -h + 4); ctx.lineTo(x, -3); ctx.stroke(); }
    // 白色包边
    ctx.fillStyle = '#f6e4c8';
    ctx.fillRect(-w / 2, -h + 3, w, 4);
    ctx.fillRect(-w / 2, -5, w, 5);
    ctx.fillRect(-w / 2, -h, 6, h);
    ctx.fillRect(w / 2 - 6, -h, 6, h);
    // 大谷仓门
    ctx.fillStyle = '#f6e4c8'; ctx.fillRect(-40, -84, 80, 81);
    ctx.fillStyle = '#7a3b48'; ctx.fillRect(-35, -79, 70, 77);
    ctx.fillStyle = '#9b4e52'; ctx.fillRect(-35, -79, 34, 77);
    ctx.fillStyle = '#6c3444'; ctx.fillRect(1, -79, 34, 77);
    ctx.strokeStyle = '#f6e4c8'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-33, -77); ctx.lineTo(33, -4); ctx.moveTo(33, -77); ctx.lineTo(-33, -4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,221,150,0.8)'; ctx.fillRect(-1.5, -60, 3, 34);
    // 门缝暖光
    ctx.fillStyle = 'rgba(255,190,100,0.62)'; ctx.fillRect(-1.5, -78, 3, 74);
    // 马灯
    drawGlowOrb(ctx, -49, -66, 26, '#ffbe6d', 0.5);
    drawGlowOrb(ctx, 49, -66, 26, '#ffbe6d', 0.5);
    // 阁楼窗
    ctx.fillStyle = '#f6e4c8'; ctx.fillRect(-19, -114, 38, 26);
    ctx.fillStyle = '#5a3248'; ctx.fillRect(-15, -110, 30, 18);
    ctx.fillStyle = '#e8b961'; ctx.beginPath(); ctx.moveTo(-10, -93); ctx.quadraticCurveTo(0, -110, 10, -93); ctx.closePath(); ctx.fill();
    // 屋顶
    const rx = -w / 2 - 12, ry = -d - h - 8, rw = w + 24, rh = d + 13;
    ctx.fillStyle = 'rgba(22,18,48,0.3)'; U.roundRect(ctx, rx + 4, ry + 6, rw, rh, 6); ctx.fill();
    U.roundRect(ctx, rx, ry, rw, rh, 6); ctx.fillStyle = '#473f64'; ctx.fill();
    ctx.save();
    U.roundRect(ctx, rx, ry, rw, rh, 6); ctx.clip();
    g = ctx.createLinearGradient(0, ry, 0, ry + rh);
    g.addColorStop(0, '#7b709c'); g.addColorStop(0.48, '#4c456b'); g.addColorStop(0.52, '#3d365c'); g.addColorStop(1, '#292548');
    ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = 'rgba(20,18,42,0.26)'; ctx.lineWidth = 1.4;
    for (let x = rx + 10; x < rx + rw; x += 14) { ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,218,160,0.46)'; ctx.fillRect(rx, ry + rh * 0.48, rw, 4);
    ctx.restore();
    // 屋檐白边
    ctx.fillStyle = '#f6e4c8'; ctx.fillRect(rx, ry + rh - 6, rw, 4);
    // 风向鸡
    ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, ry + rh * 0.46); ctx.lineTo(0, ry - 20); ctx.stroke();
    ctx.fillStyle = '#ffd071';
    ctx.beginPath(); ctx.moveTo(-15, ry - 14); ctx.lineTo(13, ry - 14); ctx.lineTo(7, ry - 20); ctx.lineTo(15, ry - 26); ctx.lineTo(-15, ry - 20); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawSilo(ctx, clock) {
    const cx = 598, by = 1628;
    ctx.save();
    ctx.translate(cx, by);
    // 筒身
    let g = ctx.createLinearGradient(-30, 0, 30, 0);
    g.addColorStop(0, '#f8e1bc'); g.addColorStop(0.45, '#e2bd95'); g.addColorStop(1, '#9e7773');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(-28, -118); ctx.lineTo(28, -118); ctx.lineTo(28, 0); ctx.ellipse(0, 0, 28, 9, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    // 金属箍
    for (let y = -100; y < -8; y += 24) {
      ctx.fillStyle = 'rgba(103,63,72,0.36)'; ctx.fillRect(-28, y, 56, 3);
      ctx.fillStyle = 'rgba(255,236,200,0.3)'; ctx.fillRect(-28, y + 3, 56, 1.5);
    }
    ctx.fillStyle = '#6a4b5b'; ctx.fillRect(-28, -8, 56, 8);
    // 小梯子
    ctx.strokeStyle = '#574353'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-13, -4); ctx.lineTo(-13, -112); ctx.moveTo(-3, -4); ctx.lineTo(-3, -112); ctx.stroke();
    for (let y = -14; y > -112; y -= 12) { ctx.beginPath(); ctx.moveTo(-13, y); ctx.lineTo(-3, y); ctx.stroke(); }
    // 顶盖
    ctx.fillStyle = '#3f7b7d';
    ctx.beginPath(); ctx.ellipse(0, -120, 33, 15, 0, 0, U.TAU); ctx.fill();
    g = ctx.createRadialGradient(-10, -128, 2, 0, -120, 34);
    g.addColorStop(0, '#9fd4ba'); g.addColorStop(0.55, '#4d8b89'); g.addColorStop(1, '#2c5b6d');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -125, 32, 17, 0, Math.PI, U.TAU); ctx.fill();
    ctx.fillStyle = '#ffd071';
    ctx.beginPath(); ctx.arc(0, -142, 4, 0, U.TAU); ctx.fill();
    ctx.restore();
  }

  function drawWindmill(ctx, clock) {
    const cx = 345, by = 1824, th = 148;
    ctx.save();
    ctx.translate(cx, by);
    // 塔身
    let g = ctx.createLinearGradient(-36, 0, 36, 0);
    g.addColorStop(0, '#f4dcb8'); g.addColorStop(0.5, '#dcb592'); g.addColorStop(1, '#9e7470');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-23, -th); ctx.lineTo(23, -th); ctx.lineTo(36, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(87,53,62,0.3)';
    for (let y = -th + 24; y < -12; y += 28) ctx.fillRect(-34, y, 68, 3);
    // 门与小窗
    ctx.fillStyle = '#573d4e'; U.roundRect(ctx, -10, -32, 20, 32, 9); ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, -92, 9, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#ffbe6d'; ctx.beginPath(); ctx.arc(0, -92, 6, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#4b3a51'; ctx.fillRect(-11, -95, 22, 2); ctx.fillRect(-2, -104, 4, 22);
    // 塔顶
    ctx.fillStyle = '#3f777a';
    ctx.beginPath(); ctx.moveTo(-28, -th); ctx.lineTo(0, -th - 28); ctx.lineTo(28, -th); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, -th - 29, 4, 0, U.TAU); ctx.fill();

    // 风车叶片：缓慢旋转
    const hubY = -th - 8, R = 86;
    ctx.save();
    ctx.translate(0, hubY);
    ctx.rotate(clock * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 2 + 0.2);
      // 主轴
      ctx.strokeStyle = '#5a3c42'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.stroke();
      // 帆布
      ctx.fillStyle = i % 2 === 0 ? '#fff0d2' : '#ff8a70';
      ctx.strokeStyle = '#6a4448'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(14, 3); ctx.lineTo(R - 6, 3); ctx.lineTo(R - 6, -16); ctx.lineTo(26, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(95,57,65,0.5)'; ctx.lineWidth = 1.2;
      for (let k = 28; k < R - 12; k += 15) { ctx.beginPath(); ctx.moveTo(k, 3); ctx.lineTo(k + 4, -16); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = '#3b2c48'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, U.TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // =====================================================================
  // 河谷观景台：圆亭与黄铜观景镜
  // =====================================================================
  function drawPavilion(ctx, clock) {
    const cx = 2138, by = 678, w = 112, d = 86, h = 86;
    ctx.save();
    ctx.translate(cx, by);
    // 背柱与内部暖光
    U.glowEllipse(ctx, 0, -22, 64, 30, '#ffbe6d', 0.32);
    for (const px of [-46, 46]) {
      ctx.fillStyle = '#5f4755';
      ctx.fillRect(px - 3.5, -h, 7, h);
      ctx.fillStyle = 'rgba(255,208,140,0.45)'; ctx.fillRect(px - 3.5, -h, 2.2, h);
    }
    // 桌子与椅子剪影
    ctx.fillStyle = '#6c4a4e';
    U.roundRect(ctx, -22, -28, 44, 9, 4); ctx.fill();
    ctx.fillStyle = '#4d374b'; ctx.fillRect(-16, -19, 5, 15); ctx.fillRect(11, -19, 5, 15);
    ctx.fillStyle = '#ffcf70'; ctx.beginPath(); ctx.arc(0, -31, 4.2, 0, U.TAU); ctx.fill();
    U.glowCircle(ctx, 0, -31, 28, '#ffcf70', 0.6);
    // 前沿矮栏
    ctx.strokeStyle = '#e8cba8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-48, -24); ctx.lineTo(-16, -24); ctx.moveTo(16, -24); ctx.lineTo(48, -24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-48, -12); ctx.lineTo(48, -12); ctx.stroke();
    // 前柱
    for (const px of [-50, 50]) {
      ctx.fillStyle = '#e9cba6'; ctx.fillRect(px - 4, -h, 8, h);
      ctx.fillStyle = 'rgba(76,48,61,0.34)'; ctx.fillRect(px + 1.5, -h, 2.8, h);
      ctx.fillStyle = '#ffd071'; ctx.fillRect(px - 6, -h, 12, 5); ctx.fillRect(px - 6, -5, 12, 5);
    }
    // 灯笼
    for (const lx of [-34, 34]) {
      ctx.fillStyle = '#4b3650'; ctx.fillRect(lx - 1, -h + 2, 2, 13);
      drawGlowOrb(ctx, lx, -h + 20, 27, '#ffbe6d', 0.58);
      ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(lx, -h + 20, 4, 0, U.TAU); ctx.fill();
    }
    // 六角锥顶（俯视六边形）
    const cy = -h - 44;
    ctx.fillStyle = 'rgba(22,18,48,0.24)';
    ctx.beginPath(); ctx.ellipse(3, cy + 8, 70, 40, 0, 0, U.TAU); ctx.fill();
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * U.TAU + Math.PI / 6;
      pts.push([Math.cos(a) * 70, cy + Math.sin(a) * 42]);
    }
    for (let i = 0; i < 6; i++) {
      const a = pts[i], b = pts[(i + 1) % 6];
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#c25d69' : '#9f4c65';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,211,138,0.46)'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,214,150,0.36)';
    ctx.beginPath(); ctx.ellipse(-18, cy - 16, 26, 12, -0.4, 0, U.TAU); ctx.fill();
    // 宝顶
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, cy, 8, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#fff1c7'; ctx.beginPath(); ctx.arc(-2, cy - 2, 3, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, cy - 7); ctx.lineTo(0, cy - 34); ctx.stroke();
    ctx.fillStyle = '#58e3d2';
    ctx.beginPath(); ctx.moveTo(0, cy - 34); ctx.lineTo(25, cy - 27); ctx.lineTo(0, cy - 19); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawTelescope(ctx, clock) {
    const cx = 2048, by = 684;
    ctx.save();
    ctx.translate(cx, by);
    // 三脚架
    ctx.strokeStyle = '#4a3850'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(-15, 0); ctx.moveTo(0, -36); ctx.lineTo(15, 0); ctx.moveTo(0, -36); ctx.lineTo(1, 2); ctx.stroke();
    // 镜筒（朝右上方的河谷）
    ctx.save();
    ctx.translate(0, -43);
    ctx.rotate(-0.42);
    let g = ctx.createLinearGradient(0, -11, 0, 11);
    g.addColorStop(0, '#ffe29a'); g.addColorStop(0.45, '#d6985e'); g.addColorStop(1, '#8d5b4e');
    U.roundRect(ctx, -30, -11, 78, 22, 8); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = '#4d3552'; ctx.fillRect(8, -12, 8, 24); ctx.fillRect(34, -12, 6, 24);
    ctx.fillStyle = '#ffd071'; ctx.fillRect(-32, -12, 8, 24);
    // 镜口
    ctx.fillStyle = '#3a2b4d'; ctx.beginPath(); ctx.ellipse(48, 0, 7, 11, 0, 0, U.TAU); ctx.fill();
    U.glowEllipse(ctx, 50, 0, 16, 13, '#75e8f2', 0.6);
    ctx.fillStyle = '#b9f4f5'; ctx.beginPath(); ctx.ellipse(48, 0, 4.5, 8, 0, 0, U.TAU); ctx.fill();
    // 目镜
    ctx.fillStyle = '#4d3552'; U.roundRect(ctx, -38, -6, 12, 12, 3); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, -38, 5.5, 0, U.TAU); ctx.fill();
    ctx.restore();
  }

  // =====================================================================
  // 归航灯塔
  // =====================================================================
  const LIGHTHOUSE = { x: 2500, anchorY: 1378, h: 200, topLift: 96 };

  function lighthouseBeamOrigin() {
    return { x: LIGHTHOUSE.x, y: LIGHTHOUSE.anchorY - LIGHTHOUSE.h - 30 };
  }

  function drawLighthouse(ctx, clock) {
    const cx = LIGHTHOUSE.x, fy = LIGHTHOUSE.anchorY, h = LIGHTHOUSE.h;
    const bw = 46, tw = 31;
    ctx.save();
    ctx.translate(cx, fy);
    // 岩石台阶
    ctx.fillStyle = '#a79589'; U.roundRect(ctx, -54, -6, 108, 12, 5); ctx.fill();
    ctx.fillStyle = '#d6bfa6'; U.roundRect(ctx, -45, -12, 90, 9, 4); ctx.fill();
    ctx.fillStyle = 'rgba(25,20,52,0.25)'; ctx.fillRect(-54, 6, 108, 3);

    // 塔身轮廓（下宽上窄的圆柱）
    ctx.beginPath();
    ctx.moveTo(-bw, 0);
    ctx.lineTo(-tw, -h);
    ctx.lineTo(tw, -h);
    ctx.lineTo(bw, 0);
    ctx.ellipse(0, 0, bw, 11, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#f7e4c6';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // 红白环带
    for (let y = -h; y < 8; y += 50) {
      ctx.fillStyle = '#d95e5d';
      ctx.fillRect(-60, y, 120, 27);
      ctx.fillStyle = 'rgba(255,214,160,0.28)';
      ctx.fillRect(-60, y, 120, 4);
    }
    // 圆柱明暗
    let g = ctx.createLinearGradient(-bw, 0, bw, 0);
    g.addColorStop(0, 'rgba(255,224,170,0.42)');
    g.addColorStop(0.3, 'rgba(255,224,170,0.05)');
    g.addColorStop(0.62, 'rgba(40,25,70,0.03)');
    g.addColorStop(1, 'rgba(36,22,70,0.42)');
    ctx.fillStyle = g; ctx.fillRect(-60, -h, 120, h + 12);
    ctx.restore();

    // 底部小门
    ctx.fillStyle = '#f7e4c6'; U.roundRect(ctx, -13, -48, 26, 44, 13); ctx.fill();
    ctx.fillStyle = '#4a3352'; U.roundRect(ctx, -9.5, -44, 19, 41, 9.5); ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.fillRect(-1, -42, 2, 38);
    drawGlowOrb(ctx, -22, -34, 26, '#ffbe6d', 0.5);
    drawGlowOrb(ctx, 22, -34, 26, '#ffbe6d', 0.5);

    // 塔身小窗
    for (const wy of [-96, -144]) {
      U.glowCircle(ctx, 0, wy, 26, '#ffd071', 0.3);
      ctx.fillStyle = '#4a3555'; U.roundRect(ctx, -6, wy - 9, 12, 19, 6); ctx.fill();
      ctx.fillStyle = '#ffe09a'; U.roundRect(ctx, -3.5, wy - 6, 7, 13, 3.5); ctx.fill();
    }

    // 观景回廊
    const gy = -h;
    ctx.fillStyle = '#4a3555';
    U.roundRect(ctx, -41, gy - 7, 82, 11, 5); ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.fillRect(-41, gy - 7, 82, 3);
    ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 1.6;
    for (let x = -38; x <= 38; x += 10) { ctx.beginPath(); ctx.moveTo(x, gy - 23); ctx.lineTo(x, gy - 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-39, gy - 23); ctx.lineTo(39, gy - 23); ctx.stroke();

    // 灯室玻璃
    const ly = gy - 56, lh = 48;
    U.glowCircle(ctx, 0, ly + lh * 0.45, 86, '#ffd071', 0.45);
    ctx.fillStyle = '#3d304d'; ctx.fillRect(-25, ly - 5, 50, 8);
    g = ctx.createLinearGradient(0, ly, 0, ly + lh);
    g.addColorStop(0, '#fffbe4'); g.addColorStop(0.5, '#ffe193'); g.addColorStop(1, '#ffb35c');
    ctx.fillStyle = g; ctx.fillRect(-22, ly + 2, 44, lh);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(-18, ly + 4); ctx.lineTo(-7, ly + 4); ctx.lineTo(-13, ly + 28); ctx.lineTo(-18, ly + 28); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#433050'; ctx.lineWidth = 3;
    for (const x of [-22, -8, 8, 22]) { ctx.beginPath(); ctx.moveTo(x, ly + 2); ctx.lineTo(x, ly + lh + 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-22, ly + lh * 0.5); ctx.lineTo(22, ly + lh * 0.5); ctx.stroke();
    // 灯芯
    U.glowCircle(ctx, 0, ly + lh * 0.5, 34, '#fff2c1', 0.9);
    ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.arc(0, ly + lh * 0.5, 9, 0, U.TAU); ctx.fill();

    // 红色塔顶
    const ry = ly - 4;
    ctx.fillStyle = '#d95e5d';
    ctx.beginPath();
    ctx.moveTo(-28, ry); ctx.quadraticCurveTo(-16, ry - 24, 0, ry - 38);
    ctx.quadraticCurveTo(16, ry - 24, 28, ry); ctx.closePath(); ctx.fill();
    g = ctx.createLinearGradient(-26, ry - 36, 26, ry);
    g.addColorStop(0, 'rgba(255,208,140,0.5)'); g.addColorStop(0.5, 'rgba(255,180,120,0.08)'); g.addColorStop(1, 'rgba(40,24,70,0.3)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-26, ry - 2); ctx.lineTo(26, ry - 2); ctx.stroke();
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, ry - 40, 5, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#ffe29a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, ry - 42); ctx.lineTo(0, ry - 64); ctx.stroke();
    ctx.restore();
  }

  // =====================================================================
  // 河畔集市：摊位、推车、霓虹河谷路牌
  // =====================================================================
  function drawMarketStall(ctx, s, index, clock) {
    const theme = STALL_THEMES[s.theme % STALL_THEMES.length];
    const w = s.w, d = s.d, h = s.h;
    ctx.save();
    ctx.translate(s.x, s.y + d / 2);

    // 立柱（后方）
    ctx.fillStyle = '#6d4f53';
    ctx.fillRect(-w / 2 + 3, -h - d + 4, 4, h + d - 4);
    ctx.fillRect(w / 2 - 7, -h - d + 4, 4, h + d - 4);

    // 柜台
    const g = ctx.createLinearGradient(0, -30, 0, 0);
    g.addColorStop(0, '#fff0d6'); g.addColorStop(1, '#cfa27f');
    U.roundRect(ctx, -w / 2 + 3, -29, w - 6, 29, 5); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = theme.cloth;
    U.roundRect(ctx, -w / 2 + 4, -18, w - 8, 17, 3); ctx.fill();
    ctx.fillStyle = theme.trim;
    ctx.fillRect(-w / 2 + 6, -18, w - 12, 2.2);
    ctx.fillStyle = 'rgba(255,244,214,0.2)';
    for (let x = -w / 2 + 12; x < w / 2 - 4; x += 13) ctx.fillRect(x, -15, 1.5, 12);
    drawSignBoard(ctx, s.name, 0, -9, 62, 13, 'rgba(40,27,56,0.72)', '#ffeac0', 9.6, theme.trim);

    // 摊位货物
    drawStallGoods(ctx, s.theme, theme, clock);

    // 前立柱
    ctx.fillStyle = '#e4c29d';
    ctx.fillRect(-w / 2 + 1, -h, 4.5, h);
    ctx.fillRect(w / 2 - 5.5, -h, 4.5, h);

    // 条纹遮阳篷
    const ay = -h - d, ah = d + 2;
    ctx.fillStyle = 'rgba(23,17,47,0.26)';
    U.roundRect(ctx, -w / 2 - 3, ay + 5, w + 10, ah + 7, 6); ctx.fill();
    U.roundRect(ctx, -w / 2 - 5, ay, w + 10, ah, 6);
    ctx.fillStyle = theme.b; ctx.fill();
    ctx.save();
    U.roundRect(ctx, -w / 2 - 5, ay, w + 10, ah, 6); ctx.clip();
    const stripes = 8, sw = (w + 10) / stripes;
    for (let i = 0; i < stripes; i++) {
      if (i % 2 === 0) { ctx.fillStyle = theme.a; ctx.fillRect(-w / 2 - 5 + i * sw, ay, sw, ah); }
    }
    const ag = ctx.createLinearGradient(0, ay, 0, ay + ah);
    ag.addColorStop(0, 'rgba(255,244,214,0.36)'); ag.addColorStop(0.55, 'rgba(255,244,214,0)'); ag.addColorStop(1, 'rgba(28,18,52,0.26)');
    ctx.fillStyle = ag; ctx.fillRect(-w / 2 - 5, ay, w + 10, ah);
    ctx.fillStyle = 'rgba(255,244,214,0.3)'; ctx.fillRect(-w / 2 - 5, ay, w + 10, 3);
    // 篷布折痕
    ctx.strokeStyle = 'rgba(49,31,58,0.18)'; ctx.lineWidth = 1.2;
    for (let i = 1; i < stripes; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 - 5 + i * sw, ay); ctx.lineTo(-w / 2 - 5 + i * sw, ay + ah); ctx.stroke(); }
    ctx.restore();
    // 扇贝形垂边
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? theme.a : theme.b;
      ctx.beginPath(); ctx.arc(-w / 2 - 5 + sw * (i + 0.5), ay + ah, sw * 0.5, 0, Math.PI); ctx.fill();
    }
    ctx.strokeStyle = theme.trim; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-w / 2 - 3, ay + ah); ctx.lineTo(w / 2 + 3, ay + ah); ctx.stroke();

    // 篷沿小灯
    for (const lx of [-w / 2 + 8, w / 2 - 8]) {
      drawGlowOrb(ctx, lx, ay + ah + 6, 24, theme.glow, 0.56);
      ctx.fillStyle = '#ffe6a6'; ctx.beginPath(); ctx.arc(lx, ay + ah + 6, 3.2, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawStallGoods(ctx, themeIdx, theme, clock) {
    const y0 = -29;
    if (themeIdx === 0) {
      // 鲜果摊：三只木箱
      const cols = [['#ffb347', '#ff8547', '#ffd65c'], ['#ff7068', '#e54f55', '#ff9a86'], ['#9ad677', '#6fbf72', '#d7ee8a']];
      for (let c = 0; c < 3; c++) {
        const bx = -30 + c * 23;
        ctx.fillStyle = '#8a5d48'; U.roundRect(ctx, bx - 10, y0 - 13, 20, 14, 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,224,176,0.25)'; ctx.fillRect(bx - 10, y0 - 13, 20, 2);
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = cols[c][k % 3];
          ctx.beginPath(); ctx.arc(bx - 6 + (k % 2) * 9 + (k > 1 ? 1 : 0), y0 - 15 - (k > 1 ? 5 : 0), 4.2, 0, U.TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,248,220,0.5)'; ctx.beginPath(); ctx.arc(bx - 7.3 + (k % 2) * 9, y0 - 16.3 - (k > 1 ? 5 : 0), 1.2, 0, U.TAU); ctx.fill();
        }
      }
    } else if (themeIdx === 1) {
      // 灯笼铺：三只悬挂的纸灯笼
      const lxs = [-26, 0, 26], ys = [-70, -64, -70], cols = ['#ff6f61', '#ffce63', '#ff8e74'];
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = '#d6b184'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(lxs[i], -92); ctx.lineTo(lxs[i], ys[i] - 11); ctx.stroke();
        const sway = Math.sin(clock * 1.5 + i * 1.7) * 1.6;
        U.glowCircle(ctx, lxs[i] + sway, ys[i], 27, theme.glow, 0.56);
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.ellipse(lxs[i] + sway, ys[i], 9.5, 12, 0, 0, U.TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,238,184,0.65)';
        ctx.beginPath(); ctx.ellipse(lxs[i] + sway - 2.5, ys[i] - 2, 3.6, 6.5, -0.2, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#ffd071'; ctx.fillRect(lxs[i] + sway - 4.5, ys[i] - 13, 9, 3.2); ctx.fillRect(lxs[i] + sway - 4.5, ys[i] + 10, 9, 3.2);
        ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(lxs[i] + sway, ys[i] + 13); ctx.lineTo(lxs[i] + sway, ys[i] + 21); ctx.stroke();
      }
      // 柜台上的小灯笼
      ctx.fillStyle = '#ff7967'; ctx.beginPath(); ctx.ellipse(28, y0 - 8, 6, 8, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#ffd071'; ctx.fillRect(24.5, y0 - 17, 7, 2.5);
    } else if (themeIdx === 2) {
      // 面包坊：法棍、圆面包与纸袋
      ctx.fillStyle = '#c99a6e'; U.roundRect(ctx, -34, y0 - 12, 68, 12, 3); ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(-22 + i * 20, y0 - 16);
        ctx.rotate(-0.25 + i * 0.22);
        ctx.fillStyle = ['#eab06a', '#f2c077', '#d99955'][i];
        U.roundRect(ctx, -12, -5, 24, 9, 4.5); ctx.fill();
        ctx.strokeStyle = 'rgba(120,70,48,0.55)'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(-5, -3); ctx.lineTo(-1, 3); ctx.moveTo(2, -3); ctx.lineTo(6, 3); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#fff0d2'; U.roundRect(ctx, -6, y0 - 24, 14, 18, 2); ctx.fill();
      ctx.fillStyle = '#ff9f76'; ctx.beginPath(); ctx.arc(4, y0 - 26, 5, 0, U.TAU); ctx.fill();
    } else if (themeIdx === 3) {
      // 河鲜摊：碎冰上的两条鱼
      ctx.fillStyle = '#d5eef0'; U.roundRect(ctx, -36, y0 - 11, 72, 11, 4); ctx.fill();
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.translate(-16 + i * 30, y0 - 13);
        ctx.rotate(i === 0 ? -0.12 : 0.1);
        ctx.fillStyle = i === 0 ? '#7fbdd0' : '#e98c7b';
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 5.5, 0, 0, U.TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-17, -5); ctx.lineTo(-17, 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff6df'; ctx.beginPath(); ctx.arc(7, -1.2, 1.5, 0, U.TAU); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.arc(26, y0 - 13, 4.2, 0, U.TAU); ctx.fill();
      ctx.strokeStyle = '#fff6c9'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(26, y0 - 13, 2.4, 0, U.TAU); ctx.stroke();
    } else if (themeIdx === 4) {
      // 花摊
      const bx = [-27, 0, 27];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#5d89a0'; U.roundRect(ctx, bx[i] - 9, y0 - 14, 18, 14, 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,204,0.4)'; ctx.fillRect(bx[i] - 9, y0 - 14, 18, 2);
        const fcols = [['#ff8b7a', '#ffd071'], ['#ffa4cf', '#fff0df'], ['#ffe17a', '#ff9d72']][i];
        for (let k = 0; k < 5; k++) {
          const fx = bx[i] + (k - 2) * 3.6, fy = y0 - 19 - (k % 2) * 3;
          ctx.fillStyle = fcols[k % 2];
          ctx.beginPath(); ctx.arc(fx, fy, 3.4, 0, U.TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,234,0.75)'; ctx.beginPath(); ctx.arc(fx - 0.8, fy - 0.8, 1.3, 0, U.TAU); ctx.fill();
        }
      }
    } else if (themeIdx === 6) {
      // 手作铺：陶罐、星灯玻璃瓶与藤篮
      const jars = [-28, -6, 16, 33];
      for (let i = 0; i < 4; i++) {
        const jx = jars[i], col = ['#e78a6c', '#6fc4c0', '#ffd071', '#c38cd6'][i];
        ctx.fillStyle = col;
        U.roundRect(ctx, jx - 6, y0 - 17 - (i % 2) * 4, 12, 18 + (i % 2) * 4, 4); ctx.fill();
        ctx.fillStyle = '#f8e7cd'; ctx.fillRect(jx - 5, y0 - 20 - (i % 2) * 4, 10, 3.5);
        ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.fillRect(jx - 3.5, y0 - 14, 2, 9);
      }
      U.starPath(ctx, 26, y0 - 18, 4, 1.8, 5); ctx.fillStyle = '#fff1a8'; ctx.fill();
    } else {
      // 糖水铺：三只玻璃碗与飘起的热气
      const bx = [-25, 0, 25];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(255,246,226,0.55)';
        U.roundRect(ctx, bx[i] - 9, y0 - 12, 18, 12, 4); ctx.fill();
        ctx.fillStyle = ['#ffb35e', '#ff8ca6', '#8fd7b0'][i];
        ctx.beginPath(); ctx.ellipse(bx[i], y0 - 11, 7, 3.5, 0, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#fff6de';
        ctx.beginPath(); ctx.arc(bx[i] - 3, y0 - 12, 1.9, 0, U.TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(bx[i] + 3, y0 - 12, 1.8, 0, U.TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,238,206,0.5)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(bx[i] - 2, y0 - 20); ctx.quadraticCurveTo(bx[i] - 5, y0 - 25, bx[i] - 1, y0 - 30); ctx.stroke();
      }
    }
  }

  function drawMarketCart(ctx, clock) {
    const c = NRT.WorldData.STALLS ? NRT.WorldData : null;
    const cart = { x: 1450, y: 1575, w: 64, d: 30, h: 46, name: '汽水推车' };
    ctx.save();
    ctx.translate(cart.x, cart.y + cart.d / 2);
    // 轮子与车身
    ctx.fillStyle = '#2f2c44';
    ctx.beginPath(); ctx.arc(-22, -5, 7, 0, U.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(22, -5, 7, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(-22, -5, 2.4, 0, U.TAU); ctx.fill(); ctx.beginPath(); ctx.arc(22, -5, 2.4, 0, U.TAU); ctx.fill();
    let g = ctx.createLinearGradient(0, -30, 0, -2);
    g.addColorStop(0, '#fff0d2'); g.addColorStop(1, '#c89175');
    U.roundRect(ctx, -28, -29, 56, 25, 4); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = '#4fc4b8'; U.roundRect(ctx, -26, -20, 52, 13, 2); ctx.fill();
    drawSignBoard(ctx, '霓虹汽水', 0, -13, 44, 11, 'rgba(38,30,56,0.65)', '#fff0c9', 8.2, '#ffd071');
    // 汽水瓶与小伞
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#ff826c', '#ffd071', '#76dcd3', '#ff9fc5'][i];
      U.roundRect(ctx, -24 + i * 13, -38, 7, 12, 2); ctx.fill();
      ctx.fillStyle = '#fff3d2'; ctx.fillRect(-22.5 + i * 13, -41, 4, 4);
    }
    // 遮阳伞
    ctx.strokeStyle = '#d5af8b'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -74); ctx.stroke();
    const cols = ['#4fc4b8', '#fff0d2'];
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI + i * (Math.PI / 6), a1 = a0 + Math.PI / 6;
      ctx.beginPath(); ctx.moveTo(0, -74); ctx.arc(0, -74, 36, a0, a1); ctx.closePath();
      ctx.fillStyle = cols[i % 2]; ctx.fill();
    }
    ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, -109, 4, 0, U.TAU); ctx.fill();
    drawGlowOrb(ctx, 0, -62, 22, '#ffcf70', 0.46);
    ctx.restore();
  }

  function drawTownSign(ctx, clock) {
    ctx.save();
    ctx.translate(1850, 724);
    // 草坡与底座
    ctx.fillStyle = 'rgba(24,18,48,0.26)';
    ctx.beginPath(); ctx.ellipse(4, 2, 86, 11, 0, 0, U.TAU); ctx.fill();
    for (const px of [-70, 70]) {
      ctx.fillStyle = '#5c4050'; ctx.fillRect(px - 4, -66, 8, 66);
      ctx.fillStyle = '#e9c48f'; ctx.fillRect(px - 4, -66, 2.5, 66);
      ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(px, -70, 5, 0, U.TAU); ctx.fill();
    }
    // 招牌
    const bw = 178, bh = 48, by = -122;
    ctx.fillStyle = 'rgba(20,16,44,0.3)'; U.roundRect(ctx, -bw / 2 + 4, by + 5, bw, bh, 8); ctx.fill();
    U.roundRect(ctx, -bw / 2, by, bw, bh, 8);
    let g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, '#48305f'); g.addColorStop(0.5, '#2e204d'); g.addColorStop(1, '#20183b');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,138,112,0.6)'; ctx.lineWidth = 1.2;
    U.roundRect(ctx, -bw / 2 + 5, by + 5, bw - 10, bh - 10, 5); ctx.stroke();
    // 灯泡
    const bulbCols = ['#ffd071', '#ff8069', '#7fe7ef', '#ff9ec7'];
    for (let i = 0; i < 10; i++) {
      const bx = -bw / 2 + 10 + i * ((bw - 20) / 9);
      for (const yy of [by + 4, by + bh - 4]) {
        const col = bulbCols[(i + (yy === by + 4 ? 0 : 1)) % 4];
        drawGlowOrb(ctx, bx, yy, 11, col, 0.6);
      }
    }
    // 中文标题
    ctx.save();
    ctx.font = `900 27px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tg = ctx.createLinearGradient(0, by + 4, 0, by + bh - 4);
    tg.addColorStop(0, '#fff8de'); tg.addColorStop(0.55, '#ffd071'); tg.addColorStop(1, '#ff9877');
    ctx.fillStyle = tg;
    ctx.shadowColor = 'rgba(255,120,90,0.65)'; ctx.shadowBlur = 10;
    ctx.fillText('霓 虹 河 谷', 0, by + bh / 2 - 4);
    ctx.shadowBlur = 0;
    ctx.font = `700 8.5px ${FONT}`;
    ctx.fillStyle = 'rgba(255,235,200,0.8)';
    ctx.fillText('N E O N   R I V E R   T O W N', 0, by + bh - 10);
    ctx.restore();
    // 顶饰与彩旗
    ctx.fillStyle = '#ffd071'; U.starPath(ctx, 0, by - 8, 10, 4.5, 5); ctx.fill();
    ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-70, by + 4); ctx.quadraticCurveTo(-95, by + 16, -116, by + 8); ctx.stroke();
    ctx.fillStyle = '#ff8069'; ctx.beginPath(); ctx.moveTo(-116, by + 4); ctx.lineTo(-102, by + 9); ctx.lineTo(-118, by + 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#58e3d2'; ctx.beginPath(); ctx.moveTo(116, by + 4); ctx.lineTo(102, by + 9); ctx.lineTo(118, by + 15); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // =====================================================================
  // 可绘制物清单 + 辉光规格
  // =====================================================================
  function buildDrawables(D) {
    const list = [];
    const extra = EXTRA_BUILDINGS.map(function (b) { b._extra = true; return b; });
    for (const b of D.houses.concat(extra)) {
      list.push({
        kind: 'building', x: b.x, y: b.y + b.d / 2, sortY: b.y + b.d / 2, w: b.w, h: b.h + b.d + 30,
        draw: function (ctx) { drawHouseAt(ctx, b); }
      });
    }
    list.push({ kind: 'clockTower', x: 1420, y: 818, sortY: 818, draw: function (ctx, t) { drawClockTower(ctx, t); } });
    list.push({ kind: 'station', x: 860, y: 783, sortY: 783, draw: function (ctx, t) { drawStation(ctx, t); } });
    list.push({ kind: 'stationCanopy', x: 880, y: 700, sortY: 700, draw: function (ctx, t) { drawStationPlatform(ctx, t); } });
    list.push({ kind: 'train', x: 770, y: 640, sortY: 640, draw: function (ctx, t) { drawTrain(ctx, t); } });
    list.push({ kind: 'barn', x: 470, y: 1715, sortY: 1715, draw: function (ctx, t) { drawBarn(ctx, t); } });
    list.push({ kind: 'silo', x: 598, y: 1628, sortY: 1628, draw: function (ctx, t) { drawSilo(ctx, t); } });
    list.push({ kind: 'windmill', x: 345, y: 1824, sortY: 1824, draw: function (ctx, t) { drawWindmill(ctx, t); } });
    list.push({ kind: 'pavilion', x: 2138, y: 678, sortY: 678, draw: function (ctx, t) { drawPavilion(ctx, t); } });
    list.push({ kind: 'telescope', x: 2048, y: 684, sortY: 684, draw: function (ctx, t) { drawTelescope(ctx, t); } });
    list.push({ kind: 'lighthouse', x: 2500, y: 1378, sortY: 1378, draw: function (ctx, t) { drawLighthouse(ctx, t); } });
    D.stalls.forEach(function (s, i) {
      list.push({ kind: 'stall', x: s.x, y: s.y + s.d / 2, sortY: s.y + s.d / 2, draw: function (ctx, t) { drawMarketStall(ctx, s, i, t); } });
    });
    list.push({ kind: 'cart', x: 1450, y: 1590, sortY: 1590, draw: function (ctx, t) { drawMarketCart(ctx, t); } });
    list.push({ kind: 'townSign', x: 1850, y: 724, sortY: 724, draw: function (ctx, t) { drawTownSign(ctx, t); } });
    return list;
  }

  function collectGlowSpecs(D) {
    const specs = [];
    const add = function (x, y, r, color, alpha) { specs.push({ x: x, y: y, r: r, color: color, alpha: alpha }); };
    const extra = EXTRA_BUILDINGS;
    for (const b of D.houses.concat(extra)) {
      const sp = getHouseSpec(b);
      const fy = b.y + b.d / 2;
      for (const w of sp.windows) {
        if (w.lit) add(b.x + w.x, fy + w.y + w.h * 0.5, w.w * 1.65 + 16, w.color, 0.28);
      }
      add(b.x + sp.door.x, fy - 10, 44, '#ffbe6d', 0.22);
      if (sp.sign) add(b.x + (b.kind === 'hall' ? 0 : (sp.door.x > 0 ? -b.w * 0.12 : b.w * 0.12)), fy - b.h + 12, 58, '#ffcf70', 0.22);
      if (b.kind === 'hall') add(b.x, fy - 6, 60, '#ffbe6d', 0.28);
    }
    // 钟楼
    add(1420, 818 - 151, 82, '#ffd071', 0.46);
    add(1420, 818 - 48, 56, '#ffbe6d', 0.36);
    add(1420, 818 - 120, 60, '#ffbe6d', 0.14);
    // 车站
    add(860, 783 - 52, 74, '#ffbe6d', 0.38);
    add(860, 783 - 99, 64, '#ffcf70', 0.24);
    add(700, 733, 58, '#ffcf70', 0.24);
    add(1020, 733, 58, '#ffcf70', 0.24);
    for (const lx of [-180, -120, -60, 0, 60, 120, 180]) add(880 + lx, 700 - 76 + 13, 54, '#ffbe6d', 0.26);
    add(958, 624, 86, '#ffe09a', 0.36);
    add(700, 633, 44, '#ffcf70', 0.24);
    add(612, 633, 44, '#ffcf70', 0.24);
    // 谷仓/风车/农场
    add(470, 1715 - 60, 74, '#ffbe6d', 0.32);
    add(345, 1824 - 168, 44, '#ffd071', 0.2);
    add(598, 1628 - 142, 22, '#ffd071', 0.26);
    // 观景台
    add(2138, 678 - 46, 68, '#ffbe6d', 0.38);
    add(2138, 678 - 104, 58, '#ffcf70', 0.25);
    add(2048, 684 - 52, 34, '#75e8f2', 0.25);
    // 灯塔
    add(2500, LIGHTHOUSE.anchorY - LIGHTHOUSE.h - 30, 118, '#ffd071', 0.42);
    add(2500, LIGHTHOUSE.anchorY - 32, 60, '#ffbe6d', 0.32);
    // 摊位与推车
    D.stalls.forEach(function (s) {
      const th = STALL_THEMES[s.theme % STALL_THEMES.length];
      add(s.x, s.y - 18, 62, th.glow, 0.3);
      add(s.x, s.y - 18, 26, th.glow, 0.25);
    });
    add(1450, 1522, 58, '#ffcf70', 0.3);
    // 霓虹河谷大路牌
    for (let i = 0; i < 10; i++) {
      const bx = 1850 - 89 + 10 + i * ((178 - 20) / 9);
      add(bx, 724 - 122 + 4, 17, ['#ffd071', '#ff8069', '#7fe7ef', '#ff9ec7'][i % 4], 0.5);
      add(bx, 724 - 122 + 48 - 4, 17, ['#ffd071', '#ff8069', '#7fe7ef', '#ff9ec7'][(i + 1) % 4], 0.5);
    }
    return specs;
  }

  NRT.Buildings = {
    EXTRA_BUILDINGS, STALL_THEMES, FONT, LIGHTHOUSE,
    buildDrawables, collectGlowSpecs, getHouseSpec, lighthouseBeamOrigin,
    drawClockTower, drawStation, drawTrain, drawBarn, drawWindmill, drawPavilion, drawLighthouse, drawMarketStall, drawTownSign, signText, drawSignBoard
  };
})(window.NRT = window.NRT || {});