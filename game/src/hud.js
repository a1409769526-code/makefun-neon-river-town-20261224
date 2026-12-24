// 霓虹河谷小镇 · HUD、小地图与导览全图
(function (NRT) {
  'use strict';
  const U = NRT.Utils;
  const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif';
  const AREA_HINTS = {
    '河畔集市': '南岸 · 灯火最盛处', '暮光钟楼': '北岸 · 老城中心', '云杉车站': '北岸 · 铁道尽头',
    '金穗农场': '西南 · 麦浪与风车', '河谷观景台': '东北 · 俯瞰全镇', '归航灯塔': '东南 · 镜河湾口',
    '霓虹大桥': '跨越镜河 · 钢拱霓虹', '北岸街区': '红瓦屋顶与钟声', '南岸街区': '咖啡香与晚风',
    '东岸街区': '住宅与晚霞', '河湾公园': '大路牌与长椅', '镜河上游': '芦苇与夕照',
    '河谷东岸': '东岸 · 缓坡与灯火', '河谷西岸': '西岸 · 小路与炊烟'
  };
  const LANDMARK_LABEL_POS = {
    market: { dx: 0, dy: 1, align: 'center' },
    clock: { dx: 0, dy: 1, align: 'center' },
    station: { dx: -1, dy: 0, align: 'right' },
    farm: { dx: 0, dy: 1, align: 'center' },
    overlook: { dx: 0, dy: -1, align: 'center' },
    lighthouse: { dx: -1, dy: 0, align: 'right' }
  };

  function paintMapBase(canvas, D, mode) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, k = W / NRT.WORLD.width;
    const mini = mode === 'mini';
    const P = function (x, y) { return [x * k, y * k]; };
    ctx.save();
    // 底色
    let bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#241e4f'); bg.addColorStop(0.5, '#1c1940'); bg.addColorStop(1, '#161433');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // 背景网格点
    ctx.fillStyle = 'rgba(255, 225, 180, 0.055)';
    const step = mini ? 26 : 32;
    for (let y = step; y < H; y += step) {
      for (let x = step; x < W; x += step) {
        ctx.beginPath(); ctx.arc(x, y, 1.1, 0, U.TAU); ctx.fill();
      }
    }
    // 大块地形色斑
    const blobs = [
      { x: 500, y: 1720, rx: 330, ry: 235, col: 'rgba(177, 132, 82, 0.22)' }, // 农场
      { x: 2095, y: 662, rx: 235, ry: 180, col: 'rgba(144, 172, 104, 0.22)' }, // 观景山丘
      { x: 2500, y: 1360, rx: 205, ry: 185, col: 'rgba(150, 178, 124, 0.20)' }, // 灯塔海岬
      { x: 1370, y: 1596, rx: 285, ry: 160, col: 'rgba(255, 152, 112, 0.22)' }, // 集市
      { x: 1435, y: 880, rx: 235, ry: 105, col: 'rgba(255, 190, 126, 0.15)' }, // 钟楼广场
      { x: 860, y: 800, rx: 250, ry: 150, col: 'rgba(255, 190, 126, 0.10)' }, // 车站
      { x: 1880, y: 1900, rx: 360, ry: 160, col: 'rgba(128, 150, 112, 0.10)' },
      { x: 2300, y: 1820, rx: 260, ry: 130, col: 'rgba(128, 150, 112, 0.10)' },
      { x: 1150, y: 400, rx: 360, ry: 150, col: 'rgba(128, 150, 112, 0.08)' }
    ];
    for (const b of blobs) {
      ctx.fillStyle = b.col;
      ctx.beginPath(); ctx.ellipse(b.x * k, b.y * k, b.rx * k, b.ry * k, 0, 0, U.TAU); ctx.fill();
    }
    // 额外草地纹理点
    const r = U.mulberry32(0x0ee5eed);
    for (let i = 0; i < 280; i++) {
      const x = r() * W, y = r() * H, rr = (mini ? 1.1 : 1.5) + r() * (mini ? 1.6 : 2.2);
      ctx.fillStyle = r() > 0.5 ? 'rgba(140, 170, 118, 0.25)' : 'rgba(214, 178, 118, 0.18)';
      ctx.beginPath(); ctx.arc(x, y, rr, 0, U.TAU); ctx.fill();
    }
    // 大农田
    const f = { x: 760, y: 1650, w: 350, d: 170 };
    ctx.save();
    ctx.translate(f.x * k, f.y * k);
    ctx.fillStyle = 'rgba(185, 132, 82, 0.62)';
    U.roundRect(ctx, 0, 0, f.w * k, f.d * k, 6 * k * 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 146, 0.32)'; ctx.lineWidth = Math.max(1, 2.2 * k * 2);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < 2 ? 'rgba(235, 184, 92, 0.55)' : (i < 4 ? 'rgba(155, 124, 200, 0.45)' : 'rgba(232, 134, 78, 0.5)');
      ctx.fillRect(4 * k, (6 + i * (f.d - 10) / 5) * k, (f.w - 8) * k, 3.1 * k * 5);
    }
    ctx.restore();
    // 铁轨与站台
    const tr = D.tracks;
    ctx.strokeStyle = 'rgba(196, 188, 212, 0.5)'; ctx.lineWidth = Math.max(1.2, 9 * k);
    ctx.setLineDash([8 * k, 5 * k]);
    ctx.beginPath(); ctx.moveTo(tr.x1 * k, tr.y * k); ctx.lineTo(tr.x2 * k, tr.y * k); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 219, 170, 0.62)';
    ctx.fillRect(tr.platform.x * k, (tr.platform.y - 6) * k, tr.platform.w * k, 18 * k);

    // 公园与山坡的装饰弧线
    for (const ring of [{ x: 2095, y: 662, rx: 150, ry: 124 }, { x: 2095, y: 662, rx: 112, ry: 92 }, { x: 2500, y: 1358, rx: 150, ry: 134 }, { x: 2500, y: 1358, rx: 110, ry: 96 }]) {
      ctx.strokeStyle = 'rgba(255, 233, 190, 0.2)'; ctx.lineWidth = Math.max(1, 3 * k * 2);
      ctx.beginPath(); ctx.ellipse(ring.x * k, ring.y * k, ring.rx * k, ring.ry * k, 0, 0, U.TAU); ctx.stroke();
    }
    // 集市广场
    ctx.fillStyle = 'rgba(255, 160, 118, 0.36)';
    ctx.beginPath(); ctx.ellipse(1370 * k, 1596 * k, 235 * k, 122 * k, 0, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 216, 160, 0.42)'; ctx.lineWidth = Math.max(1, 4 * k * 2); ctx.stroke();
    // 钟楼广场
    ctx.fillStyle = 'rgba(255, 196, 138, 0.24)';
    ctx.beginPath(); ctx.ellipse(1435 * k, 880 * k, 205 * k, 80 * k, 0, 0, U.TAU); ctx.fill();
    // 车站前庭
    ctx.fillStyle = 'rgba(255, 196, 138, 0.18)';
    U.roundRect(ctx, 650 * k, 800 * k, 420 * k, 132 * k, 12 * k * 3); ctx.fill();

    // 树点
    for (const t of D.trees) {
      const st = D.treeTypes[t.type % D.treeTypes.length];
      ctx.fillStyle = U.rgba(st.mid, 0.76);
      ctx.beginPath(); ctx.arc(t.x * k, t.y * k, Math.max(1.5, t.size * 0.3 * k + (mini ? 0.4 : 0.8)), 0, U.TAU); ctx.fill();
    }

    // 镜河
    const riverPts = D.riverDense.map(function (p) { return [p[0] * k, p[1] * k]; });
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    U.polyPath(ctx, riverPts, false);
    ctx.lineWidth = (NRT.WORLD.riverHalf + 22) * 2 * k; ctx.strokeStyle = '#3c3064'; ctx.stroke();
    const rg = ctx.createLinearGradient(0, 0, W, 0);
    rg.addColorStop(0, '#f09a7c'); rg.addColorStop(0.28, '#67a9b6'); rg.addColorStop(0.62, '#3d92b0'); rg.addColorStop(1, '#2b7193');
    U.polyPath(ctx, riverPts, false);
    ctx.lineWidth = NRT.WORLD.riverHalf * 2 * k; ctx.strokeStyle = rg; ctx.stroke();
    U.polyPath(ctx, riverPts, false);
    ctx.lineWidth = Math.max(1.2, 10 * k * 2); ctx.strokeStyle = 'rgba(220, 250, 245, 0.30)'; ctx.stroke();
    ctx.restore();

    // 公路网
    const roadPts = D.roads.map(function (road) { return road.dense.map(function (p) { return [p[0] * k, p[1] * k]; }); });
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const pts of roadPts) { U.polyPath(ctx, pts, false); ctx.lineWidth = (NRT.ROAD.half + 20) * 2 * k; ctx.strokeStyle = '#201b42'; ctx.stroke(); }
    for (const pts of roadPts) { U.polyPath(ctx, pts, false); ctx.lineWidth = (NRT.ROAD.half + 5) * 2 * k; ctx.strokeStyle = '#1a1638'; ctx.stroke(); }
    for (const pts of roadPts) { U.polyPath(ctx, pts, false); ctx.lineWidth = (NRT.ROAD.half - 5) * 2 * k; ctx.strokeStyle = '#e8bb8d'; ctx.stroke(); }
    for (const pts of roadPts) {
      ctx.setLineDash([17 * k, 19 * k]);
      U.polyPath(ctx, pts, false); ctx.lineWidth = Math.max(1, 7 * k); ctx.strokeStyle = 'rgba(255, 244, 214, 0.62)'; ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 霓虹大桥强调
    const bx = NRT.WORLD.bridgeX * k, by1 = NRT.WORLD.bridgeY1 * k, by2 = NRT.WORLD.bridgeY2 * k, bhw = NRT.WORLD.bridgeHalf * k;
    ctx.save();
    U.roundRect(ctx, bx - bhw, by1, bhw * 2, by2 - by1, 3);
    ctx.fillStyle = '#f3c993'; ctx.fill();
    ctx.strokeStyle = '#231d45'; ctx.lineWidth = Math.max(2, 10 * k); ctx.stroke();
    ctx.strokeStyle = '#6fe6dc'; ctx.lineWidth = Math.max(1.4, 5 * k);
    ctx.beginPath(); ctx.moveTo(bx - bhw + 3, by1 + 6); ctx.lineTo(bx - bhw + 3, by2 - 6); ctx.stroke();
    ctx.strokeStyle = '#ff9b74';
    ctx.beginPath(); ctx.moveTo(bx + bhw - 3, by1 + 6); ctx.lineTo(bx + bhw - 3, by2 - 6); ctx.stroke();
    ctx.setLineDash([10 * k * 2, 10 * k * 2]);
    ctx.strokeStyle = 'rgba(76, 50, 68, 0.6)'; ctx.lineWidth = Math.max(1, 5 * k);
    ctx.beginPath(); ctx.moveTo(bx, by1 + 4); ctx.lineTo(bx, by2 - 4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 房屋小方块
    for (const b of D.houses) {
      const w = Math.max(3, (b.w + 6) * k), d = Math.max(3, (b.d + 6) * k);
      ctx.fillStyle = U.mix(b.roof, '#ffe2b4', 0.22);
      U.roundRect(ctx, b.x * k - w / 2, b.y * k - d / 2, w, d, Math.max(1.5, 5 * k)); ctx.fill();
      ctx.strokeStyle = 'rgba(20, 16, 44, 0.62)'; ctx.lineWidth = Math.max(1, 2.4 * k); ctx.stroke();
      if (!mini) {
        ctx.fillStyle = 'rgba(255, 226, 160, 0.86)';
        ctx.beginPath(); ctx.arc(b.x * k, b.y * k, 1.3, 0, U.TAU); ctx.fill();
      }
    }

    // 区域名（仅全图显示，小地图保持干净）
    ctx.save();
    if (!mini) {
      ctx.fillStyle = 'rgba(255, 236, 204, 0.48)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 15px ${FONT}`;
      const regionLabels = [
        ['北 岸 老 城', 1120, 430], ['南 岸 街 区', 1880, 2020], ['金穗农场', 560, 2020],
        ['东 岸 住 宅 区', 2660, 1900], ['河湾公园', 1880, 1000], ['灯 塔 海 岬', 2760, 1480]
      ];
      for (const rl of regionLabels) ctx.fillText(rl[0], rl[1] * k, rl[2] * k);
      // 镜河字样
      ctx.save();
      ctx.translate(980 * k, 1142 * k); ctx.rotate(-0.04);
      ctx.font = `italic 800 20px ${FONT}`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(18, 38, 70, 0.72)'; ctx.strokeText('镜  河', 0, 0);
      ctx.fillStyle = 'rgba(224, 249, 247, 0.82)'; ctx.fillText('镜  河', 0, 0);
      ctx.restore();
      ctx.save();
      ctx.translate(2670 * k, 1132 * k); ctx.rotate(0.06);
      ctx.font = `italic 800 18px ${FONT}`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(18, 38, 70, 0.72)'; ctx.strokeText('镜 河 湾', 0, 0);
      ctx.fillStyle = 'rgba(224, 249, 247, 0.82)'; ctx.fillText('镜 河 湾', 0, 0);
      ctx.restore();
      // 桥名
      ctx.textAlign = 'left';
      ctx.font = `800 13.5px ${FONT}`;
      ctx.lineWidth = 3.6; ctx.strokeStyle = 'rgba(20, 16, 46, 0.85)';
      ctx.strokeText('霓虹大桥', (1640) * k, (1078) * k);
      ctx.fillStyle = '#8ff0ee';
      ctx.fillText('霓虹大桥', (1640) * k, (1078) * k);
    }
    ctx.restore();

    // 地标徽章与名称
    const R = mini ? 20 : 15;
    for (const lm of D.landmarks) {
      const x = lm.x * k, y = lm.y * k;
      // 外圈光晕
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = lm.color;
      ctx.beginPath(); ctx.arc(x, y, R * 1.55, 0, U.TAU); ctx.fill();
      ctx.restore();
      // 徽章
      ctx.fillStyle = '#1a1638';
      ctx.beginPath(); ctx.arc(x, y, R + Math.max(1.5, 3.2 * k * 2), 0, U.TAU); ctx.fill();
      ctx.fillStyle = lm.color;
      ctx.beginPath(); ctx.arc(x, y, R, 0, U.TAU); ctx.fill();
      const g = ctx.createLinearGradient(0, y - R, 0, y + R);
      g.addColorStop(0, 'rgba(255,255,255,0.32)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(35,20,54,0.28)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#2a1c3d';
      ctx.font = `900 ${mini ? 21 : 16}px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(NRT.QUEST_ICONS[lm.id] || lm.icon || lm.name[0], x, y + 1);
      // 名称
      const lp = LANDMARK_LABEL_POS[lm.id] || { dx: 0, dy: 1, align: 'center' };
      const fs = mini ? 19.5 : 16.5;
      const off = R + (mini ? 11 : 9);
      let lx = x, ly = y;
      if (lp.dy === 1) ly = y + off + fs * 0.35;
      else if (lp.dy === -1) ly = y - off - fs * 0.35;
      else ly = y + 1;
      if (lp.dx === 1) { lx = x + off; ctx.textAlign = 'left'; }
      else if (lp.dx === -1) { lx = x - off; ctx.textAlign = 'right'; }
      else ctx.textAlign = 'center';
      ctx.font = `800 ${fs}px ${FONT}`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = mini ? 5 : 4.2; ctx.strokeStyle = 'rgba(18, 14, 44, 0.92)';
      ctx.strokeText(lm.name, lx, ly);
      ctx.fillStyle = '#fff4df';
      ctx.fillText(lm.name, lx, ly);
    }

    // 全图指南针与说明
    if (!mini) {
      const cx = W - 56, cy = 58;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(20, 16, 46, 0.72)';
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, U.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 209, 113, 0.68)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#7fe7ef';
      ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255, 241, 214, 0.62)';
      ctx.beginPath(); ctx.moveTo(0, 21); ctx.lineTo(6, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd071'; ctx.font = '900 12px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('N', 0, -36);
      ctx.restore();
      // 左下角图例标识
      ctx.save();
      ctx.fillStyle = 'rgba(20, 16, 46, 0.72)';
      U.roundRect(ctx, 16, H - 46, 206, 30, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 209, 113, 0.34)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#ffe6b4'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('霓虹河谷小镇 · 黄昏巡游导览图', 28, H - 30.5);
      ctx.restore();
    }
    // 内边框
    ctx.strokeStyle = 'rgba(255, 209, 113, 0.22)'; ctx.lineWidth = 2;
    U.roundRect(ctx, 3, 3, W - 6, H - 6, 10); ctx.stroke();
    ctx.restore();
  }

  class Hud {
    constructor(D, journey, life, callbacks) {
      this.D = D; this.journey = journey; this.life = life; this.cb = callbacks || {};
      const $ = (id) => document.getElementById(id);
      this.el = {
        hud: $('hud'), clockLabel: $('clockLabel'), districtLabel: $('districtLabel'), areaHint: $('areaHint'),
        coinCount: $('coinCount'), cardCount: $('cardCount'),
        minimap: $('minimap'), miniTip: $('miniTip'), questStep: $('questStep'), questReward: $('questReward'),
        questTitle: $('questTitle'), questObjective: $('questObjective'), questDist: $('questDist'), questGiver: $('questGiver'),
        questProgress: $('questProgress'), prompt: $('prompt'), promptKey: $('promptKey'), promptText: $('promptText'), promptSub: $('promptSub'),
        banner: $('banner'), bannerKicker: $('bannerKicker'), bannerTitle: $('bannerTitle'), bannerSub: $('bannerSub'),
        toasts: $('toasts'), speedo: $('speedo'), speedVal: $('speedVal'), gearLabel: $('gearLabel'), speedoGauge: $('speedoGauge'),
        dialog: $('dialog'), portrait: $('portrait'), dialogName: $('dialogName'), dialogRole: $('dialogRole'),
        dialogLines: $('dialogLines'), dialogAction: $('dialogAction'), dialogActionRow: null, dialogTag: null,
        completion: $('completion'), completionBadge: $('completionBadge'), completionTitle: $('completionTitle'),
        completionDone: $('completionDone'), completionReward: $('completionReward'), completionNextLabel: $('completionNextLabel'),
        completionNext: $('completionNext'), completionHint: $('completionHint'),
        fullmap: $('fullmap'), fullmapCanvas: $('fullmapCanvas'), fullmapClose: $('fullmapClose'),
        mapModeBtn: $('mapModeBtn'), btnMap: $('btnMap'), btnMute: $('btnMute'), btnHelp: $('btnHelp')
      };
      this.el.dialogActionRow = this.el.dialog.querySelector('.dialog-action');
      this.el.dialogTag = this.el.dialog.querySelector('.dialog-tag');
      this.miniCtx = this.el.minimap.getContext('2d');
      this.fullCtx = this.el.fullmapCanvas.getContext('2d');
      this.gaugeCtx = this.el.speedoGauge.getContext('2d');
      this.miniBase = document.createElement('canvas'); this.miniBase.width = 524; this.miniBase.height = 360;
      paintMapBase(this.miniBase, D, 'mini');
      this.fullBase = document.createElement('canvas'); this.fullBase.width = 960; this.fullBase.height = 660;
      paintMapBase(this.fullBase, D, 'full');
      this.fullmapOpen = false;
      this._bannerRef = null; this._toastKey = ''; this._dialogKey = ''; this._completionKey = '';
      this._lastGauge = -1; this._muted = false; this._mapTick = 0;
      const self = this;
      const bind = function (el, fn) { if (el) el.addEventListener('click', function (e) { e.preventDefault(); fn(); }); };
      bind(this.el.mapModeBtn, function () { if (self.cb.toggleMap) self.cb.toggleMap(); });
      bind(this.el.btnMap, function () { if (self.cb.toggleMap) self.cb.toggleMap(); });
      bind(this.el.btnMute, function () { if (self.cb.toggleMute) self.cb.toggleMute(); });
      bind(this.el.btnHelp, function () { if (self.cb.toggleHelp) self.cb.toggleHelp(); });
      bind(this.el.fullmapClose, function () { if (self.cb.closeMap) self.cb.closeMap(); });
      this.el.fullmap.addEventListener('click', function (e) { if (e.target === self.el.fullmap && self.cb.closeMap) self.cb.closeMap(); });
    }

    showHud(v) { this.el.hud.classList.toggle('hidden', !v); }
    setMuted(v) { this._muted = v; this.el.btnMute.textContent = v ? '静音中 N' : '声音 N'; }
    setFullMap(open) {
      this.fullmapOpen = !!open;
      this.el.fullmap.classList.toggle('hidden', !open);
    }

    setPromptVisible() {}

    update(state) {
      const D = this.D, J = this.journey, el = this.el;
      const ent = state.driving ? state.car : state.player;
      // 品牌区
      el.districtLabel.textContent = state.district || D.getDistrict(ent.x, ent.y);
      el.areaHint.textContent = AREA_HINTS[state.district] || '霓虹河谷 · 镜河畔';
      el.coinCount.textContent = String(J.coins);
      el.cardCount.textContent = J.cardsCollected() + '/' + J.cards.length;
      el.clockLabel.textContent = '18:42 黄昏';

      // 委托面板
      const q = J.activeQuest();
      const totalReward = J.quests.reduce(function (a, x) { return a + x.reward; }, 0);
      if (q) {
        const lm = J.landmarkMap[q.landmarkId];
        const t = J.target();
        const dist = Math.hypot(ent.x - t.x, ent.y - t.y);
        el.questStep.textContent = '第 ' + (J.stage + 1) + ' / ' + J.quests.length + ' 站';
        el.questReward.textContent = '★ ' + q.reward + ' 星币';
        el.questTitle.textContent = q.title;
        el.questObjective.textContent = q.objective;
        el.questDist.textContent = '目标 · ' + (J.route ? Math.max(1, Math.round(J.route.length)) + 'm 路线' : Math.round(dist) + 'm');
        el.questGiver.textContent = (q.giver ? '委托人 · ' + q.giver : '目的地 · ' + lm.name);
        let dots = '';
        for (let i = 0; i < J.quests.length; i++) dots += '<span class="qdot ' + (i < J.stage ? 'done' : (i === J.stage ? 'now' : '')) + '"></span>';
        dots += '<span class="q-label">已完成 ' + J.stage + '/' + J.quests.length + '</span>';
        if (el.questProgress.dataset.key !== dots) { el.questProgress.innerHTML = dots; el.questProgress.dataset.key = dots; }
      } else {
        el.questStep.textContent = '巡游完成 · ' + J.quests.length + ' / ' + J.quests.length;
        el.questReward.textContent = '★ ' + totalReward + ' 总奖励';
        el.questTitle.textContent = '黄昏巡游 · 圆满落幕';
        el.questObjective.textContent = '六处地标灯火齐明。继续自由探索霓虹河谷，拾起剩下的明信片吧。';
        el.questDist.textContent = '自由探索中';
        el.questGiver.textContent = '点灯人 · 感谢你';
        let dots = '';
        for (let i = 0; i < J.quests.length; i++) dots += '<span class="qdot done"></span>';
        dots += '<span class="q-label">全部完成 ' + J.quests.length + '/' + J.quests.length + '</span>';
        if (el.questProgress.dataset.key !== dots) { el.questProgress.innerHTML = dots; el.questProgress.dataset.key = dots; }
      }

      // 横幅
      const b = (this.fullmapOpen || J.completion) ? null : J.banner;
      if (!b) {
        el.banner.classList.add('hidden'); this._bannerRef = null;
      } else {
        if (this._bannerRef !== b) {
          this._bannerRef = b;
          el.bannerKicker.textContent = b.kind === 'quest' ? 'NEW QUEST · 新委托' : 'ARRIVAL · 抵达地标';
          el.bannerTitle.textContent = b.title;
          el.bannerSub.textContent = b.sub || '';
          el.banner.className = 'banner' + (b.kind === 'quest' ? ' quest' : '');
          el.banner.style.animation = 'none';
          void el.banner.offsetWidth;
          el.banner.style.animation = '';
        }
      }

      // 浮层提示
      const tkey = J.toasts.map(function (t) { return t.id; }).join(',');
      if (tkey !== this._toastKey) {
        this._toastKey = tkey;
        el.toasts.innerHTML = J.toasts.map(function (t) {
          return '<div class="toast"><i style="background:' + t.color + ';color:' + t.color + '"></i>' + t.text + '</div>';
        }).join('');
      }

      // 对话
      const dlg = J.dialog;
      el.dialog.classList.toggle('hidden', !dlg);
      if (dlg) {
        const dkey = dlg.npcId + '|' + dlg.action + '|' + dlg.lines.join('|');
        if (dkey !== this._dialogKey) {
          this._dialogKey = dkey;
          el.dialogName.textContent = dlg.name;
          el.dialogRole.textContent = dlg.role;
          el.dialogLines.innerHTML = dlg.lines.map(function (l) { return '<p>' + l + '</p>'; }).join('');
          el.dialogAction.textContent = dlg.action ? dlg.actionText : '收起对话';
          el.dialogTag.textContent = dlg.action ? '委托对话' : '风物对白';
          this.drawPortrait(dlg);
        }
        el.dialogActionRow.style.display = '';
      } else {
        this._dialogKey = '';
      }

      // 完成卡
      const comp = J.completion;
      el.completion.classList.toggle('hidden', !comp);
      if (comp) {
        const ckey = comp.title + '|' + comp.allDone + '|' + comp.reward;
        if (ckey !== this._completionKey) {
          this._completionKey = ckey;
          el.completionBadge.textContent = comp.allDone ? '终章 · FINAL CLEAR' : '委托完成 · QUEST CLEAR';
          el.completionTitle.textContent = comp.allDone ? '黄昏巡游 · 圆满落幕' : comp.quest.title;
          el.completionDone.textContent = comp.allDone
            ? (comp.done + ' 六处地标的灯火在镜河上连成一条金线，整座小镇都在为你亮灯。')
            : comp.done;
          el.completionReward.textContent = '+' + comp.reward;
          el.completionNextLabel.textContent = comp.allDone ? '巡游落幕' : '下一站';
          el.completionNext.innerHTML = comp.allDone
            ? '继续自由探索 · 收集剩余明信片 · 欣赏黄昏灯火'
            : '<b>' + comp.nextName + '</b> · ' + comp.nextHint;
          el.completionHint.textContent = comp.allDone ? '收起卡片 · 继续探索霓虹河谷' : '收下奖励 · 前往下一站';
        }
      } else {
        this._completionKey = '';
      }

      // 互动提示：对话/完成卡/全图打开时让位
      let pr = J.getPrompt(state);
      if (dlg || comp || this.fullmapOpen) pr = null;
      if (pr) {
        el.prompt.classList.remove('hidden');
        el.prompt.classList.toggle('soft', pr.tone === 'soft');
        el.promptKey.textContent = pr.key || 'E';
        el.promptText.textContent = pr.text;
        el.promptSub.textContent = pr.sub || '';
        el.promptSub.style.display = pr.sub ? '' : 'none';
      } else {
        el.prompt.classList.add('hidden');
      }

      // 驾驶仪表
      const showSpeed = !!state.driving && !dlg && !comp && !this.fullmapOpen;
      el.speedo.classList.toggle('hidden', !showSpeed);
      if (showSpeed) {
        const kmh = Math.round(Math.abs(state.car.speed * NRT.CAR.kmh));
        el.speedVal.textContent = String(kmh);
        el.gearLabel.textContent = state.car.gear || 'D 前进';
        const tick = Math.round(kmh / 2);
        if (tick !== this._lastGauge) { this._lastGauge = tick; this.drawGauge(kmh); }
      }

      // 小地图每帧更新，全图按需
      this.drawMini(state);
      if (this.fullmapOpen) this.drawFull(state);
    }

    drawGauge(kmh) {
      const g = this.gaugeCtx, S = 256, cx = 128, cy = 130, R = 102;
      g.clearRect(0, 0, S, S);
      // 底盘
      g.fillStyle = 'rgba(20, 16, 48, 0.86)';
      g.beginPath(); g.arc(cx, cy, 118, 0, U.TAU); g.fill();
      g.strokeStyle = 'rgba(255, 214, 150, 0.34)'; g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, 116, 0, U.TAU); g.stroke();
      const start = Math.PI * 0.75, sweep = Math.PI * 1.5;
      // 轨道
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(255, 241, 214, 0.12)'; g.lineWidth = 15;
      g.beginPath(); g.arc(cx, cy, R, start, start + sweep); g.stroke();
      // 进度
      const frac = U.clamp(kmh / 95, 0, 1);
      const grd = g.createLinearGradient(0, 0, S, S);
      grd.addColorStop(0, '#7fe7ef'); grd.addColorStop(0.5, '#ffd071'); grd.addColorStop(1, '#ff7967');
      g.strokeStyle = grd; g.lineWidth = 15;
      g.beginPath(); g.arc(cx, cy, R, start, start + Math.max(0.001, sweep * frac)); g.stroke();
      // 刻度
      for (let i = 0; i <= 10; i++) {
        const a = start + sweep * (i / 10);
        const r1 = R - 24, r2 = R - 16 - (i % 2 === 0 ? 5 : 0);
        g.strokeStyle = i % 2 === 0 ? 'rgba(255, 232, 190, 0.78)' : 'rgba(255, 232, 190, 0.36)';
        g.lineWidth = i % 2 === 0 ? 4 : 2.5;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke();
      }
      // 指针
      const na = start + sweep * U.clamp((kmh + 6) / 108, 0, 1);
      g.strokeStyle = '#fff1d2'; g.lineWidth = 4.5; g.lineCap = 'round';
      g.shadowColor = 'rgba(255, 190, 110, 0.8)'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(cx - Math.cos(na) * 12, cy - Math.sin(na) * 12); g.lineTo(cx + Math.cos(na) * 74, cy + Math.sin(na) * 74); g.stroke();
      g.shadowBlur = 0;
      g.fillStyle = '#ffd071'; g.beginPath(); g.arc(cx, cy, 7, 0, U.TAU); g.fill();
      g.fillStyle = '#3a2947'; g.beginPath(); g.arc(cx, cy, 3.2, 0, U.TAU); g.fill();
    }

    drawPortrait(dlg) {
      const c = this.el.portrait, g = c.getContext('2d'), W = c.width, H = c.height;
      g.clearRect(0, 0, W, H);
      const bg = g.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#684486'); bg.addColorStop(0.55, '#3c2e70'); bg.addColorStop(1, '#211c4a');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // 装饰光晕与星点
      U.glowCircle(g, 132, 74, 88, dlg.accent || '#ffd071', 0.42);
      U.glowCircle(g, 42, 130, 60, '#ff8b78', 0.3);
      g.fillStyle = 'rgba(255, 241, 214, 0.5)';
      const rr = U.mulberry32(0x9911 + (dlg.name ? dlg.name.charCodeAt(0) : 0));
      for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(rr() * W, rr() * H * 0.7, 1.2 + rr() * 1.6, 0, U.TAU); g.fill(); }
      // 半身
      const jacket = dlg.jacket || '#ff8770';
      g.fillStyle = U.shade(jacket, -0.15);
      U.roundRect(g, 34, 140, 124, 80, 34); g.fill();
      g.fillStyle = jacket;
      U.roundRect(g, 42, 138, 108, 74, 30); g.fill();
      g.fillStyle = 'rgba(255, 236, 200, 0.24)';
      U.roundRect(g, 46, 140, 100, 12, 6); g.fill();
      g.fillStyle = dlg.accent || '#ffd071';
      g.beginPath(); g.moveTo(78, 140); g.lineTo(114, 140); g.lineTo(96, 170); g.closePath(); g.fill();
      // 脖子
      g.fillStyle = U.shade(dlg.skin || '#ffd6b8', -0.12);
      U.roundRect(g, 82, 122, 28, 26, 8); g.fill();
      // 头
      const skin = dlg.skin || '#ffd6b8';
      g.fillStyle = skin;
      g.beginPath(); g.ellipse(96, 86, 37, 40, 0, 0, U.TAU); g.fill();
      g.strokeStyle = 'rgba(52, 32, 54, 0.35)'; g.lineWidth = 2.5; g.stroke();
      // 头发
      const hair = dlg.hair || '#3d8b91';
      g.fillStyle = hair;
      g.beginPath(); g.arc(96, 86, 39, Math.PI * 0.98, Math.PI * 2.02); g.quadraticCurveTo(118, 68, 96, 62); g.quadraticCurveTo(72, 66, 57, 86); g.closePath(); g.fill();
      g.beginPath(); g.ellipse(61, 98, 11, 21, 0.18, 0, U.TAU); g.fill();
      g.beginPath(); g.ellipse(131, 98, 11, 21, -0.18, 0, U.TAU); g.fill();
      // 帽子（阿葵的小橘帽）
      if (dlg.npcId === 'akui') {
        g.fillStyle = '#ff8069';
        g.beginPath(); g.ellipse(96, 58, 44, 12, -0.05, 0, U.TAU); g.fill();
        g.beginPath(); g.moveTo(64, 58); g.quadraticCurveTo(72, 32, 96, 32); g.quadraticCurveTo(122, 34, 128, 58); g.closePath(); g.fill();
        g.fillStyle = '#ffd071'; g.fillRect(68, 48, 56, 7);
      }
      // 五官
      g.fillStyle = '#33263e';
      g.beginPath(); g.ellipse(82, 90, 4.2, 5.6, 0, 0, U.TAU); g.ellipse(110, 90, 4.2, 5.6, 0, 0, U.TAU); g.fill();
      g.fillStyle = '#fff9ee';
      g.beginPath(); g.arc(80.5, 88, 1.5, 0, U.TAU); g.arc(108.5, 88, 1.5, 0, U.TAU); g.fill();
      g.strokeStyle = '#5a3346'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.arc(96, 103, 10, 0.2, Math.PI - 0.2); g.stroke();
      g.fillStyle = 'rgba(240, 122, 112, 0.42)';
      g.beginPath(); g.ellipse(73, 102, 7, 4, 0, 0, U.TAU); g.ellipse(119, 102, 7, 4, 0, 0, U.TAU); g.fill();
      // 阿葵的纸灯笼
      if (dlg.npcId === 'akui') {
        g.strokeStyle = '#d6b184'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(154, 26); g.lineTo(154, 72); g.stroke();
        U.glowCircle(g, 154, 104, 40, '#ffcf70', 0.6);
        g.fillStyle = '#ff7967';
        g.beginPath(); g.ellipse(154, 104, 17, 24, 0, 0, U.TAU); g.fill();
        g.fillStyle = 'rgba(255, 240, 190, 0.62)';
        g.beginPath(); g.ellipse(148, 98, 5.5, 11, -0.2, 0, U.TAU); g.fill();
        g.fillStyle = '#ffd071'; g.fillRect(146, 78, 16, 6); g.fillRect(146, 124, 16, 6);
      }
      // 边框内阴影
      g.strokeStyle = 'rgba(20, 14, 44, 0.45)'; g.lineWidth = 10; g.strokeRect(0, 0, W, H);
    }

    // ---------------- 小地图 ----------------
    drawMini(state) {
      const c = this.miniCtx, W = this.el.minimap.width, H = this.el.minimap.height;
      const k = W / NRT.WORLD.width;
      c.clearRect(0, 0, W, H);
      c.drawImage(this.miniBase, 0, 0, W, H);
      this._drawDynamicMap(c, W, H, k, state, true);
    }

    drawFull(state) {
      const c = this.fullCtx, W = this.el.fullmapCanvas.width, H = this.el.fullmapCanvas.height;
      const k = W / NRT.WORLD.width;
      c.clearRect(0, 0, W, H);
      c.drawImage(this.fullBase, 0, 0);
      this._drawDynamicMap(c, W, H, k, state, false);
    }

    _drawDynamicMap(c, W, H, k, state, mini) {
      const J = this.journey, D = this.D, clock = state.clock || 0;
      const ent = state.driving ? state.car : state.player;
      // 当前路线
      if (J.route && J.route.points && J.route.points.length > 1) {
        const pts = J.route.points.map(function (p) { return [p[0] * k, p[1] * k]; });
        c.save();
        c.lineJoin = 'round'; c.lineCap = 'round';
        U.polyPath(c, pts, false);
        c.strokeStyle = 'rgba(20, 14, 42, 0.86)'; c.lineWidth = mini ? 12 : 10; c.stroke();
        U.polyPath(c, pts, false);
        c.strokeStyle = '#ffd36e'; c.lineWidth = mini ? 7 : 5.5; c.shadowColor = '#ffbe6a'; c.shadowBlur = mini ? 10 : 8; c.stroke();
        c.shadowBlur = 0;
        c.setLineDash([mini ? 12 : 10, mini ? 16 : 13]);
        c.lineDashOffset = -clock * 34;
        U.polyPath(c, pts, false);
        c.strokeStyle = 'rgba(255, 250, 226, 0.92)'; c.lineWidth = mini ? 2.6 : 2.1; c.stroke();
        c.restore();
      }
      // 未拾取明信片
      for (const card of J.cards) {
        if (card.collected) continue;
        const x = card.x * k, y = card.y * k, r = mini ? 6 : 5;
        c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
        c.fillStyle = '#ff9ec7'; c.strokeStyle = '#2a1d45'; c.lineWidth = 2.5;
        c.fillRect(-r, -r, r * 2, r * 2); c.strokeRect(-r, -r, r * 2, r * 2);
        c.fillStyle = '#fff0d2'; c.fillRect(-r * 0.34, -r * 0.34, r * 0.68, r * 0.68);
        c.restore();
      }
      // 镇上行驶车辆
      const cars = this.life.trafficCars();
      for (const tc of cars) {
        this._drawMapCar(c, tc.x * k, tc.y * k, tc.heading, tc.color, mini, false);
      }
      // 玩家的小橘（步行时也显示车的位置）
      this._drawMapCar(c, state.car.x * k, state.car.y * k, state.car.heading, '#ff8c5c', mini, true);
      // 目标标记
      const target = J.target();
      if (target) {
        const tx = target.x * k, ty = target.y * k;
        const pulse = 0.5 + 0.5 * Math.sin(clock * 3.2);
        const R = (mini ? 20 : 18) + pulse * 4;
        c.save();
        U.glowCircle(c, tx, ty, mini ? 34 : 32, '#ffd071', 0.36);
        c.strokeStyle = 'rgba(255, 226, 150, ' + (0.92 - pulse * 0.4) + ')'; c.lineWidth = mini ? 3.6 : 3;
        c.beginPath(); c.arc(tx, ty, R, 0, U.TAU); c.stroke();
        c.shadowColor = '#ffcf70'; c.shadowBlur = mini ? 12 : 10;
        c.fillStyle = '#ffe08a';
        U.starPath(c, tx, ty, mini ? 15 : 13, mini ? 6.2 : 5.4, 5, -Math.PI / 2); c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = '#5b3244'; c.lineWidth = 2.4; c.stroke();
        c.restore();
      }
      // 玩家标记
      const px = state.player.x * k, py = state.player.y * k;
      const heading = state.driving ? state.car.heading : (state.player.facing || 0);
      c.save();
      c.translate(px, py); c.rotate(heading);
      U.glowCircle(c, 0, 0, mini ? 22 : 20, '#7fe7ef', 0.45);
      c.fillStyle = '#fff6df'; c.strokeStyle = '#1c173a'; c.lineWidth = mini ? 4.6 : 3.6; c.lineJoin = 'round';
      const s = mini ? 14 : 12;
      c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.72, -s * 0.66); c.lineTo(-s * 0.34, 0); c.lineTo(-s * 0.72, s * 0.66); c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = '#ff8069'; c.beginPath(); c.arc(0, 0, mini ? 3.6 : 3.2, 0, U.TAU); c.fill();
      c.restore();
      if (!mini) {
        // 全图标注“你的位置”
        c.save();
        c.font = `800 16px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 5; c.strokeStyle = 'rgba(18, 14, 44, 0.9)'; c.strokeText('你的位置', px, py - 28);
        c.fillStyle = '#8ff0ee'; c.fillText('你的位置', px, py - 28);
        c.restore();
      }
    }

    _drawMapCar(c, x, y, heading, color, mini, isPlayerCar) {
      c.save();
      c.translate(x, y); c.rotate(heading || 0);
      const L = mini ? 16 : 16, Wd = mini ? 10 : 10;
      c.fillStyle = 'rgba(18, 14, 42, 0.82)';
      U.roundRect(c, -L / 2 - 2.4, -Wd / 2 - 2.4, L + 4.8, Wd + 4.8, 4); c.fill();
      c.fillStyle = color || '#ff8c5c';
      U.roundRect(c, -L / 2, -Wd / 2, L, Wd, 3); c.fill();
      c.fillStyle = 'rgba(255, 246, 224, 0.82)';
      U.roundRect(c, -L * 0.18, -Wd * 0.3, L * 0.42, Wd * 0.6, 1.6); c.fill();
      if (isPlayerCar) {
        c.strokeStyle = '#ffe6b0'; c.lineWidth = 2.2;
        U.roundRect(c, -L / 2, -Wd / 2, L, Wd, 3); c.stroke();
      }
      c.restore();
    }
  }

  NRT.Hud = Hud;
  NRT.MapPainting = { paintMapBase: paintMapBase };
})(window.NRT = window.NRT || {});