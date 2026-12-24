// 霓虹河谷小镇 · 活的世界：行人、沿路车辆与萤火微粒
(function (NRT) {
  'use strict';
  const U = NRT.Utils;

  class Life {
    constructor(D) {
      this.D = D;
      // 行人：每条巡逻线若干位，沿折线来回或绕圈
      this.peds = D.pedestrians.map(function (p) {
        return {
          id: p.id, pts: p.loop.pts, closed: p.closed, zone: p.zone, total: p.total || U.polylineLength(p.loop.pts, p.closed),
          dist: p.dist, dir: p.dir, speed: p.speed, pause: p.pause, phase: p.phase, scale: p.scale,
          shirt: p.shirt, pants: p.pants, hat: p.hat, hair: p.hair, skin: p.skin, hasHat: p.hasHat, bag: p.bag,
          x: 0, y: 0, dirSign: 1, facing: 0, moving: false, pauseTimer: (p.id.charCodeAt(p.id.length - 1) % 5) * 0.5
        };
      });
      // 沿公路行驶的车辆：右侧车道偏移，闭环循环 / 开放线路折返
      this.traffic = NRT.WorldData.TRAFFIC_ROUTES.map(function (route) {
        const dense = U.catmullRom(route.pts, 10, !!route.closed);
        const len = U.polylineLength(dense, !!route.closed);
        const cars = route.cars.map(function (c) {
          return {
            dist: c.t * len, speed: c.speed || route.speed || 78, dir: c.dir || 1, color: c.color, type: c.type,
            heading: 0, x: 0, y: 0, signedSpeed: 0, name: c.name || ''
          };
        });
        return { id: route.id, dense: dense, len: len, closed: !!route.closed, cars: cars };
      });
      // 萤火/光尘
      const r = U.mulberry32(0x0f1e2d3c);
      this.motes = [];
      const zones = [
        { x: 1370, y: 1596, rx: 250, ry: 135, n: 16, col: '#ffd98a' },
        { x: 760, y: 1120, rx: 520, ry: 110, n: 14, col: '#fff0b8' },
        { x: 2200, y: 1140, rx: 420, ry: 105, n: 12, col: '#ffd98a' },
        { x: 2085, y: 690, rx: 180, ry: 130, n: 10, col: '#ffd6e4' },
        { x: 500, y: 1760, rx: 260, ry: 150, n: 12, col: '#ffe39a' },
        { x: 2500, y: 1380, rx: 190, ry: 160, n: 12, col: '#fff1b8' }
      ];
      for (const z of zones) {
        for (let i = 0; i < z.n; i++) {
          this.motes.push({
            x: z.x + (r() * 2 - 1) * z.rx, y: z.y + (r() * 2 - 1) * z.ry,
            ox: 0, oy: 0, ph: r() * 6.28, sp: 0.35 + r() * 0.7, rad: 12 + r() * 26, col: z.col, size: 1.4 + r() * 1.8
          });
        }
      }
      this.clock = 0;
      this.update(0.0001, 0);
    }

    update(dt, clock) {
      this.clock = clock;
      // 行人
      for (let i = 0; i < this.peds.length; i++) {
        const p = this.peds[i];
        if (p.pauseTimer > 0) {
          p.pauseTimer -= dt;
          p.moving = false;
        } else {
          p.moving = true;
          p.dist += p.dir * p.speed * dt;
          if (p.closed) {
            p.dist = U.mod(p.dist, p.total);
          } else if (p.dist > p.total) {
            p.dist = p.total; p.dir = -1;
          } else if (p.dist < 0) {
            p.dist = 0; p.dir = 1;
          }
          p.phase += dt * 6.4;
          // 偶尔驻足看风景
          if (Math.sin(clock * 0.27 + p.phase * 0.13 + i * 1.7) > 0.992) p.pauseTimer = 0.9 + (i % 3) * 0.4;
        }
        const pt = U.pointAtDistance(p.pts, p.dist, p.closed);
        p.x = pt.x; p.y = pt.y;
        const vx = Math.cos(pt.angle || 0) * p.dir;
        p.dirSign = vx >= 0 ? 1 : -1;
        p.facing = pt.angle || 0;
      }
      // 车辆
      for (let i = 0; i < this.traffic.length; i++) {
        const tr = this.traffic[i];
        for (let k = 0; k < tr.cars.length; k++) {
          const c = tr.cars[k];
          c.dist += c.speed * c.dir * dt;
          if (tr.closed) {
            c.dist = U.mod(c.dist, tr.len);
          } else if (c.dist > tr.len) {
            c.dist = tr.len; c.dir = -1;
          } else if (c.dist < 0) {
            c.dist = 0; c.dir = 1;
          }
          const pt = U.pointAtDistance(tr.dense, c.dist, tr.closed);
          const heading = (pt.angle || 0) + (c.dir < 0 ? Math.PI : 0);
          const off = 19;
          c.x = pt.x + Math.cos(heading + Math.PI / 2) * off;
          c.y = pt.y + Math.sin(heading + Math.PI / 2) * off;
          c.heading = heading;
          c.speedSigned = c.speed * c.dir;
          c.speedNow = c.speed;
          // 轻微避让：在桥头/市集口稍微减速（视觉速度由采样体现，这里只做单位换算）
        }
      }
      // 光尘漂浮位置
      for (let i = 0; i < this.motes.length; i++) {
        const m = this.motes[i];
        m.ox = Math.cos(clock * m.sp + m.ph) * m.rad;
        m.oy = Math.sin(clock * m.sp * 0.8 + m.ph * 1.7) * m.rad * 0.55;
      }
    }

    // 返回给渲染器的全部动态车辆（不含主角车）
    trafficCars() {
      const out = [];
      for (const tr of this.traffic) for (const c of tr.cars) out.push(c);
      return out;
    }

    // 测试/摆拍：把指定线路的车摆到路上某个归一化位置
    placeCar(routeId, index, t, dir) {
      const tr = this.traffic.find(function (x) { return x.id === routeId; });
      if (!tr || !tr.cars[index]) return null;
      const c = tr.cars[index];
      c.dist = U.clamp(t, 0, 1) * tr.len;
      if (dir) c.dir = dir;
      const pt = U.pointAtDistance(tr.dense, c.dist, tr.closed);
      const heading = (pt.angle || 0) + (c.dir < 0 ? Math.PI : 0);
      c.x = pt.x + Math.cos(heading + Math.PI / 2) * 19;
      c.y = pt.y + Math.sin(heading + Math.PI / 2) * 19;
      c.heading = heading; c.speedSigned = c.speed * c.dir; c.speedNow = c.speed;
      return c;
    }

    drawMotes(ctx, clock, camera) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const m of this.motes) {
        const x = m.x + m.ox, y = m.y + m.oy;
        if (x < camera.x - camera.w / 2 - 40 || x > camera.x + camera.w / 2 + 40 || y < camera.y - camera.h / 2 - 40 || y > camera.y + camera.h / 2 + 40) continue;
        const tw = 0.45 + 0.55 * Math.sin(clock * 1.8 + m.ph);
        ctx.globalAlpha = 0.35 + tw * 0.5;
        U.glowCircle(ctx, x, y, m.size * 7, m.col, 0.4);
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath(); ctx.arc(x, y, m.size, 0, U.TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  NRT.Life = Life;
})(window.NRT = window.NRT || {});