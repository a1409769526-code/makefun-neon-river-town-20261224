// 霓虹河谷小镇 · 委托链、对话与路线导航
// 六站地标委托（集市阿葵 → 钟楼 → 车站 → 农场 → 观景台 → 灯塔），
// 用路网图 A* 规划金色路线，管理对话、完成卡、明信片与星币奖励。
(function (NRT) {
  'use strict';
  const U = NRT.Utils;

  function nearestNode(D, x, y) {
    const nodes = D.graph.nodes;
    let best = -1, bd = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const d = (nodes[i].x - x) * (nodes[i].x - x) + (nodes[i].y - y) * (nodes[i].y - y);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function astar(D, startIdx, goalIdx) {
    if (startIdx < 0 || goalIdx < 0) return null;
    if (startIdx === goalIdx) return [startIdx];
    const nodes = D.graph.nodes;
    const goal = nodes[goalIdx];
    const open = new U.MinHeap();
    const g = new Map(), came = new Map(), closed = new Set();
    g.set(startIdx, 0);
    open.push(startIdx, Math.hypot(nodes[startIdx].x - goal.x, nodes[startIdx].y - goal.y));
    let guard = 0;
    while (open.size > 0 && guard++ < 6000) {
      const top = open.pop();
      const u = top.node;
      if (closed.has(u)) continue;
      closed.add(u);
      if (u === goalIdx) break;
      const gu = g.get(u) || 0;
      const adj = nodes[u].adj;
      for (let i = 0; i < adj.length; i++) {
        const e = adj[i];
        if (closed.has(e.to)) continue;
        const ng = gu + e.w;
        if (ng < (g.has(e.to) ? g.get(e.to) : Infinity)) {
          g.set(e.to, ng);
          came.set(e.to, u);
          const h = Math.hypot(nodes[e.to].x - goal.x, nodes[e.to].y - goal.y);
          open.push(e.to, ng + h);
        }
      }
    }
    if (!came.has(goalIdx)) return null;
    const path = [goalIdx];
    let cur = goalIdx, n = 0;
    while (cur !== startIdx && n++ < 400) {
      cur = came.get(cur);
      if (cur == null) return null;
      path.push(cur);
    }
    path.reverse();
    return path;
  }

  function simplify(pts) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p) continue;
      if (out.length) {
        const q = out[out.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5) continue;
      }
      out.push([p[0], p[1]]);
    }
    // 去掉几乎共线的中间点，让路线更流畅
    if (out.length > 2) {
      const res = [out[0]];
      for (let i = 1; i < out.length - 1; i++) {
        const a = res[res.length - 1], b = out[i], c = out[i + 1];
        const abx = b[0] - a[0], aby = b[1] - a[1], bcx = c[0] - b[0], bcy = c[1] - b[1];
        const lab = Math.hypot(abx, aby), lbc = Math.hypot(bcx, bcy);
        if (lab < 1 || lbc < 1) continue;
        const cross = Math.abs(abx * bcy - aby * bcx) / (lab * lbc);
        const dot = (abx * bcx + aby * bcy) / (lab * lbc);
        if (cross < 0.035 && dot > 0.9 && lab + lbc < 160) continue;
        res.push(b);
      }
      res.push(out[out.length - 1]);
      return res;
    }
    return out;
  }

  // 从 from 到 target 的完整折线路线：利用路网 A*，并为集市内部走廊做安全绕行
  function computeRoute(D, from, target, stage, landmarkId) {
    const fx = from.x, fy = from.y;
    const insidePlaza = fx > 1150 && fx < 1538 && fy > 1470 && fy < 1736;
    let startExtra = [], endExtra = [], direct = false;
    if (stage === 0) {
      if (insidePlaza && fy > 1548) direct = true;
      else endExtra = [[1500, 1582], [1374, 1596], [target.x, target.y]];
    } else if (landmarkId === 'market') {
      if (insidePlaza) startExtra = [[1500, 1582]];
      else endExtra = [[1500, 1582], [1374, 1596], [target.x, target.y]];
    } else {
      if (insidePlaza) startExtra = [[1500, 1582]];
      endExtra = [[target.x, target.y]];
    }
    const distDirect = Math.hypot(target.x - fx, target.y - fy);
    let pts;
    if (direct || (startExtra.length === 0 && endExtra.length === 1 && distDirect < 210)) {
      pts = [[fx, fy], [target.x, target.y]];
    } else {
      const startAnchor = startExtra.length ? startExtra[startExtra.length - 1] : [fx, fy];
      const endAnchor = endExtra.length ? endExtra[0] : [target.x, target.y];
      const ns = nearestNode(D, startAnchor[0], startAnchor[1]);
      const ne = nearestNode(D, endAnchor[0], endAnchor[1]);
      const nodePath = astar(D, ns, ne);
      pts = [[fx, fy]];
      for (const p of startExtra) pts.push(p);
      if (nodePath) {
        const nodes = D.graph.nodes;
        const startNodeIdx = (startExtra.length && nodes[ns]) ? -1 : 0;
        for (let i = 0; i < nodePath.length; i++) {
          // 如果起始锚点就是节点本身，重复点交给 simplify 处理
          const n = nodes[nodePath[i]];
          pts.push([n.x, n.y]);
        }
        for (const p of endExtra) pts.push(p);
      } else {
        for (const p of endExtra) pts.push(p);
      }
    }
    pts = simplify(pts);
    let length = 0;
    for (let i = 0; i < pts.length - 1; i++) length += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    return { points: pts, length: length, stage: stage, landmarkId: landmarkId, targetX: target.x, targetY: target.y };
  }

  class Journey {
    constructor(D) {
      this.D = D;
      this.quests = D.quests;
      this.landmarkMap = {};
      for (const lm of D.landmarks) this.landmarkMap[lm.id] = lm;
      this.npcMap = {};
      for (const n of D.namedNpcs) this.npcMap[n.id] = n;
      this.reset();
    }

    reset() {
      this.stage = 0;
      this.completed = this.quests.map(function () { return false; });
      this.coins = 0;
      this.cards = this.D.postcards.map(function (p) {
        return { id: p.id, name: p.name || '河畔明信片', x: p.x, y: p.y, collected: false };
      });
      this.dialog = null;
      this.completion = null;
      this.banner = null;
      this.toasts = [];
      this._toastId = 1;
      this.route = null;
      this.routeTimer = 0;
      this.routeFrom = null;
      this.routeStage = -1;
      this.arrivedStage = -1;
      this.allDone = false;
      this.walked = 0;
      this.driven = 0;
    }

    activeQuest() { return this.stage < this.quests.length ? this.quests[this.stage] : null; }
    activeLandmark() { const q = this.activeQuest(); return q ? this.landmarkMap[q.landmarkId] : null; }
    activeLandmarkId() { const q = this.activeQuest(); return q ? q.landmarkId : null; }
    completedCount() { let n = 0; for (const c of this.completed) if (c) n++; return n; }
    cardsCollected() { let n = 0; for (const c of this.cards) if (c.collected) n++; return n; }
    totalDistanceTo(q) { return q ? q + '/' + this.quests.length : '6/6'; }

    target() {
      if (this.stage >= this.quests.length) return null;
      if (this.stage === 0) {
        const akui = this.npcMap.akui || this.D.namedNpcs[0];
        return { x: akui.x, y: akui.y, radius: 88, name: '河畔集市', landmarkId: 'market' };
      }
      const lm = this.activeLandmark();
      return { x: lm.targetX, y: lm.targetY, radius: lm.radius, name: lm.name, landmarkId: lm.id };
    }

    nearestNpc(ent, radius) {
      let best = null, bd = radius == null ? Infinity : radius;
      for (const n of this.D.namedNpcs) {
        const d = Math.hypot(n.x - ent.x, n.y - ent.y);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    }

    pushToast(text, color) {
      this.toasts.push({ id: this._toastId++, text: text, color: color || '#ffe6b4', t: 3.4, life: 3.4 });
      if (this.toasts.length > 4) this.toasts.shift();
    }

    openDialog(npcId, audio) {
      const npc = this.npcMap[npcId];
      if (!npc) return;
      const base = this.D.namedDialog[npcId] || ['今晚的河谷，风里都是面包和河水的味道。', '慢慢走，别错过每一盏灯。'];
      if (npcId === 'akui' && this.stage === 0) {
        this.dialog = {
          npcId: npcId, name: npc.name, role: npc.role, accent: '#ffd071', jacket: npc.jacket,
          lines: ['嘿，点灯人！今晚的黄昏巡游就要开始啦。', '帮我把六处地标的灯都点亮吧——先去北岸的暮光钟楼校准钟摆。'],
          action: 'accept', actionText: this.quests[0].action, pages: 1,
          index: 0
        };
      } else {
        this.dialog = {
          npcId: npcId, name: npc.name, role: npc.role, accent: npc.accent || '#ffd071', jacket: npc.jacket,
          lines: base.slice(0, 2), action: null, actionText: '', pages: 1, index: 0
        };
      }
      if (audio) audio.sfx('talk');
    }

    // 场景中可显示的浮动名字/状态
    npcMark(npcId) {
      if (this.stage === 0 && npcId === 'akui') return { active: true, text: '接取委托' };
      if (this.stage > 0 && this.stage < this.quests.length && this.quests[this.stage].giver === this.npcMap[npcId] && this.npcMap[npcId].name) return { active: false, text: '委托' };
      return { active: false, text: '对白' };
    }

    getPrompt(state) {
      if (this.completion) {
        return { key: 'E', text: this.completion.allDone ? '收起卡片 · 继续探索霓虹河谷' : '收下奖励 · 前往下一站', tone: 'gold' };
      }
      if (this.dialog) {
        return this.dialog.action ? { key: 'E', text: this.dialog.actionText, tone: 'gold' } : { key: 'E', text: '收起对话', tone: 'soft' };
      }
      const ent = state.driving ? state.car : state.player;
      if (this.stage < this.quests.length) {
        const t = this.target();
        const d = Math.hypot(ent.x - t.x, ent.y - t.y);
        if (this.stage === 0) {
          if (d < 112) return { key: 'E', text: '与阿葵交谈 · 接取委托', tone: 'gold' };
        } else if (d < t.radius + 16) {
          const q = this.quests[this.stage];
          const isFinal = q.id === 'lighthouse';
          return {
            key: 'E',
            text: isFinal ? '点亮归航灯 · 完成黄昏巡游' : q.prompt.replace(/^E\s*/, ''),
            sub: '第 ' + (this.stage + 1) + '/6 站 · 奖励 +' + q.reward + ' 星币',
            tone: 'gold'
          };
        }
      }
      const npc = this.nearestNpc(ent, 82);
      if (npc) return { key: 'E', text: '与' + npc.name + '聊聊', tone: 'soft' };
      return null;
    }

    tryInteract(state) {
      const audio = state.audio;
      const ent = state.driving ? state.car : state.player;
      if (this.completion) {
        this.completion = null;
        if (audio) audio.sfx('map');
        this.routeTimer = 0;
        this.routeStage = -1;
        return true;
      }
      if (this.dialog) {
        if (this.dialog.action === 'accept') {
          this.dialog = null;
          const first = this.quests[0];
          this.completed[0] = true;
          this.coins += first.reward;
          this.stage = 1;
          const q = this.quests[1];
          this.banner = { kind: 'quest', title: '新委托 · ' + q.title, sub: q.objective, t: 4.4, life: 4.4 };
          this.pushToast('已接受委托 · 奖励 +' + first.reward + ' 星币', '#ffd071');
          this.pushToast('跟随金色路线，穿过霓虹大桥去北岸', '#ffe6b4');
          if (audio) audio.sfx('quest');
          this.routeTimer = 0;
          this.routeStage = -1;
        } else {
          this.dialog = null;
          if (audio) audio.sfx('map');
        }
        return true;
      }
      if (this.stage < this.quests.length) {
        const t = this.target();
        const d = Math.hypot(ent.x - t.x, ent.y - t.y);
        if (this.stage === 0) {
          if (d < 112) { this.openDialog('akui', audio); return true; }
        } else if (d < t.radius + 16) {
          this._completeCurrent(audio);
          return true;
        }
      }
      const npc = this.nearestNpc(ent, 82);
      if (npc) { this.openDialog(npc.id, audio); return true; }
      return false;
    }

    _completeCurrent(audio) {
      const q = this.quests[this.stage];
      this.completed[this.stage] = true;
      this.coins += q.reward;
      this.stage++;
      const allDone = this.stage >= this.quests.length;
      const nextQuest = allDone ? null : this.quests[this.stage];
      const nextLm = nextQuest ? this.landmarkMap[nextQuest.landmarkId] : null;
      this.completion = {
        quest: q, title: q.title, done: q.done, reward: q.reward, nextHint: q.nextHint,
        allDone: allDone, nextName: nextLm ? nextLm.name : '', nextLandmark: nextLm, t: 0
      };
      this.banner = null;
      this.allDone = allDone;
      this.pushToast('委托完成 · ' + q.title + '  +' + q.reward + ' 星币', '#ffd071');
      if (audio) audio.sfx(allDone ? 'finish' : 'quest');
      if (allDone) this.route = null;
      this.routeTimer = 0;
      this.routeStage = -1;
    }

    _pickupCards(state) {
      const ent = state.driving ? state.car : state.player;
      for (const card of this.cards) {
        if (card.collected) continue;
        if (Math.hypot(ent.x - card.x, ent.y - card.y) < 58) {
          card.collected = true;
          this.coins += 15;
          this.pushToast('拾到明信片「' + card.name + '」  +15 星币', '#8ef0ed');
          if (state.audio) state.audio.sfx('pickup');
        }
      }
    }

    _recompute(state, ent, force) {
      if (this.allDone) { this.route = null; return; }
      const t = this.target();
      if (!t) { this.route = null; return; }
      const near = this.routeFrom && Math.hypot(ent.x - this.routeFrom.x, ent.y - this.routeFrom.y) < 55;
      if (!force && this.route && this.routeStage === this.stage && near) return;
      this.route = computeRoute(this.D, ent, t, this.stage, this.activeLandmarkId());
      this.routeFrom = { x: ent.x, y: ent.y };
      this.routeStage = this.stage;
    }

    update(dt, state) {
      if (this.banner) {
        this.banner.t -= dt;
        if (this.banner.t <= 0) this.banner = null;
      }
      for (const t of this.toasts) t.t -= dt;
      while (this.toasts.length && this.toasts[0].t <= 0) this.toasts.shift();
      if (this.completion) this.completion.t += dt;

      const ent = state.driving ? state.car : state.player;
      const force = this.routeStage !== this.stage || !this.route;
      this.routeTimer -= dt;
      if (this.routeTimer <= 0 || force) {
        this.routeTimer = 0.28;
        if (force || !this.routeFrom || Math.hypot(ent.x - this.routeFrom.x, ent.y - this.routeFrom.y) > 58) {
          this._recompute(state, ent, true);
        }
      }

      // 到达地标横幅（每个阶段只提示一次）
      if (this.stage < this.quests.length && this.arrivedStage !== this.stage) {
        const t = this.target();
        const d = Math.hypot(ent.x - t.x, ent.y - t.y);
        if (this.stage === 0) {
          if (d < 116) {
            this.arrivedStage = 0;
            if (!this.dialog) {
              this.banner = { kind: 'arrive', title: '抵达地标 · 河畔集市', sub: '找到灯笼摊主阿葵，接取今晚的黄昏委托', t: 3.8, life: 3.8 };
              if (state.audio) state.audio.sfx('arrive');
            }
          }
        } else if (d < t.radius + 14) {
          this.arrivedStage = this.stage;
          const lm = this.activeLandmark();
          const q = this.quests[this.stage];
          this.banner = { kind: 'arrive', title: '抵达地标 · ' + lm.name, sub: q.prompt.replace(/^E\s*/, '') + ' · 奖励 +' + q.reward + ' 星币', t: 4.6, life: 4.6 };
          if (state.audio) state.audio.sfx('arrive');
        }
      }
      this._pickupCards(state);
    }
  }

  NRT.Journey = Journey;
  NRT.Navigation = { computeRoute: computeRoute, astar: astar, nearestNode: nearestNode };
})(window.NRT = window.NRT || {});