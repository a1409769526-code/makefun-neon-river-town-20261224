// 霓虹河谷小镇 · 主循环、物理、交互与启动流程
(function (NRT) {
  'use strict';
  const U = NRT.Utils, W = NRT.WORLD, CAR = NRT.CAR, PLAYER = NRT.PLAYER, CAMERA = NRT.CAMERA;
  const $ = function (id) { return document.getElementById(id); };

  function boot() {
    const canvas = $('game');
    const D = NRT.WorldData.buildWorld();
    D.getDistrict = NRT.getDistrict;
    const AudioSys = NRT.AudioSys;
    const life = new NRT.Life(D);
    const journey = new NRT.Journey(D);
    const renderer = new NRT.Renderer(canvas, D, journey, life);

    const player = { x: 1372, y: 1602, facing: -2.75, heading: -2.75, moving: false, walkPhase: 0.4, speed: 0 };
    const car = {
      x: 1590, y: 1414, heading: -Math.PI / 2, speed: 0, steer: 0,
      color: '#ff8c5c', type: 'hatch', name: '小橘', gear: 'P 驻车'
    };
    const state = {
      mode: 'attract', started: false, shot: null,
      driving: false, fullmapOpen: false, helpOpen: false, manualCamera: false,
      clock: 12.0, zoomOffset: 0, fps: 60, hideRoute: false, district: D.getDistrict(player.x, player.y),
      player: player, car: car, camera: { x: 1600, y: 1120, zoom: 0.78 }, audio: AudioSys,
      uiBlockedOpen: false, lastHit: 0
    };
    journey.walked = 0; journey.driven = 0;

    const app = {
      D: D, life: life, journey: journey, renderer: renderer, state: state,
      player: player, car: car, hud: null,
      _shot: null, _shotApplied: false
    };

    const hud = new NRT.Hud(D, journey, life, {
      toggleMap: function () { toggleMap(); },
      closeMap: function () { setMapOpen(false); },
      toggleMute: function () { toggleMute(); },
      toggleHelp: function () { toggleHelp(); }
    });
    app.hud = hud;
    NRT.Input.init(canvas);

    const startScreen = $('startScreen'), startBtn = $('startBtn');

    // ---------------- 碰撞 ----------------
    const SAMPLES_CAR = [[-21, 0, 12], [0, 0, 12], [21, 0, 12], [-21, 9, 8], [-21, -9, 8], [21, 9, 8], [21, -9, 8], [0, 12, 9], [0, -12, 9]];
    const SAMPLES_WALK = [[0, 0, 12], [6.5, 0, 7], [-6.5, 0, 7], [0, 6.5, 7], [0, -6.5, 7]];

    function blockedAt(x, y, isCar, heading) {
      const margin = isCar ? 30 : 22;
      if (x < margin || y < margin || x > W.width - margin || y > W.height - margin) return true;
      const samples = [];
      if (isCar) {
        const c = Math.cos(heading), s = Math.sin(heading);
        for (const sm of SAMPLES_CAR) samples.push([x + c * sm[0] - s * sm[1], y + s * sm[0] + c * sm[1], sm[2]]);
      } else {
        for (const sm of SAMPLES_WALK) samples.push([x + sm[0], y + sm[1], sm[2]]);
      }
      for (const sm of samples) {
        if (D.isWater(sm[0], sm[1])) return true;
      }
      const obs = D.obstacles;
      for (let i = 0; i < obs.length; i++) {
        const o = obs[i];
        if (o.type === 'rect') {
          if (Math.abs(x - o.x) > o.w * 0.5 + 58 || Math.abs(y - o.y) > o.d * 0.5 + 58) continue;
          const hw = o.w * 0.5, hd = o.d * 0.5;
          for (let k = 0; k < samples.length; k++) {
            const sm = samples[k];
            const dx = Math.max(Math.abs(sm[0] - o.x) - hw, 0), dy = Math.max(Math.abs(sm[1] - o.y) - hd, 0);
            if (dx * dx + dy * dy < sm[2] * sm[2]) return true;
          }
        } else {
          if (Math.abs(x - o.x) > o.r + 58 || Math.abs(y - o.y) > o.r + 58) continue;
          for (let k = 0; k < samples.length; k++) {
            const sm = samples[k];
            const dx = sm[0] - o.x, dy = sm[1] - o.y, rr = sm[2] + o.r;
            if (dx * dx + dy * dy < rr * rr) return true;
          }
        }
      }
      return false;
    }

    function moveEntity(entity, dx, dy, isCar, heading) {
      let hit = false;
      if (dx !== 0) {
        const nx = entity.x + dx;
        if (!blockedAt(nx, entity.y, isCar, heading)) entity.x = nx; else hit = true;
      }
      if (dy !== 0) {
        const ny = entity.y + dy;
        if (!blockedAt(entity.x, ny, isCar, heading)) entity.y = ny; else hit = true;
      }
      return hit;
    }

    function findExitSpot() {
      const c = Math.cos(car.heading), s = Math.sin(car.heading);
      const cands = [];
      // 驾驶位在车身左侧：优先尝试左侧下车，其次右侧与车头车尾
      const offs = [36, -36, 44, -44, 54, -54, 0];
      const alongs = [0, 16, -16, 30];
      for (const off of offs) {
        for (const al of alongs) {
          cands.push({ x: car.x + s * off + c * al, y: car.y - c * off + s * al });
        }
      }
      for (const p of cands) {
        if (!blockedAt(p.x, p.y, false, 0)) return p;
      }
      return null;
    }

    function findSummonSpot() {
      const cands = [];
      for (const r of D.roads) {
        const n = U.nearestOnPolyline(player.x, player.y, r.dense);
        cands.push({ x: n.x, y: n.y, angle: n.angle || 0, dist: n.dist });
      }
      cands.sort(function (a, b) { return a.dist - b.dist; });
      for (const c of cands) {
        const hs = [c.angle, c.angle + Math.PI, c.angle + Math.PI / 2, c.angle - Math.PI / 2];
        for (const h of hs) {
          if (!blockedAt(c.x, c.y, true, h)) return { x: c.x, y: c.y, heading: h };
        }
      }
      return null;
    }

    // ---------------- 玩家与车辆 ----------------
    function updateFoot(dt) {
      const I = NRT.Input;
      const ax = I.axis();
      const sprint = I.down('ShiftLeft') || I.down('ShiftRight');
      const spd = sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
      const dx = ax.x * spd * dt, dy = ax.y * spd * dt;
      const bx = player.x, by = player.y;
      if (dx !== 0 || dy !== 0) moveEntity(player, dx, dy, false, 0);
      const mx = player.x - bx, my = player.y - by;
      const md = Math.hypot(mx, my);
      player.moving = md > 0.02;
      player.speed = dt > 0 ? md / dt : 0;
      if (md > 0.02) {
        const want = Math.atan2(my, mx);
        player.facing = U.angleLerp(player.facing, want, 1 - Math.exp(-dt * 15));
        player.heading = player.facing;
        const pace = sprint ? 13.2 : 10.4;
        player.walkPhase += dt * pace * U.clamp(md / (spd * dt), 0, 1.2);
        journey.walked += md;
      }
    }

    function updateDrive(dt, noInput) {
      const I = NRT.Input;
      let throttle = 0, steerIn = 0;
      let handbrake = false;
      if (!noInput) {
        throttle = (I.down('KeyW') || I.down('ArrowUp') ? 1 : 0) - (I.down('KeyS') || I.down('ArrowDown') ? 1 : 0);
        steerIn = (I.down('KeyD') || I.down('ArrowRight') ? 1 : 0) - (I.down('KeyA') || I.down('ArrowLeft') ? 1 : 0);
        handbrake = I.down('Space');
      }
      const onRoad = D.nearestRoad(car.x, car.y).dist <= NRT.ROAD.half + 16;
      const maxSpeed = CAR.maxSpeed * (onRoad ? 1 : CAR.offroadFactor);
      const accel = CAR.accel * (onRoad ? 1 : 0.72);

      if (throttle > 0) {
        if (car.speed < -4) car.speed = Math.min(0, car.speed + CAR.brake * dt);
        else car.speed += accel * dt * (1 - 0.34 * Math.max(0, car.speed) / maxSpeed);
      } else if (throttle < 0) {
        if (car.speed > 4) car.speed = Math.max(0, car.speed - CAR.brake * dt);
        else car.speed -= CAR.reverseAccel * dt * (onRoad ? 1 : 0.8);
      } else {
        const dec = (CAR.rollResist + Math.abs(car.speed) * CAR.drag) * dt;
        if (Math.abs(car.speed) <= dec) car.speed = 0; else car.speed -= Math.sign(car.speed) * dec;
      }
      if (handbrake) {
        const b = CAR.brake * 1.3 * dt;
        if (Math.abs(car.speed) <= b) car.speed = 0; else car.speed -= Math.sign(car.speed) * b;
      }
      if (noInput && Math.abs(car.speed) < 60) car.speed = 0;
      car.speed = U.clamp(car.speed, -CAR.maxReverse, maxSpeed);

      // 转向：低速灵活、高速稳健，倒车时反向
      const absS = Math.abs(car.speed);
      if (absS > 3) {
        const grip = U.clamp(absS / 68, 0, 1) * (1 - 0.34 * Math.min(1, absS / CAR.maxSpeed));
        const dir = car.speed >= 0 ? 1 : -1;
        car.heading = U.normAngle(car.heading + steerIn * CAR.steerRate * grip * dir * dt);
        if (steerIn !== 0 && car.speed > 0) car.speed = Math.max(0, car.speed - Math.abs(steerIn) * 22 * (absS / CAR.maxSpeed) * dt);
      }
      car.steer = U.lerp(car.steer || 0, steerIn, 1 - Math.exp(-dt * 9));

      const dx = Math.cos(car.heading) * car.speed * dt, dy = Math.sin(car.heading) * car.speed * dt;
      if (dx !== 0 || dy !== 0) {
        const hit = moveEntity(car, dx, dy, true, car.heading);
        if (hit) {
          state.lastHit = 1;
          if (Math.abs(car.speed) > 46) AudioSys.sfx('block');
          car.speed = -car.speed * 0.12;
          if (Math.abs(car.speed) < 16) car.speed = 0;
        }
      }
      journey.driven += Math.abs(car.speed) * dt;
      car.gear = car.speed > 6 ? 'D 前进' : (car.speed < -6 ? 'R 倒车' : (throttle > 0 ? 'D 前进' : (handbrake ? 'P 驻车' : 'P 驻车')));
    }

    function toggleCar() {
      if (state.mode !== 'game' && state.mode !== 'attract') return;
      if (!state.started) return;
      if (state.driving) {
        car.speed = 0;
        const spot = findExitSpot();
        if (!spot) {
          journey.pushToast('这里没法安全下车，再往前挪一点吧', '#ffb08a');
          AudioSys.sfx('block');
          return;
        }
        state.driving = false;
        player.x = spot.x; player.y = spot.y;
        player.facing = car.heading; player.heading = car.heading;
        player.moving = false; player.speed = 0;
        car.gear = 'P 驻车'; car.steer = 0;
        state.zoomOffset = 0;
        AudioSys.sfx('exit');
        journey.pushToast('已下车 · 走近小橘再按 F 上车', '#8ff0ee');
      } else {
        const d = Math.hypot(player.x - car.x, player.y - car.y);
        if (d <= CAR.enterRadius) {
          state.driving = true;
          state.zoomOffset = 0;
          AudioSys.sfx('enter');
          journey.pushToast('上车啦 · 小橘出发！（W/S 油门刹车 · A/D 转向）', '#ffd071');
        } else if (d <= CAR.summonRadius) {
          const spot = findSummonSpot();
          if (!spot) {
            journey.pushToast('小橘暂时开不过来，往开阔的路边走走', '#ffb08a');
            AudioSys.sfx('block');
            return;
          }
          car.x = spot.x; car.y = spot.y; car.heading = spot.heading; car.speed = 0; car.steer = 0; car.gear = 'P 驻车';
          state.driving = true; state.zoomOffset = 0;
          AudioSys.sfx('enter');
          journey.pushToast('小橘已自动驶到身边 · 上车出发！', '#ffd071');
        } else {
          journey.pushToast('小橘离你 ' + Math.round(d) + 'm 远，走近一点再按 F', '#ffb08a');
          AudioSys.sfx('block');
        }
      }
    }

    // ---------------- UI 开关 ----------------
    function hideStart() { startScreen.classList.add('hidden'); }
    function showStart(help) {
      startScreen.classList.remove('hidden');
      startBtn.innerHTML = help ? '继续黄昏巡游<span class="btn-arrow">▶</span>' : '开始黄昏巡游<span class="btn-arrow">▶</span>';
    }

    function startGame() {
      AudioSys.init();
      if (!state.started) {
        state.started = true; state.mode = 'game'; state.clock = 12.0;
        state.manualCamera = false; state.helpOpen = false;
        state.camera.x = player.x + 40; state.camera.y = player.y - 40; state.camera.zoom = CAMERA.defaultZoom;
        AudioSys.sfx('start');
        journey.pushToast('WASD 移动 · E 与阿葵交谈 · F 一键上车', '#ffd071');
        journey.pushToast('收集 6 张河畔明信片 · 按 M 查看全图', '#8ff0ee');
      } else if (state.helpOpen) {
        state.helpOpen = false;
        AudioSys.sfx('map');
      }
      hideStart();
      hud.showHud(true);
      try { canvas.focus(); } catch (e) { /* ignore */ }
    }

    function toggleMap() {
      if (!state.started || state.mode === 'shot') return;
      setMapOpen(!state.fullmapOpen);
    }
    function setMapOpen(open) {
      state.fullmapOpen = open;
      hud.setFullMap(open);
      AudioSys.sfx('map');
    }
    function toggleMute() {
      AudioSys.setMuted(!AudioSys.muted);
      hud.setMuted(AudioSys.muted);
    }
    function toggleHelp() {
      if (!state.started || state.mode === 'shot') return;
      if (state.fullmapOpen) setMapOpen(false);
      state.helpOpen = !state.helpOpen;
      if (state.helpOpen) { showStart(true); AudioSys.sfx('map'); }
      else { hideStart(); AudioSys.sfx('map'); try { canvas.focus(); } catch (e) {} }
    }

    if (startBtn) startBtn.addEventListener('click', function (e) { e.preventDefault(); startGame(); });
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Escape') {
        if (state.fullmapOpen) setMapOpen(false);
        else if (state.helpOpen) toggleHelp();
      }
    });

    // ---------------- 输入处理 ----------------
    function handleInput(dt) {
      const I = NRT.Input, J = journey;
      if (!state.started) return;

      if (I.was('KeyM')) toggleMap();
      if (I.was('KeyN')) toggleMute();
      if (I.was('KeyH')) toggleHelp();

      const dialogOrComp = !!(J.dialog || J.completion);
      const uiBlock = dialogOrComp || state.fullmapOpen || state.helpOpen;
      state.uiBlockedOpen = uiBlock;

      // E 互动 / 对话 / 收下奖励
      if (I.was('KeyE') && !state.fullmapOpen && !state.helpOpen) {
        const hadDialog = !!J.dialog;
        const handled = J.tryInteract(state);
        if (handled && !hadDialog && J.dialog) AudioSys.sfx('talk');
      }
      // Esc 关闭对话/完成卡（全图与帮助由上面的监听处理）
      if (I.was('Escape')) {
        if (state.helpOpen) { toggleHelp(); }
        else if (state.fullmapOpen) setMapOpen(false);
        else if (J.completion) J.tryInteract(state);
        else if (J.dialog) { J.dialog = null; J.routeTimer = 0; AudioSys.sfx('map'); }
      }

      const modalNow = !!(J.dialog || J.completion) || state.fullmapOpen || state.helpOpen;
      state.uiBlockedOpen = modalNow;
      if (state.fullmapOpen || state.helpOpen) { if (state.driving) updateDrive(dt, true); return; }

      if (I.was('KeyF') && !modalNow) toggleCar();
      if (I.was('KeyQ') && state.driving && !modalNow) { AudioSys.sfx('horn'); }

      if (state.driving) updateDrive(dt, modalNow);
      else {
        if (modalNow) { player.moving = false; player.speed = 0; }
        else updateFoot(dt);
      }

      // 滚轮缩放
      if (I.wheel !== 0 && !state.fullmapOpen) {
        state.zoomOffset = U.clamp(state.zoomOffset - I.wheel * 0.06, CAMERA.minZoom - CAMERA.driveZoom, CAMERA.maxZoom - CAMERA.defaultZoom);
      }
    }

    // ---------------- 相机 ----------------
    function updateCamera(dt) {
      if (state.manualCamera) return;
      const cam = state.camera, vw = renderer.vw, vh = renderer.vh;
      let tx, ty;
      if (state.driving) {
        const lead = U.clamp(car.speed * 0.24, -28, 86);
        tx = car.x + Math.cos(car.heading) * lead;
        ty = car.y + Math.sin(car.heading) * lead;
      } else {
        tx = player.x + Math.cos(player.facing || 0) * 14;
        ty = player.y + Math.sin(player.facing || 0) * 9;
      }
      const baseZoom = state.driving ? CAMERA.driveZoom : CAMERA.defaultZoom;
      const targetZoom = U.clamp(baseZoom + state.zoomOffset, CAMERA.minZoom, CAMERA.maxZoom);
      const hw = vw / targetZoom / 2, hh = vh / targetZoom / 2;
      tx = U.clamp(tx, Math.min(hw, W.width / 2), Math.max(W.width - hw, W.width / 2));
      ty = U.clamp(ty, Math.min(hh, W.height / 2), Math.max(W.height - hh, W.height / 2));
      const k = 1 - Math.exp(-dt * (state.driving ? 5.4 : 6.6));
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
      cam.zoom += (targetZoom - cam.zoom) * (1 - Math.exp(-dt * 6));
    }

    function updateAttractCamera(now) {
      const t = state.clock;
      state.camera.x = 1600 + Math.sin(t * 0.055) * 95 + Math.sin(t * 0.021) * 40;
      state.camera.y = 1118 + Math.sin(t * 0.04 + 1.1) * 42;
      state.camera.zoom = 0.78 + Math.sin(t * 0.03) * 0.02;
    }

    // ---------------- URL 截图模式 ----------------
    const params = new URLSearchParams(location.search);
    const shotName = params.get('shot');
    if (shotName && NRT.Shots && NRT.Shots.apply(app, shotName)) {
      state.mode = 'shot';
    }

    // ---------------- 调试与测试接口 ----------------
    window.__NRT_DEBUG__ = {
      app: app, D: D, state: state, player: player, car: car, journey: journey, life: life, renderer: renderer, hud: hud,
      startGame: startGame, toggleCar: toggleCar, toggleMap: toggleMap, toggleHelp: toggleHelp,
      teleport: function (x, y) { player.x = x; player.y = y; if (state.driving) { car.x = x; car.y = y; } },
      placeCar: function (x, y, heading) { car.x = x; car.y = y; if (heading != null) car.heading = heading; car.speed = 0; },
      forceRoute: function () { journey.routeStage = -1; journey._recompute(state, state.driving ? car : player, true); },
      refreshHud: function () { state.district = D.getDistrict((state.driving ? car : player).x, (state.driving ? car : player).y); hud.update(state); }
    };
    app.player = player; app.car = car;

    // ---------------- 主循环 ----------------
    let last = performance.now();
    let fpsAvg = 60;
    if (state.mode !== 'shot') { state.camera.x = 1600; state.camera.y = 1118; state.camera.zoom = 0.78; }

    function frame(now) {
      requestAnimationFrame(frame);
      let dt = (now - last) / 1000; last = now;
      if (!(dt > 0)) dt = 0.016;
      dt = Math.min(dt, 0.05);
      fpsAvg = fpsAvg * 0.93 + (1 / Math.max(dt, 0.0005)) * 0.07;
      state.fps = fpsAvg;

      if (state.mode === 'shot') {
        renderer.render(state);
        return;
      }

      state.clock += dt;
      life.update(dt, state.clock);

      if (!state.started) {
        updateAttractCamera(now);
        if (NRT.Input.was('Enter')) startGame();
        renderer.render(state);
        NRT.Input.endFrame();
        return;
      }

      handleInput(dt);
      updateCamera(dt);
      const ent = state.driving ? car : player;
      state.district = D.getDistrict(ent.x, ent.y);
      journey.update(dt, state);
      state.district = D.getDistrict((state.driving ? car : player).x, (state.driving ? car : player).y);
      AudioSys.update(dt, !state.uiBlockedOpen, Math.abs(car.speed) / CAR.maxSpeed);
      renderer.render(state);
      hud.update(state);
      NRT.Input.endFrame();
    }

    // 首帧前先同步一次相机/HUD，避免初始跳变
    renderer.resize();
    if (state.mode === 'shot') renderer.render(state);
    else { updateAttractCamera(performance.now()); renderer.render(state); }
    NRT.APP = app;
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.NRT = window.NRT || {});