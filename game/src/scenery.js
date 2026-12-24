// 霓虹河谷小镇 · 场景与角色美术
// 树木、路灯、小摆件、行人、主角、车辆与河面小船，全部由 Canvas 2D 程序化绘制。
(function (NRT) {
  'use strict';
  const U = NRT.Utils;
  const FONT = NRT.Buildings.FONT;

  // =====================================================================
  // 树
  // =====================================================================
  function drawTree(ctx, t, types, clock) {
    const st = types[t.type % types.length];
    const s = t.size;
    const r = U.mulberry32((t.seed >>> 0) ^ 0x2f6e2b1);
    ctx.save();
    ctx.translate(t.x, t.y);
    // 树干
    ctx.fillStyle = st.trunk;
    ctx.beginPath();
    ctx.moveTo(-s * 0.075, 0); ctx.lineTo(-s * 0.045, -s * 0.46);
    ctx.lineTo(s * 0.045, -s * 0.46); ctx.lineTo(s * 0.085, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,206,142,0.28)';
    ctx.beginPath(); ctx.moveTo(-s * 0.075, 0); ctx.lineTo(-s * 0.045, -s * 0.46); ctx.lineTo(-s * 0.012, -s * 0.46); ctx.lineTo(-s * 0.03, 0); ctx.closePath(); ctx.fill();
    // 根部小枝
    ctx.strokeStyle = st.trunk; ctx.lineWidth = Math.max(1.6, s * 0.045); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 0.3); ctx.lineTo(s * 0.16, -s * 0.5); ctx.moveTo(0, -s * 0.36); ctx.lineTo(-s * 0.16, -s * 0.52); ctx.stroke();

    if (t.type % types.length === 4) {
      // 松树：三层锥形针叶
      const cx = 0, cy = -s * 0.68;
      const tiers = [
        { y: cy + s * 0.2, w: s * 0.46, h: s * 0.34, col: st.dark },
        { y: cy - s * 0.04, w: s * 0.37, h: s * 0.32, col: st.mid },
        { y: cy - s * 0.25, w: s * 0.27, h: s * 0.3, col: st.light }
      ];
      for (const ti of tiers) {
        ctx.fillStyle = ti.col;
        ctx.beginPath();
        ctx.moveTo(cx, ti.y - ti.h);
        ctx.quadraticCurveTo(cx + ti.w * 0.5, ti.y - ti.h * 0.34, cx + ti.w, ti.y);
        ctx.quadraticCurveTo(cx + ti.w * 0.42, ti.y + ti.h * 0.14, cx, ti.y + ti.h * 0.12);
        ctx.quadraticCurveTo(cx - ti.w * 0.42, ti.y + ti.h * 0.14, cx - ti.w, ti.y);
        ctx.quadraticCurveTo(cx - ti.w * 0.5, ti.y - ti.h * 0.34, cx, ti.y - ti.h);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,220,160,0.26)';
      ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.55); ctx.lineTo(cx - s * 0.16, cy - s * 0.25); ctx.lineTo(cx - s * 0.04, cy - s * 0.3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = st.hi;
      for (let i = 0; i < 5; i++) {
        const bx = cx + (r() - 0.5) * s * 0.38, by = cy - s * 0.16 + r() * s * 0.24;
        ctx.globalAlpha = 0.46; ctx.beginPath(); ctx.arc(bx, by, s * 0.035 + r() * 1.5, 0, U.TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // 阔叶树：多团叶簇叠成蓬松树冠
      const cx = 0, cy = -s * 0.74, R = s * 0.44;
      const blobs = [
        { x: -R * 0.42, y: R * 0.26, r: R * 0.68, col: st.dark },
        { x: R * 0.4, y: R * 0.3, r: R * 0.64, col: st.dark },
        { x: 0, y: R * 0.32, r: R * 0.7, col: st.dark },
        { x: -R * 0.38, y: -R * 0.08, r: R * 0.66, col: st.mid },
        { x: R * 0.34, y: -R * 0.02, r: R * 0.64, col: st.mid },
        { x: 0, y: R * 0.04, r: R * 0.76, col: st.mid },
        { x: -R * 0.24, y: -R * 0.3, r: R * 0.54, col: st.light },
        { x: R * 0.16, y: -R * 0.32, r: R * 0.48, col: st.light },
        { x: R * 0.02, y: -R * 0.06, r: R * 0.52, col: st.light },
        { x: -R * 0.12, y: -R * 0.42, r: R * 0.32, col: st.hi },
        { x: R * 0.24, y: -R * 0.26, r: R * 0.2, col: st.hi }
      ];
      // 轮廓暗边
      for (const b of blobs) {
        ctx.fillStyle = 'rgba(28,22,58,0.28)';
        ctx.beginPath(); ctx.arc(cx + b.x + 2.5, cy + b.y + 3, b.r + 1.8, 0, U.TAU); ctx.fill();
      }
      for (const b of blobs) {
        ctx.fillStyle = b.col;
        ctx.beginPath(); ctx.arc(cx + b.x, cy + b.y, b.r, 0, U.TAU); ctx.fill();
      }
      // 叶簇亮斑
      const hiCols = [st.hi, st.light, st.hi];
      for (let i = 0; i < 9; i++) {
        const a = r() * U.TAU, rr = r() * R * 0.72;
        const bx = cx + Math.cos(a) * rr - R * 0.14, by = cy + Math.sin(a) * rr * 0.72 - R * 0.14;
        ctx.fillStyle = hiCols[i % hiCols.length];
        ctx.globalAlpha = 0.42 + r() * 0.3;
        ctx.beginPath(); ctx.ellipse(bx, by, R * 0.1 + r() * R * 0.12, R * 0.06 + r() * R * 0.08, r() * 2, 0, U.TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 几片飘叶
      if (t.hero) {
        ctx.fillStyle = st.hi;
        for (let i = 0; i < 3; i++) {
          const lx = -R * 0.7 + i * R * 0.6 + Math.sin(clock * 0.9 + i + t.seed) * 3;
          const ly = -s * 0.55 + i * 9 + Math.cos(clock * 1.1 + i) * 3;
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(clock * 0.6 + i); ctx.globalAlpha = 0.7;
          ctx.beginPath(); ctx.ellipse(0, 0, 3.4, 1.8, 0, 0, U.TAU); ctx.fill(); ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  // =====================================================================
  // 路灯 / 集市立杆
  // =====================================================================
  function drawLamp(ctx, l, index) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.fillStyle = 'rgba(28,22,56,0.30)';
    ctx.beginPath(); ctx.ellipse(4, 2, 11, 5, 0, 0, U.TAU); ctx.fill();
    // 灯座
    ctx.fillStyle = '#2e2a47';
    U.roundRect(ctx, -5, -10, 10, 11, 3); ctx.fill();
    ctx.fillStyle = '#ffd071'; ctx.fillRect(-4, -10, 8, 2.4);
    // 灯杆
    ctx.fillStyle = '#302d4b';
    ctx.fillRect(-2.2, -56, 4.4, 48);
    ctx.fillStyle = 'rgba(255,206,140,0.55)'; ctx.fillRect(-2.2, -56, 1.5, 48);
    // 双臂
    ctx.strokeStyle = '#3a3355'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -55); ctx.quadraticCurveTo(-11, -63, -4, -61);
    ctx.moveTo(13, -55); ctx.quadraticCurveTo(11, -63, 4, -61);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,208,140,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12, -56); ctx.quadraticCurveTo(-10, -62.4, -4, -60.4);
    ctx.stroke();
    // 两盏灯
    for (const sx of [-13, 13]) {
      U.glowCircle(ctx, sx, -53, 22, l.kind === 'plaza' ? '#ffcf70' : '#ffd071', 0.55);
      ctx.fillStyle = '#3b3352';
      ctx.beginPath(); ctx.moveTo(sx - 5.5, -58); ctx.lineTo(sx + 5.5, -58); ctx.lineTo(sx + 4, -53); ctx.lineTo(sx - 4, -53); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3c9';
      ctx.beginPath(); ctx.ellipse(sx, -51, 3.4, 4.2, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#ffd071';
      ctx.beginPath(); ctx.arc(sx, -59, 2, 0, U.TAU); ctx.fill();
    }
    // 顶部装饰星
    ctx.fillStyle = '#ffd071';
    U.starPath(ctx, 0, -64, 4.2, 1.8, 4, 0); ctx.fill();
    if (l.kind === 'plaza') {
      ctx.fillStyle = '#ff8069';
      ctx.beginPath(); ctx.moveTo(3, -46); ctx.lineTo(13, -42); ctx.lineTo(3, -38); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawPole(ctx, p, clock) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(28,22,56,0.26)';
    ctx.beginPath(); ctx.ellipse(4, 2, 8, 4, 0, 0, U.TAU); ctx.fill();
    // 木杆
    const g = ctx.createLinearGradient(-3, 0, 3, 0);
    g.addColorStop(0, '#f0c998'); g.addColorStop(0.5, '#a87658'); g.addColorStop(1, '#5e4048');
    ctx.fillStyle = g;
    ctx.fillRect(-2.8, -72, 5.6, 72);
    ctx.fillStyle = '#4a3248'; ctx.fillRect(-4.5, -5, 9, 6);
    // 顶灯
    U.glowCircle(ctx, 0, -78, 28, '#ffd071', 0.5);
    ctx.fillStyle = '#3d2d4e'; ctx.beginPath(); ctx.arc(0, -76, 5, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#fff5d6'; ctx.beginPath(); ctx.arc(0, -78, 4.4, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#ffd071'; U.starPath(ctx, 0, -86, 4.5, 2, 4, 0); ctx.fill();
    // 杆上小彩带
    ctx.strokeStyle = '#ff8d77'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, -52); ctx.quadraticCurveTo(12, -48 + Math.sin(clock * 2 + p.phase), 7, -38); ctx.stroke();
    ctx.restore();
  }

  // =====================================================================
  // 小摆件
  // =====================================================================
  function drawProp(ctx, p, clock) {
    const r = U.mulberry32((p.seed || (p.x * 13 + p.y * 7)) >>> 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    const rot = p.a != null ? p.a : (p.angle != null ? p.angle : 0);
    switch (p.type) {
      case 'crate': {
        ctx.rotate(rot);
        for (let i = 0; i < 2; i++) {
          const ox = i * 15 - 8, oy = i === 0 ? 0 : -12;
          U.roundRect(ctx, ox, oy - 15, 16, 16, 2); ctx.fillStyle = i === 0 ? '#b47e54' : '#d09a68'; ctx.fill();
          ctx.strokeStyle = 'rgba(75,45,44,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ox + 2, oy - 13); ctx.lineTo(ox + 14, oy - 2); ctx.stroke();
          ctx.fillStyle = 'rgba(255,224,174,0.3)'; ctx.fillRect(ox + 2, oy - 15, 12, 2);
        }
        break;
      }
      case 'barrel': {
        ctx.fillStyle = '#8d5d4a'; U.roundRect(ctx, -10, -24, 20, 24, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,218,164,0.3)'; U.roundRect(ctx, -8, -23, 5, 21, 2); ctx.fill();
        ctx.fillStyle = '#39334f'; ctx.fillRect(-10, -19, 20, 3); ctx.fillRect(-10, -9, 20, 3);
        ctx.fillStyle = '#b57d5b'; ctx.beginPath(); ctx.ellipse(0, -24, 10, 4, 0, 0, U.TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(64,38,42,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
        break;
      }
      case 'bench': {
        ctx.rotate(rot);
        ctx.fillStyle = '#5e4147'; ctx.fillRect(-17, -11, 4, 11); ctx.fillRect(13, -11, 4, 11);
        // 靠背
        U.roundRect(ctx, -21, -25, 42, 9, 3); ctx.fillStyle = '#a86949'; ctx.fill();
        ctx.fillStyle = '#ffd071'; ctx.fillRect(-20, -25, 40, 2.2);
        // 坐板
        U.roundRect(ctx, -22, -13, 44, 10, 3); ctx.fillStyle = '#c28458'; ctx.fill();
        ctx.fillStyle = 'rgba(255,224,170,0.36)'; ctx.fillRect(-20, -13, 40, 2.4);
        ctx.strokeStyle = 'rgba(72,42,44,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-21, -8); ctx.lineTo(21, -8); ctx.stroke();
        break;
      }
      case 'planter': {
        U.roundRect(ctx, -15, -13, 30, 13, 4); ctx.fillStyle = '#d3a588'; ctx.fill();
        ctx.fillStyle = 'rgba(70,42,58,0.35)'; ctx.fillRect(-15, -4, 30, 4);
        ctx.fillStyle = '#ffd071'; ctx.fillRect(-15, -13, 30, 2.4);
        // 灌木
        const bush = [[-8, -19, 8], [2, -22, 10], [10, -18, 7], [-1, -15, 8]];
        for (const b of bush) { ctx.fillStyle = '#4f8163'; ctx.beginPath(); ctx.arc(b[0] + 1.5, b[1] + 2, b[2] + 1, 0, U.TAU); ctx.fill(); }
        for (const b of bush) { ctx.fillStyle = b[2] > 8 ? '#6ea173' : '#5c9470'; ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, U.TAU); ctx.fill(); }
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = ['#ff8c78', '#ffd071', '#ffb1cf', '#fff0d0'][i % 4];
          ctx.beginPath(); ctx.arc(-11 + i * 3.6, -21 - (i % 3) * 3, 2.2, 0, U.TAU); ctx.fill();
        }
        break;
      }
      case 'flagpole': {
        ctx.fillStyle = '#3c3352'; ctx.fillRect(-2, -76, 4, 76);
        ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, -77, 3.5, 0, U.TAU); ctx.fill();
        const wave = Math.sin(clock * 2.6 + p.x * 0.01) * 4;
        const col = p.color || (Math.abs(p.x) % 2 > 1 ? '#ff8069' : '#58e3d2');
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(2, -74); ctx.quadraticCurveTo(20, -70 + wave, 38, -64 + wave); ctx.lineTo(36, -48 + wave); ctx.quadraticCurveTo(20, -54 + wave, 2, -56); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,208,0.85)'; ctx.beginPath(); ctx.moveTo(2, -68); ctx.quadraticCurveTo(20, -64 + wave, 36, -58 + wave); ctx.lineTo(36, -54 + wave); ctx.quadraticCurveTo(20, -59 + wave, 2, -62); ctx.closePath(); ctx.fill();
        break;
      }
      case 'luggage': {
        U.roundRect(ctx, -15, -16, 22, 16, 3); ctx.fillStyle = '#4a9a99'; ctx.fill();
        ctx.fillStyle = 'rgba(255,230,190,0.45)'; ctx.fillRect(-15, -15, 22, 2.4);
        ctx.fillStyle = '#ffd071'; ctx.fillRect(-7, -14, 3, 13);
        U.roundRect(ctx, -5, -29, 19, 15, 3); ctx.fillStyle = '#e77a66'; ctx.fill();
        ctx.fillStyle = 'rgba(255,230,190,0.45)'; ctx.fillRect(-5, -28, 19, 2.4);
        ctx.strokeStyle = '#42314d'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(4, -29, 5, Math.PI, 0); ctx.stroke();
        break;
      }
      case 'hay': {
        ctx.rotate(rot);
        U.roundRect(ctx, -17, -21, 34, 21, 6); ctx.fillStyle = '#d9a94e'; ctx.fill();
        ctx.fillStyle = 'rgba(255,228,150,0.5)'; U.roundRect(ctx, -15, -20, 30, 6, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(125,82,46,0.45)'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 4, -18 + (i % 3) * 2); ctx.lineTo(-11 + i * 4, -2); ctx.stroke(); }
        ctx.fillStyle = '#b17b45'; ctx.fillRect(-11, -22, 2.8, 22); ctx.fillRect(8, -22, 2.8, 22);
        ctx.fillStyle = 'rgba(255,226,160,0.6)'; ctx.beginPath(); ctx.ellipse(0, -21, 15, 3.4, 0, 0, U.TAU); ctx.fill();
        break;
      }
      case 'scarecrow': {
        ctx.fillStyle = '#5c4050'; ctx.fillRect(-2.5, -52, 5, 52);
        ctx.fillRect(-20, -43, 40, 4);
        // 外套
        ctx.fillStyle = '#4f7f9e'; U.roundRect(ctx, -14, -44, 28, 25, 5); ctx.fill();
        ctx.fillStyle = '#ffd071'; ctx.fillRect(-14, -42, 28, 3);
        ctx.fillStyle = '#ff8a70'; ctx.beginPath(); ctx.moveTo(-4, -44); ctx.lineTo(4, -44); ctx.lineTo(7, -30); ctx.lineTo(0, -25); ctx.lineTo(-7, -30); ctx.closePath(); ctx.fill();
        // 稻草手
        ctx.strokeStyle = '#e3b65a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-20, -41); ctx.lineTo(-28, -36); ctx.moveTo(-20, -41); ctx.lineTo(-28, -45); ctx.moveTo(20, -41); ctx.lineTo(28, -36); ctx.moveTo(20, -41); ctx.lineTo(28, -45); ctx.stroke();
        // 头与草帽
        ctx.fillStyle = '#e7c59c'; ctx.beginPath(); ctx.arc(0, -53, 8.5, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#3e2d49'; ctx.beginPath(); ctx.arc(-3, -54, 1.3, 0, U.TAU); ctx.arc(3, -54, 1.3, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#d9a94e'; ctx.beginPath(); ctx.ellipse(0, -59, 16, 4.5, 0, 0, U.TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-8, -59); ctx.lineTo(-5, -70); ctx.lineTo(5, -70); ctx.lineTo(8, -59); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff8069'; ctx.fillRect(-7, -63, 14, 2.6);
        break;
      }
      case 'signpost': {
        ctx.fillStyle = '#4a3449'; ctx.fillRect(-3, -56, 6, 56);
        ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, -58, 4, 0, U.TAU); ctx.fill();
        const label = p.label || '河谷步道';
        const bw = Math.max(46, label.length * 11 + 20);
        const boards = [[-43, 1], [-27, -1]];
        for (let i = 0; i < boards.length; i++) {
          const by = boards[i][0], dir = boards[i][1];
          ctx.save(); ctx.translate(0, by);
          ctx.fillStyle = i === 0 ? '#e8c79e' : '#f0d7b2';
          ctx.beginPath();
          ctx.moveTo(-dir * 9, -8); ctx.lineTo(dir * (bw - 20), -8); ctx.lineTo(dir * (bw - 6), 0); ctx.lineTo(dir * (bw - 20), 8); ctx.lineTo(-dir * 9, 8); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(74,48,56,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.fillStyle = '#4c3447';
          NRT.Buildings.signText(ctx, i === 0 ? label : '归航灯塔', dir * (bw - 34) * 0.5 - dir * 2, 0, bw - 30, 9.5);
          ctx.restore();
        }
        break;
      }
      case 'table': {
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(26,20,54,0.25)';
        ctx.beginPath(); ctx.ellipse(3, 5, 22, 9, 0, 0, U.TAU); ctx.fill();
        // 椅子
        for (const cx of [-25, 25]) {
          ctx.fillStyle = '#6d4b4c'; U.roundRect(ctx, cx - 6, -15, 12, 14, 3); ctx.fill();
          ctx.fillStyle = '#e6bd8d'; ctx.fillRect(cx - 6, -16, 12, 3);
        }
        // 桌面
        ctx.fillStyle = '#5a3e4a'; ctx.fillRect(-3, -14, 6, 16);
        ctx.fillStyle = '#f0d6b2'; ctx.beginPath(); ctx.ellipse(0, -17, 20, 10, 0, 0, U.TAU); ctx.fill();
        ctx.strokeStyle = '#b0816a'; ctx.lineWidth = 2; ctx.stroke();
        // 杯子/果盘
        ctx.fillStyle = '#ff8a70'; ctx.beginPath(); ctx.arc(-5, -19, 3.5, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#7fe7ef'; ctx.beginPath(); ctx.arc(5, -17, 3, 0, U.TAU); ctx.fill();
        // 小遮阳伞
        ctx.strokeStyle = '#d5af8b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, -56); ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a0 = Math.PI + i * Math.PI / 6, a1 = a0 + Math.PI / 6;
          ctx.beginPath(); ctx.moveTo(0, -56); ctx.arc(0, -56, 26, a0, a1); ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? '#ff8069' : '#fff0d2'; ctx.fill();
          ctx.strokeStyle = 'rgba(80,50,60,0.25)'; ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(0, -84, 3.4, 0, U.TAU); ctx.fill();
        break;
      }
      default: {
        // 花箱/木桩等兜底
        U.roundRect(ctx, -11, -12, 22, 12, 3); ctx.fillStyle = '#b88360'; ctx.fill();
        ctx.fillStyle = '#6ea173'; ctx.beginPath(); ctx.arc(0, -14, 8, 0, U.TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  // =====================================================================
  // 人物（行人 / 地标 NPC / 玩家共用一套骨架）
  // =====================================================================
  function drawPerson(ctx, x, y, o) {
    // o: {scale, shirt, pants, hair, skin, hat, hasHat, accent, bag, phase, moving, flip, hero, shadow}
    const s = o.scale || 1;
    const ph = o.phase || 0;
    const moving = o.moving !== false;
    const swing = moving ? Math.sin(ph) : 0;
    const swing2 = moving ? Math.sin(ph + Math.PI) : 0;
    const bob = moving ? Math.abs(Math.sin(ph)) * 2.2 : Math.sin(ph * 0.5) * 0.7;
    ctx.save();
    ctx.translate(x, y);
    if (o.shadow !== false) {
      ctx.fillStyle = 'rgba(24,18,52,0.30)';
      ctx.beginPath(); ctx.ellipse(4 * s, 1, 12 * s, 5.2 * s, 0, 0, U.TAU); ctx.fill();
    }
    ctx.scale(s, s);
    if (o.flip) ctx.scale(-1, 1);
    ctx.translate(0, -bob);
    const pants = o.pants || '#3f4167';
    const shirt = o.shirt || '#ff826c';
    const accent = o.accent || '#ffd071';
    const skin = o.skin || '#f6c9a5';
    const hair = o.hair || '#3a2c48';
    // 腿与鞋
    ctx.fillStyle = pants;
    U.roundRect(ctx, -6.5, -15, 5.6, 12 + (moving ? swing * 1.4 : 0), 2.2); ctx.fill();
    U.roundRect(ctx, 1, -15, 5.6, 12 + (moving ? swing2 * 1.4 : 0), 2.2); ctx.fill();
    ctx.fillStyle = '#2d2a45';
    U.roundRect(ctx, -7.5, -4 + (moving ? Math.max(0, swing) * 1.2 : 0), 7.4, 4, 2); ctx.fill();
    U.roundRect(ctx, 0.2, -4 + (moving ? Math.max(0, swing2) * 1.2 : 0), 7.4, 4, 2); ctx.fill();
    // 后臂
    ctx.fillStyle = U.shade(shirt, -0.2);
    U.roundRect(ctx, -11.5, -29 + swing2 * 1.6, 4.6, 13, 2.2); ctx.fill();
    // 背包
    if (o.bag) {
      ctx.fillStyle = o.bag;
      U.roundRect(ctx, -12, -30, 7, 14, 3); ctx.fill();
      ctx.fillStyle = accent; ctx.fillRect(-10.5, -26, 4, 2);
    }
    // 身体
    const g = ctx.createLinearGradient(0, -32, 0, -14);
    g.addColorStop(0, U.shade(shirt, 0.16)); g.addColorStop(0.55, shirt); g.addColorStop(1, U.shade(shirt, -0.24));
    U.roundRect(ctx, -9.5, -32, 19, 19, 6); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(39,27,58,0.42)'; ctx.lineWidth = 1.3; ctx.stroke();
    // 领巾/衣襟
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.moveTo(-5.5, -31); ctx.lineTo(5.5, -31); ctx.lineTo(0, -24.5); ctx.closePath(); ctx.fill();
    // 腰带
    ctx.fillStyle = 'rgba(42,29,61,0.58)'; ctx.fillRect(-9, -17.5, 18, 2.6);
    ctx.fillStyle = accent; ctx.fillRect(-2, -18, 4, 3.4);
    // 前臂
    ctx.fillStyle = shirt;
    U.roundRect(ctx, 6.9, -29 + swing * 1.8, 4.8, 13, 2.2); ctx.fill();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(9.3, -16 + swing * 1.8, 2.5, 0, U.TAU); ctx.fill();
    // 头
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -40.5, 8.2, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(47,30,53,0.45)'; ctx.lineWidth = 1.3; ctx.stroke();
    // 头发
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(0, -41, 8.6, Math.PI * 0.98, Math.PI * 2.04); ctx.quadraticCurveTo(4, -40, 0, -42.2); ctx.quadraticCurveTo(-4, -40, -8.6, -41); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-6.8, -36.5, 2.8, 5.2, 0.25, 0, U.TAU); ctx.fill();
    // 帽子
    if (o.hasHat) {
      ctx.fillStyle = o.hat || '#ff8069';
      ctx.beginPath(); ctx.ellipse(0, -47.5, 12, 3.8, 0, 0, U.TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-7.5, -47.5); ctx.quadraticCurveTo(-7, -56, 0, -56); ctx.quadraticCurveTo(7, -56, 7.5, -47.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,236,198,0.66)'; ctx.fillRect(-7, -50.5, 14, 2.3);
    } else if (o.hero) {
      // 主角的护目镜/发带
      ctx.fillStyle = '#ffd071'; ctx.fillRect(-8.2, -45.2, 16.4, 2.6);
    }
    // 五官
    ctx.fillStyle = '#34263e';
    ctx.beginPath(); ctx.arc(-2.9, -40.3, 1.3, 0, U.TAU); ctx.arc(2.9, -40.3, 1.3, 0, U.TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(-3.3, -40.8, 0.45, 0, U.TAU); ctx.arc(2.5, -40.8, 0.45, 0, U.TAU); ctx.fill();
    ctx.fillStyle = 'rgba(240,126,110,0.42)';
    ctx.beginPath(); ctx.ellipse(-5, -37.4, 1.8, 1.1, 0, 0, U.TAU); ctx.ellipse(5, -37.4, 1.8, 1.1, 0, 0, U.TAU); ctx.fill();
    // 主角暖色描边
    if (o.hero) {
      ctx.strokeStyle = 'rgba(255,216,150,0.75)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, -40.5, 8.8, Math.PI * 0.95, Math.PI * 1.5); ctx.stroke();
    }
    ctx.restore();
  }

  function drawNamedNpc(ctx, npc, clock, opts) {
    const s = 1.08;
    // 脚底光环：可接委托 / 有对白
    ctx.save();
    ctx.translate(npc.x, npc.y + 2);
    const pulse = 0.5 + 0.5 * Math.sin(clock * 2.4 + npc.x);
    const active = opts && opts.active;
    ctx.strokeStyle = active ? `rgba(255,209,113,${0.55 + pulse * 0.35})` : 'rgba(125,232,224,0.42)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 22 + pulse * 2.5, 8.5 + pulse, 0, 0, U.TAU); ctx.stroke();
    if (active) U.glowEllipse(ctx, 0, 0, 34, 14, '#ffcf70', 0.28);
    ctx.restore();
    drawPerson(ctx, npc.x, npc.y, {
      scale: s, shirt: npc.jacket, pants: '#3b3a60', hair: npc.hair, skin: npc.skin,
      accent: npc.accent, hasHat: npc.id === 'laozhou' || npc.id === 'akui' || npc.id === 'heshen',
      hat: npc.accent, phase: clock * 1.6 + npc.x * 0.05, moving: false, flip: Math.cos(npc.facing || 0) < -0.15
    });
    // 头顶小立牌（委托感叹号 / 对白气泡点）
    if (opts && opts.mark) {
      const bx = npc.x, by = npc.y - 68 + Math.sin(clock * 2.2 + npc.x) * 2.5;
      U.glowCircle(ctx, bx, by, 24, active ? '#ffd071' : '#7fe7ef', 0.42);
      ctx.fillStyle = active ? '#ffcf70' : '#f7ecd4';
      ctx.beginPath(); ctx.arc(bx, by, 10.5, 0, U.TAU); ctx.fill();
      ctx.strokeStyle = active ? '#8a4a48' : '#3d5871'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = active ? '#6d3548' : '#37506b';
      if (active) {
        ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('!', bx, by + 0.5);
      } else {
        ctx.beginPath(); ctx.arc(bx - 3.4, by, 1.6, 0, U.TAU); ctx.arc(bx, by, 1.6, 0, U.TAU); ctx.arc(bx + 3.4, by, 1.6, 0, U.TAU); ctx.fill();
      }
    }
  }

  function drawPlayer(ctx, P, clock) {
    const moving = P.moving;
    drawPerson(ctx, P.x, P.y, {
      scale: 1.12, shirt: '#ff7d62', pants: '#3a3d68', hair: '#33263f', skin: '#ffd3b0',
      accent: '#ffd071', hasHat: false, hero: true, bag: '#4a9c9b',
      phase: P.walkPhase, moving: moving, flip: Math.cos(P.facing || P.heading || 0) < -0.2
    });
    // 脚下的柔光金环
    const pulse = 0.5 + 0.5 * Math.sin(clock * 2.6);
    ctx.save();
    ctx.strokeStyle = `rgba(255,214,136,${0.38 + pulse * 0.2})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(P.x, P.y + 2, 18 + pulse * 1.8, 7.2 + pulse * 0.7, 0, 0, U.TAU); ctx.stroke();
    ctx.restore();
  }

  function drawPedestrian(ctx, p, clock) {
    const moving = p.pause <= 0 && (p.speed || 0) > 1;
    drawPerson(ctx, p.x, p.y, {
      scale: p.scale || 0.92, shirt: p.shirt, pants: p.pants, hair: p.hair, skin: p.skin,
      accent: '#ffe4b0', hasHat: p.hasHat, hat: p.hat || '#ffcf70', bag: p.bag,
      phase: p.phase, moving: moving, flip: p.dirSign < 0,
      shadow: true
    });
  }

  // =====================================================================
  // 车辆
  // =====================================================================
  function drawCar(ctx, car, clock, opts) {
    const isP = !!opts.isPlayer;
    const col = car.color || '#ff855c';
    const L = car.type === 'van' ? 84 : 80;
    const Wd = car.type === 'van' ? 40 : 38;
    const hx = L / 2, hy = Wd / 2;
    ctx.save();
    ctx.translate(car.x, car.y);
    // 车影
    ctx.save();
    ctx.rotate(car.heading || 0);
    ctx.fillStyle = 'rgba(22,18,50,0.34)';
    U.roundRect(ctx, -hx + 5, -hy + 5, L, Wd + 1, 12); ctx.fill();
    ctx.restore();
    ctx.rotate(car.heading || 0);
    // 车轮
    ctx.fillStyle = '#25243b';
    for (const wx of [-hx + 17, hx - 17]) {
      for (const wy of [-hy - 1, hy - 5]) U.roundRect(ctx, wx - 8, wy, 16, 6, 3), ctx.fill();
    }
    // 前照灯光束
    if (opts.beams !== false) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const sy of [-11, 11]) {
        const g = ctx.createLinearGradient(hx, sy, hx + 140, sy + sy * 0.8);
        g.addColorStop(0, 'rgba(255,236,178,0.34)'); g.addColorStop(0.5, 'rgba(255,220,150,0.12)'); g.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(hx - 2, sy - 5); ctx.lineTo(hx + 144, sy - 26); ctx.lineTo(hx + 144, sy + 24); ctx.lineTo(hx - 2, sy + 5);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // 车身
    const g = ctx.createLinearGradient(0, -hy, 0, hy);
    g.addColorStop(0, U.shade(col, 0.34)); g.addColorStop(0.38, U.shade(col, 0.1)); g.addColorStop(0.68, col); g.addColorStop(1, U.shade(col, -0.34));
    U.roundRect(ctx, -hx, -hy, L, Wd, 13);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(32,24,54,0.62)'; ctx.lineWidth = 1.8; ctx.stroke();
    // 引擎盖高光
    ctx.fillStyle = 'rgba(255,240,210,0.24)';
    U.roundRect(ctx, -hx + 5, -hy + 3, L - 10, 4.5, 2.5); ctx.fill();
    // 侧面腰线
    ctx.strokeStyle = 'rgba(40,27,56,0.36)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-hx + 5, 0); ctx.lineTo(hx - 5, 0); ctx.stroke();
    // 引擎盖装饰条纹（主角车）
    if (isP) {
      ctx.fillStyle = '#fff0d2';
      ctx.fillRect(hx - 24, -4.2, 20, 8.4);
      ctx.fillStyle = col; ctx.fillRect(hx - 21, -1.4, 14, 2.8);
    } else if (car.type === 'taxi') {
      // 出租车棋盘格
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#2e2a48' : '#fff2d6';
        ctx.fillRect(-hx + 22 + i * 5, -4, 5, 8);
      }
    }
    // 车顶与车窗
    const roofX = car.type === 'van' ? -hx + 14 : -hx + 22;
    const roofW = car.type === 'van' ? L - 26 : L - 46;
    // 挡风玻璃（前）
    ctx.fillStyle = '#2c3c5c';
    U.roundRect(ctx, roofX + roofW - 6, -hy + 3.5, 13, Wd - 7, 4); ctx.fill();
    // 后窗
    U.roundRect(ctx, roofX - 7, -hy + 4.5, 10, Wd - 9, 4); ctx.fill();
    // 车顶
    const rg = ctx.createLinearGradient(0, -hy + 4, 0, hy - 4);
    rg.addColorStop(0, U.shade(col, 0.28)); rg.addColorStop(0.5, U.shade(col, 0.02)); rg.addColorStop(1, U.shade(col, -0.22));
    U.roundRect(ctx, roofX, -hy + 6, roofW, Wd - 12, 8); ctx.fillStyle = rg; ctx.fill();
    ctx.strokeStyle = 'rgba(35,25,56,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
    // 前挡风反光
    ctx.fillStyle = 'rgba(144,220,236,0.5)';
    ctx.beginPath(); ctx.moveTo(roofX + roofW + 2, -hy + 6); ctx.lineTo(roofX + roofW + 5, -hy + 6); ctx.lineTo(roofX + roofW - 1, 0); ctx.lineTo(roofX + roofW - 4, 0); ctx.closePath(); ctx.fill();
    // 车顶细节
    if (car.type === 'taxi') {
      ctx.fillStyle = '#fff0c9'; U.roundRect(ctx, -5, -8, 12, 16, 3); ctx.fill();
      ctx.fillStyle = '#38304f'; ctx.font = `700 6px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TAXI', 1, 0.4);
    } else if (isP) {
      // 车顶星徽与天窗
      ctx.fillStyle = 'rgba(255,244,214,0.88)'; ctx.fillRect(-3, -hy + 8, 6, Wd - 16);
      ctx.fillStyle = '#332a4f'; U.roundRect(ctx, -roofW * 0.28, -9, 18, 18, 5); ctx.fill();
      ctx.fillStyle = '#63cbd0'; U.roundRect(ctx, -roofW * 0.28 + 2, -7, 14, 14, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-roofW * 0.28 + 3, -6, 5, 5);
    } else if (car.type === 'van') {
      ctx.fillStyle = 'rgba(255,246,220,0.28)'; U.roundRect(ctx, -roofW * 0.3, -10, roofW * 0.5, 20, 4); ctx.fill();
    }
    // 后视镜
    ctx.fillStyle = U.shade(col, -0.15);
    U.roundRect(ctx, roofX + roofW + 2, -hy - 3.3, 6, 4, 2); ctx.fill();
    U.roundRect(ctx, roofX + roofW + 2, hy - 0.7, 6, 4, 2); ctx.fill();
    // 前灯与尾灯
    ctx.fillStyle = '#fff4c8';
    U.roundRect(ctx, hx - 5, -hy + 5, 5, 7, 2); ctx.fill();
    U.roundRect(ctx, hx - 5, hy - 12, 5, 7, 2); ctx.fill();
    U.glowCircle(ctx, hx - 1, -hy + 8.5, 12, '#ffdd8a', 0.5);
    U.glowCircle(ctx, hx - 1, hy - 8.5, 12, '#ffdd8a', 0.5);
    ctx.fillStyle = '#ff6d72';
    U.roundRect(ctx, -hx + 1, -hy + 5, 4, 7, 2); ctx.fill();
    U.roundRect(ctx, -hx + 1, hy - 12, 4, 7, 2); ctx.fill();
    // 前后保险杠
    ctx.fillStyle = '#39324f';
    U.roundRect(ctx, hx - 2.5, -hy + 4, 3.5, Wd - 8, 1.6); ctx.fill();
    U.roundRect(ctx, -hx - 1, -hy + 4, 3.5, Wd - 8, 1.6); ctx.fill();
    // 速度带的细碎尾迹
    if (opts.speed && Math.abs(opts.speed) > 90) {
      ctx.strokeStyle = 'rgba(255,236,200,0.24)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const yy = -hy + 7 + i * 7, len = 12 + (i % 2) * 9 + Math.abs(opts.speed) * 0.04;
        ctx.beginPath(); ctx.moveTo(-hx - 8, yy); ctx.lineTo(-hx - 8 - len, yy); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // =====================================================================
  // 河面小船
  // =====================================================================
  const BOATS = [
    { base: 700, range: 170, off: -28, phase: 0.4, color: '#ff8a70', speed: 0.09 },
    { base: 2100, range: 190, off: 20, phase: 2.1, color: '#4fb5b5', speed: 0.075 },
    { base: 2860, range: 110, off: -14, phase: 4.2, color: '#ffd071', speed: 0.11 }
  ];

  function drawBoats(ctx, D, clock) {
    for (let i = 0; i < BOATS.length; i++) {
      const b = BOATS[i];
      const x = b.base + Math.sin(clock * b.speed + b.phase) * b.range;
      const y = D.riverAt(x).y + b.off + Math.cos(clock * b.speed * 2 + b.phase) * 4;
      const ang = Math.sin(clock * b.speed * 2 + b.phase) * 0.08;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      // 水纹
      ctx.strokeStyle = 'rgba(255,238,206,0.28)'; ctx.lineWidth = 1.6;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.ellipse(-14 + k * 11, 4 + k * 2.5, 24 - k * 3, 6 - k * 0.7, 0, 0, Math.PI); ctx.stroke();
      }
      // 船身
      ctx.fillStyle = 'rgba(10,20,44,0.34)';
      ctx.beginPath(); ctx.ellipse(3, 6, 30, 10, 0, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#f3d9b3';
      ctx.beginPath(); ctx.moveTo(-30, -5); ctx.quadraticCurveTo(0, -15, 30, -5); ctx.quadraticCurveTo(18, 11, 0, 9); ctx.quadraticCurveTo(-20, 10, -30, -5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.moveTo(-20, -7); ctx.quadraticCurveTo(0, -12, 20, -7); ctx.quadraticCurveTo(8, 2, 0, 1); ctx.quadraticCurveTo(-10, 2, -20, -7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5a4049'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(-15, -23); ctx.moveTo(7, -7); ctx.lineTo(18, -22); ctx.stroke();
      // 小船棚
      ctx.fillStyle = 'rgba(52,38,72,0.86)';
      ctx.beginPath(); ctx.ellipse(0, -14, 14, 9, 0, Math.PI, U.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, -14, 14, 9, 0, Math.PI, U.TAU); ctx.stroke();
      // 船头灯
      U.glowCircle(ctx, 24, -5, 22, '#ffd071', 0.62);
      ctx.fillStyle = '#fff4d2'; ctx.beginPath(); ctx.arc(24, -5, 3.2, 0, U.TAU); ctx.fill();
      ctx.restore();
    }
  }

  // =====================================================================
  // 可绘制物清单
  // =====================================================================
  function buildDrawables(D) {
    const list = [];
    const types = D.treeTypes;
    D.trees.forEach(function (t) {
      list.push({ kind: 'tree', x: t.x, y: t.y, sortY: t.y, draw: function (ctx, c) { drawTree(ctx, t, types, c); } });
    });
    D.lamps.forEach(function (l, i) {
      list.push({ kind: 'lamp', x: l.x, y: l.y, sortY: l.y, draw: function (ctx) { drawLamp(ctx, l, i); } });
    });
    D.poles.forEach(function (p) {
      list.push({ kind: 'pole', x: p.x, y: p.y, sortY: p.y, draw: function (ctx, c) { drawPole(ctx, p, c); } });
    });
    D.props.forEach(function (p) {
      list.push({ kind: 'prop', x: p.x, y: p.y, sortY: p.y, draw: function (ctx, c) { drawProp(ctx, p, c); } });
    });
    return list;
  }

  NRT.Scenery = {
    buildDrawables, drawTree, drawLamp, drawProp, drawPerson, drawNamedNpc, drawPlayer, drawPedestrian, drawCar, drawBoats
  };
})(window.NRT = window.NRT || {});