// 霓虹河谷小镇 · 渲染器
// 分层：静态底图 → 动态河水 → 小船 → 桥面 → 路线 → 地面标记 → Y 排序实体 → 桥拱/灯串/光柱 → 辉光叠加 → 世界标签 → 夕照与暗角。
(function (NRT) {
  'use strict';
  const U = NRT.Utils;
  const W = NRT.WORLD;
  const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif';

  class Renderer {
    constructor(canvas, D, journey, life) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.D = D; this.journey = journey; this.life = life;
      this.vw = 1280; this.vh = 720; this.dpr = 1;
      this.statics = NRT.Buildings.buildDrawables(D).concat(NRT.Scenery.buildDrawables(D));
      this.layers = NRT.Terrain.getLayers(D);
      this.questIndexByLandmark = {};
      D.quests.forEach(function (q, i) { this.questIndexByLandmark[q.landmarkId] = i; }, this);
      this.canvas.addEventListener('resize', this.resize.bind(this));
      window.addEventListener('resize', this.resize.bind(this));
      this.resize();
    }

    resize() {
      const vw = Math.max(320, window.innerWidth || 1280), vh = Math.max(240, window.innerHeight || 720);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.vw = vw; this.vh = vh; this.dpr = dpr;
      this.canvas.width = Math.round(vw * dpr);
      this.canvas.height = Math.round(vh * dpr);
    }

    worldToScreen(cam, x, y) {
      return { x: (x - cam.x) * cam.zoom + this.vw / 2, y: (y - cam.y) * cam.zoom + this.vh / 2 };
    }

    render(state) {
      const ctx = this.ctx, D = this.D, J = this.journey, life = this.life, cam = state.camera, clock = state.clock;
      const vw = this.vw, vh = this.vh, zoom = cam.zoom;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#17152f'; ctx.fillRect(0, 0, vw, vh);

      const viewW = vw / zoom, viewH = vh / zoom;
      const x0 = cam.x - viewW / 2, x1 = cam.x + viewW / 2, y0 = cam.y - viewH / 2, y1 = cam.y + viewH / 2;

      ctx.save();
      ctx.translate(vw / 2, vh / 2); ctx.scale(zoom, zoom); ctx.translate(-cam.x, -cam.y);

      // 1. 静态底图
      ctx.drawImage(this.layers.base, 0, 0);
      // 2. 动态河面 + 小船
      NRT.Terrain.drawWater(ctx, D, clock);
      NRT.Scenery.drawBoats(ctx, D, clock);
      // 3. 桥面与栈道
      NRT.Terrain.drawStaticOverWater(ctx, D, clock);
      // 4. 金色委托路线
      this.drawRoute(ctx, state);
      // 5. 目标地面光环与光柱底座
      this.drawTargetGround(ctx, state);

      // 6. Y 排序实体
      const list = [];
      for (const s of this.statics) {
        if (s.x > x0 - 270 && s.x < x1 + 270 && s.y > y0 - 120 && s.y < y1 + 380) list.push(s);
      }
      for (const p of life.peds) {
        if (p.x > x0 - 40 && p.x < x1 + 40 && p.y > y0 - 70 && p.y < y1 + 90) {
          list.push({ kind: 'ped', x: p.x, y: p.y, sortY: p.y, ref: p });
        }
      }
      for (const npc of D.namedNpcs) {
        if (npc.x > x0 - 60 && npc.x < x1 + 60 && npc.y > y0 - 100 && npc.y < y1 + 110) {
          list.push({ kind: 'npc', x: npc.x, y: npc.y, sortY: npc.y + 0.5, ref: npc });
        }
      }
      const cars = life.trafficCars();
      for (const c of cars) {
        if (c.x > x0 - 130 && c.x < x1 + 130 && c.y > y0 - 130 && c.y < y1 + 130) {
          list.push({ kind: 'car', x: c.x, y: c.y, sortY: c.y + 15, ref: c });
        }
      }
      // 玩家的小橘（无论是否驾驶都在世界里）
      if (state.car.x > x0 - 140 && state.car.x < x1 + 140 && state.car.y > y0 - 140 && state.car.y < y1 + 140) {
        list.push({ kind: 'car', x: state.car.x, y: state.car.y, sortY: state.car.y + 15, ref: state.car, isPlayer: true });
      }
      if (!state.driving) {
        list.push({ kind: 'player', x: state.player.x, y: state.player.y, sortY: state.player.y, ref: state.player });
      }
      list.sort(function (a, b) { return a.sortY - b.sortY; });
      for (const it of list) {
        if (it.draw) { it.draw(ctx, clock); continue; }
        if (it.kind === 'ped') NRT.Scenery.drawPedestrian(ctx, it.ref, clock);
        else if (it.kind === 'npc') {
          const markActive = J.stage === 0 && it.ref.id === 'akui';
          NRT.Scenery.drawNamedNpc(ctx, it.ref, clock, { active: markActive, mark: markActive });
        } else if (it.kind === 'car') {
          NRT.Scenery.drawCar(ctx, it.ref, clock, { isPlayer: !!it.isPlayer, beams: true, speed: it.isPlayer ? it.ref.speed : it.ref.speedSigned });
        } else if (it.kind === 'player') {
          NRT.Scenery.drawPlayer(ctx, it.ref, clock);
        }
      }

      // 7. 世界空间叠加：桥顶霓虹拱门、集市灯串、灯塔光柱、目标光柱与星标
      NRT.Terrain.drawBridgeOverlay(ctx, D, clock);
      NRT.Terrain.drawMarketLights(ctx, D, clock);
      NRT.Terrain.drawLighthouseBeam(ctx, clock);
      this.drawTargetBeacon(ctx, state);
      // 8. 辉光层叠加
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.86;
      ctx.drawImage(this.layers.glow, 0, 0);
      ctx.restore();
      // 9. 世界空间小标签 / 明信片光点 / 萤火 / 飘叶
      this.drawPostcardSparkles(ctx, state, x0, x1, y0, y1);
      this.drawNpcTags(ctx, state, x0, x1, y0, y1);
      life.drawMotes(ctx, clock, { x: cam.x, y: cam.y, w: viewW, h: viewH });
      this.drawPetals(ctx, state, x0, x1, y0, y1);

      ctx.restore();

      // 10. 屏幕空间：暖色夕照滤镜、暗角、地标浮动标签
      this.drawScreenGrade(ctx, state);
      this.drawLandmarkTags(ctx, state);
      if (state.showFps) this.drawFps(ctx, state);
    }

    drawRoute(ctx, state) {
      const route = this.journey.route;
      if (!route || !route.points || route.points.length < 2) return;
      if (state.hideRoute) return;
      const clock = state.clock;
      const pts = route.points;
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      U.polyPath(ctx, pts, false);
      ctx.strokeStyle = 'rgba(28, 20, 56, 0.56)'; ctx.lineWidth = 23; ctx.stroke();
      U.polyPath(ctx, pts, false);
      ctx.strokeStyle = 'rgba(255, 186, 102, 0.28)'; ctx.lineWidth = 16; ctx.stroke();
      U.polyPath(ctx, pts, false);
      ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 7.2; ctx.shadowColor = '#ffb85c'; ctx.shadowBlur = 16; ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.setLineDash([16, 22]); ctx.lineDashOffset = -clock * 44;
      U.polyPath(ctx, pts, false);
      ctx.strokeStyle = 'rgba(255, 250, 232, 0.92)'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.setLineDash([]);
      // 沿路线游走的光点
      const len = route.length || 1;
      for (let k = 0; k < 4; k++) {
        const d = U.mod(clock * 110 + k * len / 4, len);
        const p = U.pointAtDistance(pts, d, false);
        U.glowCircle(ctx, p.x, p.y, 16, '#fff1c2', 0.7);
        ctx.fillStyle = '#fffbe9';
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, U.TAU); ctx.fill();
      }
      // 终点箭头
      const t = this.journey.target();
      if (t) {
        const last = pts[pts.length - 1], prev = pts[pts.length - 2];
        const ang = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
        ctx.save(); ctx.translate((last[0] + prev[0]) / 2, (last[1] + prev[1]) / 2); ctx.rotate(ang);
        ctx.fillStyle = '#fff0c4'; ctx.strokeStyle = '#4c2d50'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    drawTargetGround(ctx, state) {
      const J = this.journey, t = J.target();
      if (!t || state.hideRoute) return;
      const clock = state.clock, pulse = 0.5 + 0.5 * Math.sin(clock * 2.8), soft = J.stage === 0 ? 0.6 : 1;
      ctx.save();
      ctx.translate(t.x, t.y + 4);
      // 暖光池
      U.glowEllipse(ctx, 0, 0, 72, 32, '#ffbe6a', (0.26 + pulse * 0.1) * soft);
      // 旋转虚线环
      ctx.save();
      ctx.rotate(clock * 0.55);
      ctx.strokeStyle = 'rgba(255, 214, 130, ' + ((0.75 + pulse * 0.2) * (J.stage === 0 ? 0.8 : 1)) + ')';
      ctx.lineWidth = 3.2; ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.ellipse(0, 0, 46 + pulse * 5, 21 + pulse * 2.4, 0, 0, U.TAU); ctx.stroke();
      ctx.restore();
      // 实线内环
      ctx.strokeStyle = 'rgba(255, 247, 222, 0.9)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 0, 25, 11.5, 0, 0, U.TAU); ctx.stroke();
      // 小星点
      for (let i = 0; i < 4; i++) {
        const a = clock * 0.9 + i * Math.PI / 2;
        const px = Math.cos(a) * 38, py = Math.sin(a) * 17;
        ctx.fillStyle = '#ffe9ad';
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, U.TAU); ctx.fill();
      }
      ctx.restore();
    }

    drawTargetBeacon(ctx, state) {
      const J = this.journey, t = J.target();
      if (!t || state.hideRoute) return;
      // 第一站的目标是阿葵本人：由人物标签与光环指引，不再叠加高光柱
      if (J.stage === 0) return;
      const clock = state.clock, pulse = 0.5 + 0.5 * Math.sin(clock * 2.8);
      // 垂直光柱
      const bx = t.x, by = t.y - 4, H = 132;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, by - H, 0, by);
      g.addColorStop(0, 'rgba(255, 214, 130, 0)');
      g.addColorStop(0.35, 'rgba(255, 208, 120, ' + (0.15 + pulse * 0.10) + ')');
      g.addColorStop(0.85, 'rgba(255, 196, 110, ' + (0.26 + pulse * 0.12) + ')');
      g.addColorStop(1, 'rgba(255, 214, 140, ' + (0.09 + pulse * 0.06) + ')');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(bx - 11, by); ctx.lineTo(bx - 4, by - H); ctx.lineTo(bx + 4, by - H); ctx.lineTo(bx + 11, by); ctx.closePath(); ctx.fill();
      ctx.restore();
      // 星标
      ctx.save();
      ctx.translate(bx, by - H + 6 + Math.sin(clock * 2.4) * 4);
      U.glowCircle(ctx, 0, 0, 28, '#ffd071', 0.48);
      ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#5d3348'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
      U.starPath(ctx, 0, 0, 14, 5.8, 5, -Math.PI / 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    drawPostcardSparkles(ctx, state, x0, x1, y0, y1) {
      const J = this.journey, clock = state.clock;
      for (const card of J.cards) {
        if (card.collected) continue;
        if (card.x < x0 - 30 || card.x > x1 + 30 || card.y < y0 - 30 || card.y > y1 + 30) continue;
        const x = card.x, y = card.y - 26 + Math.sin(clock * 2.1 + card.x * 0.02) * 4;
        U.glowCircle(ctx, x, y, 24, '#7fe7ef', 0.45);
        ctx.save();
        ctx.translate(x, y); ctx.rotate(Math.PI / 4 + Math.sin(clock * 1.5 + card.y) * 0.15);
        ctx.fillStyle = '#ffd8ec'; ctx.strokeStyle = '#3a2a56'; ctx.lineWidth = 2;
        ctx.fillRect(-6.5, -6.5, 13, 13); ctx.strokeRect(-6.5, -6.5, 13, 13);
        ctx.fillStyle = '#fff8e6'; ctx.fillRect(-2.4, -2.4, 4.8, 4.8);
        ctx.restore();
        ctx.save();
        ctx.font = `700 10.5px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(20, 15, 44, 0.86)'; ctx.strokeText('明信片', x, y - 17);
        ctx.fillStyle = '#b8f4f4'; ctx.fillText('明信片', x, y - 17);
        ctx.restore();
      }
    }

    drawNpcTags(ctx, state, x0, x1, y0, y1) {
      const J = this.journey, clock = state.clock;
      for (const npc of this.D.namedNpcs) {
        if (npc.x < x0 - 120 || npc.x > x1 + 120 || npc.y < y0 - 160 || npc.y > y1 + 60) continue;
        const active = J.stage === 0 && npc.id === 'akui';
        if (state.camera.zoom < 0.62 && !active) continue;
        const text = npc.name + ' · ' + shortRole(npc.role);
        ctx.save();
        ctx.font = `800 ${active ? 12.5 : 11}px ${FONT}`;
        const tw = ctx.measureText(text).width;
        const w = tw + (active ? 34 : 20), h = active ? 24 : 21;
        const x = npc.x - w / 2, y = npc.y - 96 + Math.sin(clock * 1.8 + npc.x * 0.03) * 1.8;
        ctx.fillStyle = 'rgba(20, 16, 46, 0.86)';
        U.roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
        ctx.strokeStyle = active ? '#ffd071' : 'rgba(255, 228, 180, 0.42)'; ctx.lineWidth = active ? 1.8 : 1.2; ctx.stroke();
        if (active) {
          U.glowCircle(ctx, x + 13, y + h / 2, 13, '#ffd071', 0.5);
          ctx.fillStyle = '#ffd071'; ctx.beginPath(); ctx.arc(x + 13, y + h / 2, 4, 0, U.TAU); ctx.fill();
          ctx.fillStyle = '#fff3da'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(text, x + 21, y + h / 2 + 0.5);
          // 指向小三角
          ctx.fillStyle = 'rgba(20, 16, 46, 0.86)';
          ctx.beginPath(); ctx.moveTo(npc.x - 5, y + h); ctx.lineTo(npc.x + 5, y + h); ctx.lineTo(npc.x, y + h + 6); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = '#ffe9c2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(text, npc.x, y + h / 2 + 0.5);
        }
        ctx.restore();
      }
    }

    drawPetals(ctx, state, x0, x1, y0, y1) {
      const clock = state.clock;
      const cols = ['#ffd0a0', '#ffb0b8', '#ffe2a8', '#f6c9e2'];
      ctx.save();
      for (let i = 0; i < 22; i++) {
        const h1 = U.hash1(i * 7.13 + 1.7), h2 = U.hash1(i * 3.71 + 9.2), h3 = U.hash1(i * 5.19 + 4.4);
        const wx = U.mod(h1 * W.width + clock * (14 + h3 * 16), W.width);
        const wy = 520 + h2 * 1450 + Math.sin(clock * (0.7 + h3) + i) * 26;
        if (wx < x0 - 20 || wx > x1 + 20 || wy < y0 - 20 || wy > y1 + 20) continue;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(clock * (0.6 + h3 * 0.8) + i * 1.3);
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.ellipse(0, 0, 3.8 + h3 * 2.2, 1.7 + h3, 0, 0, U.TAU); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    drawScreenGrade(ctx, state) {
      const vw = this.vw, vh = this.vh;
      // 夕照暖光（左上方）
      let g = ctx.createLinearGradient(0, 0, vw * 0.85, vh);
      g.addColorStop(0, 'rgba(255, 164, 104, 0.13)');
      g.addColorStop(0.45, 'rgba(255, 150, 110, 0.035)');
      g.addColorStop(1, 'rgba(255, 140, 120, 0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
      // 暗角
      const r = Math.hypot(vw, vh) * 0.56;
      const rg = ctx.createRadialGradient(vw * 0.5, vh * 0.47, r * 0.52, vw * 0.5, vh * 0.47, r);
      rg.addColorStop(0, 'rgba(12, 8, 34, 0)');
      rg.addColorStop(0.72, 'rgba(12, 8, 34, 0.10)');
      rg.addColorStop(1, 'rgba(12, 8, 34, 0.46)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, vw, vh);
      // 顶部与底部轻微压暗，让 HUD 更清晰
      g = ctx.createLinearGradient(0, 0, 0, vh);
      g.addColorStop(0, 'rgba(13, 10, 36, 0.24)'); g.addColorStop(0.16, 'rgba(13, 10, 36, 0)');
      g.addColorStop(0.86, 'rgba(13, 10, 36, 0)'); g.addColorStop(1, 'rgba(13, 10, 36, 0.26)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    }

    drawLandmarkTags(ctx, state) {
      const J = this.journey, D = this.D, cam = state.camera, clock = state.clock;
      const activeId = J.activeLandmarkId();
      for (const lm of D.landmarks) {
        const bob = Math.sin(clock * 1.7 + lm.x * 0.013) * 2.5;
        const sp = this.worldToScreen(cam, lm.markerX, lm.markerY + bob);
        if (sp.x < -160 || sp.x > this.vw + 160 || sp.y < -80 || sp.y > this.vh + 80) continue;
        const active = activeId === lm.id && J.stage < J.quests.length && !J.allDone;
        const qi = this.questIndexByLandmark[lm.id];
        const done = qi != null && J.completed[qi];
        const text = lm.name;
        ctx.save();
        const fs = active ? 14 : 12.5;
        ctx.font = `800 ${fs}px ${FONT}`;
        const tw = ctx.measureText(text).width;
        const h = active ? 30 : 25;
        const badgeR = active ? 11 : 9;
        const w = active ? tw + 56 : tw + 36;
        let x = sp.x - w / 2;
        // 靠右边缘的非当前地标（如全景里的灯塔）左移标签，避让右侧小地图/委托卡
        if (!active && lm.id === 'lighthouse' && sp.x + w / 2 > this.vw - 318) x = sp.x + 12 - w;
        if (!active && x < 8) x = 8;
        const y = sp.y - h / 2 - (active ? 4 : 0);
        // 阴影与底
        if (active) {
          ctx.save();
          ctx.shadowColor = 'rgba(255, 178, 96, 0.75)'; ctx.shadowBlur = 18;
          ctx.fillStyle = 'rgba(43, 28, 74, 0.95)';
          U.roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
          ctx.restore();
          U.roundRect(ctx, x, y, w, h, h / 2);
          ctx.fillStyle = 'rgba(43, 28, 74, 0.95)'; ctx.fill();
          ctx.strokeStyle = '#ffd071'; ctx.lineWidth = 2; ctx.stroke();
          // 顶部“当前目标”小签
          ctx.font = `800 10px ${FONT}`;
          const tabW = 62;
          ctx.fillStyle = '#ffd071';
          U.roundRect(ctx, sp.x - tabW / 2, y - 17, tabW, 16, 8); ctx.fill();
          ctx.fillStyle = '#3a2440'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('当前目标', sp.x, y - 9);
        } else {
          ctx.fillStyle = 'rgba(20, 16, 46, 0.84)';
          U.roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
          ctx.strokeStyle = U.rgba(lm.color, 0.78); ctx.lineWidth = 1.4; ctx.stroke();
        }
        // 徽章
        const bx = x + (active ? 17 : 14), by = y + h / 2;
        ctx.fillStyle = '#1a1638'; ctx.beginPath(); ctx.arc(bx, by, badgeR + 1.8, 0, U.TAU); ctx.fill();
        ctx.fillStyle = lm.color; ctx.beginPath(); ctx.arc(bx, by, badgeR, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#2b1c3f'; ctx.font = `900 ${active ? 13 : 11.5}px ${FONT}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(NRT.QUEST_ICONS[lm.id] || lm.icon || lm.name[0], bx, by + 0.5);
        // 名称
        ctx.fillStyle = active ? '#fff6e2' : '#ffeccd';
        ctx.font = `800 ${fs}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(text, x + (active ? 34 : 28), by + 0.5);
        // 完成标记 / 未完成小点
        if (!active) {
          const dx = x + w - 11;
          if (done) {
            ctx.fillStyle = '#7fe7ef'; ctx.beginPath(); ctx.arc(dx, by, 3.3, 0, U.TAU); ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(255, 232, 194, 0.4)'; ctx.beginPath(); ctx.arc(dx, by, 2.4, 0, U.TAU); ctx.fill();
          }
        }
        // 指向地标的细线
        ctx.strokeStyle = active ? 'rgba(255, 209, 113, 0.7)' : 'rgba(255, 226, 178, 0.28)'; ctx.lineWidth = active ? 1.8 : 1.2;
        ctx.beginPath(); ctx.moveTo(sp.x, y + h + 2); ctx.lineTo(sp.x, y + h + (active ? 16 : 11)); ctx.stroke();
        ctx.fillStyle = active ? '#ffd071' : U.rgba(lm.color, 0.8);
        ctx.beginPath(); ctx.arc(sp.x, y + h + (active ? 17 : 12), active ? 2.6 : 1.9, 0, U.TAU); ctx.fill();
        ctx.restore();
      }
    }

    drawFps(ctx, state) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(10, 10, 120, 26);
      ctx.fillStyle = '#9ff'; ctx.font = '14px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('FPS ' + Math.round(state.fps || 0), 18, 23);
      ctx.restore();
    }
  }

  function shortRole(role) {
    const parts = String(role || '').split('·');
    return (parts[parts.length - 1] || role || '').trim();
  }

  NRT.Renderer = Renderer;
})(window.NRT = window.NRT || {});