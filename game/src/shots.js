// 霓虹河谷小镇 · 确定性截图场景（?shot=panorama|bridge|market|lighthouse）
// 只做“摆好镜头与进度”的真实游戏状态设置，画面全部由正常渲染管线绘制，不合成、不后期拼贴。
(function (NRT) {
  'use strict';
  const U = NRT.Utils;

  function resetBase(app, clock) {
    const D = app.D, j = app.journey, life = app.life, s = app.state;
    j.reset();
    j.dialog = null; j.completion = null; j.banner = null; j.toasts = []; j.route = null; j.routeTimer = 0; j.routeFrom = null; j.routeStage = -1;
    s.mode = 'shot'; s.started = true; s.manualCamera = true; s.clock = clock; s.zoomOffset = 0; s.hideRoute = false;
    document.body.classList.add('shot-mode');
    const start = document.getElementById('startScreen'); if (start) start.classList.add('hidden');
    app.hud.showHud(true);
    app.hud.setFullMap(false);
    life.update(0, clock);
  }

  function setStage(j, stage) {
    for (let i = 0; i < j.quests.length; i++) j.completed[i] = i < stage;
    j.stage = stage;
    let coins = 0;
    for (let i = 0; i < stage; i++) coins += j.quests[i].reward;
    j.coins = coins;
  }

  function markCard(j, id) {
    const c = j.cards.find(function (x) { return x.id === id; });
    if (c && !c.collected) { c.collected = true; j.coins += 15; }
  }

  function setPlayer(s, x, y, facing, phase) {
    s.player.x = x; s.player.y = y; s.player.facing = facing; s.player.heading = facing;
    s.player.moving = false; s.player.walkPhase = phase || 0; s.player.speed = 0;
  }

  function setCar(s, x, y, heading, speed, gear) {
    s.car.x = x; s.car.y = y; s.car.heading = heading; s.car.speed = speed || 0; s.car.steer = 0;
    s.car.gear = gear || 'P 驻车';
  }

  function setCamera(s, x, y, zoom) {
    s.camera.x = x; s.camera.y = y; s.camera.zoom = zoom;
  }

  function refreshRoute(app) {
    const s = app.state, j = app.journey;
    const ent = s.driving ? s.car : s.player;
    j.routeTimer = 0; j.routeStage = -1; j.routeFrom = null;
    j._recompute(s, ent, true);
    if (s.driving) j.arrivedStage = j.stage; else j.arrivedStage = -1;
  }

  function finish(app) {
    const s = app.state;
    s.district = app.D.getDistrict((s.driving ? s.car : s.player).x, (s.driving ? s.car : s.player).y);
    app.hud.update(s);
  }

  const SHOTS = {
    // 1. 小镇全景：河流 + 大桥 + 多座地标 + 小地图 + 委托面板
    panorama(app) {
      const s = app.state, j = app.journey, life = app.life;
      resetBase(app, 14.2);
      setStage(j, 1);
      s.driving = false;
      setPlayer(s, 1372, 1602, -0.55, 0.6);
      setCar(s, 1590, 1414, -Math.PI / 2, 0, 'P 驻车');
      setCamera(s, 1807, 1210, 0.46);
      life.placeCar('bridgeShuttle', 0, 0.74, 1);
      life.placeCar('southLoop', 0, 0.2, 1);
      refreshRoute(app);
      j.banner = null; j.dialog = null; j.completion = null; j.toasts = [];
      finish(app);
    },

    // 2. 开车过桥：小橘在桥上，路线导航、河面与两岸建筑入画
    bridge(app) {
      const s = app.state, j = app.journey, life = app.life;
      resetBase(app, 20.6);
      setStage(j, 1);
      markCard(j, 'bridge');
      s.driving = true;
      setCar(s, 1581, 1124, -Math.PI / 2, 214, 'D 前进');
      setPlayer(s, 1581, 1124, -Math.PI / 2, 0);
      setCamera(s, 1598, 1056, 0.86);
      life.placeCar('bridgeShuttle', 0, 0.085, -1);
      life.placeCar('southLoop', 0, 0.36, 1);
      refreshRoute(app);
      j.banner = null; j.dialog = null; j.completion = null; j.toasts = [];
      finish(app);
    },

    // 3. 集市接任务：玩家站在阿葵旁，对话框与委托可见，摊位灯串密集
    market(app) {
      const s = app.state, j = app.journey, life = app.life;
      resetBase(app, 16.4);
      setStage(j, 0);
      s.driving = false;
      setPlayer(s, 1372, 1602, -2.75, 0.4);
      setCar(s, 1594, 1412, -Math.PI / 2, 0, 'P 驻车');
      setCamera(s, 1388, 1590, 1.0);
      life.placeCar('southLoop', 0, 0.13, 1);
      life.placeCar('southLoop', 1, 0.66, 1);
      j.dialog = {
        npcId: 'akui', name: '阿葵', role: '河畔集市 · 灯笼摊主', accent: '#ffd071',
        jacket: '#ff8770',
        lines: ['嘿，点灯人！今晚的黄昏巡游就要开始啦。', '帮我把六处地标的灯都点亮吧——先去北岸的暮光钟楼校准钟摆。'],
        action: 'accept', actionText: '接受委托 · 去钟楼', pages: 1, index: 0
      };
      j.banner = null; j.completion = null; j.toasts = [];
      refreshRoute(app);
      finish(app);
    },

    // 4. 灯塔地标：玩家抵达归航灯塔，抵达横幅、互动提示与完整路线可见
    lighthouse(app) {
      const s = app.state, j = app.journey, life = app.life;
      resetBase(app, 18.7);
      setStage(j, 5);
      markCard(j, 'bridge'); markCard(j, 'pier');
      s.driving = false;
      setPlayer(s, 2356, 1442, -0.35, 0.8);
      setCar(s, 2436, 1482, -0.52, 0, 'P 驻车');
      setCamera(s, 2366, 1302, 0.88);
      life.placeCar('eastShuttle', 0, 0.3, 1);
      life.placeCar('southLoop', 0, 0.16, 1);
      refreshRoute(app);
      j.dialog = null; j.completion = null; j.toasts = [];
      j.banner = { kind: 'arrive', title: '抵达地标 · 归航灯塔', sub: '点亮归航灯 · 奖励 +300 星币', t: 9, life: 4.6 };
      j.arrivedStage = 5;
      finish(app);
    }
  };

  NRT.Shots = {
    names: Object.keys(SHOTS),
    apply(app, name) {
      if (!SHOTS[name]) return false;
      SHOTS[name](app);
      app._shot = name;
      app._shotApplied = true;
      return true;
    },
    namesList: Object.keys(SHOTS)
  };
})(window.NRT = window.NRT || {});


