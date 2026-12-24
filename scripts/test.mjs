// 自动化实测：开始、移动、碰撞、接任务、上下车、过桥、六站委托、全图、帮助、控制台错误
import { launch } from './browser.mjs';
import fs from 'node:fs';

const b = await launch();
const out = { steps: [], errors: [], consoleErrors: [], pass: true };
const step = (name, data) => { out.steps.push({ name, ...data }); console.log('•', name, JSON.stringify(data)); };
const J = (expr) => b.evaluate(`(() => { const dbg = window.__NRT_DEBUG__; const s = dbg.state, p = dbg.player, c = dbg.car, j = dbg.journey, D = dbg.D; return (${expr}); })()`);

try {
  await b.navigate('file:///D:/NeonRiverTown/game/index.html');
  await b.sleep(900);
  // 1. 开始
  await b.evaluate(`document.getElementById('startBtn').click()`);
  await b.sleep(700);
  let r = await J(`({ started: s.started, mode: s.mode, hudHidden: document.getElementById('hud').classList.contains('hidden'), startHidden: document.getElementById('startScreen').classList.contains('hidden'), p: { x: p.x, y: p.y }, cam: { x: s.camera.x, y: s.camera.y, zoom: s.camera.zoom } })`);
  step('start', r);
  if (!r.started || r.hudHidden || !r.startHidden) out.pass = false;

  // 2. 步行 W 前进（向北），再 D 向右
  const p0 = await J(`({ x: p.x, y: p.y })`);
  await b.keyDown('KeyW', 'w', 87); await b.sleep(650); await b.keyUp('KeyW', 'w', 87);
  await b.sleep(80);
  const p1 = await J(`({ x: p.x, y: p.y, facing: p.facing, moving: p.moving, walkPhase: p.walkPhase })`);
  step('walk-W', { from: p0, to: p1, dy: +(p1.y - p0.y).toFixed(1) });
  if (p0.y - p1.y < 40) out.pass = false;
  // 冲刺
  const s0 = await J(`({ x: p.x, y: p.y })`);
  await b.keyDown('ShiftLeft', 'Shift', 16); await b.keyDown('KeyD', 'd', 68); await b.sleep(600); await b.keyUp('KeyD', 'd', 68); await b.keyUp('ShiftLeft', 'Shift', 16);
  const s1 = await J(`({ x: p.x, y: p.y })`);
  step('sprint-D', { dx: +(s1.x - s0.x).toFixed(1), dy: +(s1.y - s0.y).toFixed(1) });
  if (s1.x - s0.x < 60) out.pass = false;

  // 3. 碰撞：把玩家放到桥南侧河岸，往南冲河（应被水挡住）
  await b.evaluate(`window.__NRT_DEBUG__.teleport(1200, 1000)`);
  await b.sleep(60);
  await b.keyDown('KeyS', 's', 83); await b.sleep(1000); await b.keyUp('KeyS', 's', 83);
  const water = await J(`({ x: p.x, y: p.y, inWater: D.isWater(p.x, p.y), rd: D.nearestRoad(p.x, p.y).dist })`);
  step('water-block', water);
  if (water.inWater) out.pass = false;

  // 4. 与阿葵对话并接取委托
  await b.evaluate(`window.__NRT_DEBUG__.teleport(1322, 1582)`);
  await b.sleep(120);
  await b.key('KeyE', 'e', 69); await b.sleep(250);
  r = await J(`({ dialog: j.dialog ? { name: j.dialog.name, action: j.dialog.action, actionText: j.dialog.actionText } : null, dialogHidden: document.getElementById('dialog').classList.contains('hidden'), promptHidden: document.getElementById('prompt').classList.contains('hidden') })`);
  step('talk-akui', r);
  if (!r.dialog || r.dialog.action !== 'accept' || r.dialogHidden) out.pass = false;
  await b.key('KeyE', 'e', 69); await b.sleep(400);
  r = await J(`({ stage: j.stage, coins: j.coins, completed: j.completed, banner: j.banner ? j.banner.title : null, route: j.route ? { n: j.route.points.length, len: Math.round(j.route.length), target: [j.route.targetX, j.route.targetY] } : null, questStep: document.getElementById('questStep').textContent, questTitle: document.getElementById('questTitle').textContent, questObjective: document.getElementById('questObjective').textContent, questDist: document.getElementById('questDist').textContent, coinText: document.getElementById('coinCount').textContent, toasts: j.toasts.length })`);
  step('accept-quest', r);
  if (r.stage !== 1 || r.coins !== 30 || !r.route) out.pass = false;

  // 5. 上车（一键：召唤 + 上车）
  await b.key('KeyF', 'f', 70); await b.sleep(500);
  r = await J(`({ driving: s.driving, car: { x: +c.x.toFixed(1), y: +c.y.toFixed(1), heading: +c.heading.toFixed(2), gear: c.gear }, onRoadDist: +D.nearestRoad(c.x, c.y).dist.toFixed(1), speedHidden: document.getElementById('speedo').classList.contains('hidden') })`);
  step('enter-car', r);
  if (!r.driving) out.pass = false;

  // 6. 在公路上直线加速一段，检查速度、仪表与路线
  await b.evaluate(`window.__NRT_DEBUG__.placeCar(1500, 1425, -Math.PI / 2)`);
  await b.sleep(100);
  await b.keyDown('KeyW', 'w', 87); await b.sleep(1400);
  r = await J(`({ speed: +c.speed.toFixed(1), x: +c.x.toFixed(1), y: +c.y.toFixed(1), kmh: Math.round(Math.abs(c.speed) * 0.28), speedText: document.getElementById('speedVal').textContent, gear: c.gear })`);
  await b.keyUp('KeyW', 'w', 87);
  step('drive-accel', r);
  if (r.speed < 150) out.pass = false;

  // 7. 驾驶过桥（从南端直行向北穿过整座桥）
  await b.evaluate(`window.__NRT_DEBUG__.placeCar(1581, 1262, -Math.PI / 2); window.__NRT_DEBUG__.forceRoute();`);
  await b.sleep(120);
  await b.keyDown('KeyW', 'w', 87);
  await b.sleep(600);
  const mid = await J(`({ x: +c.x.toFixed(1), y: +c.y.toFixed(1), speed: +c.speed.toFixed(1), onBridge: D.isOnBridge(c.x, c.y), district: D.getDistrict(c.x, c.y) })`);
  await b.sleep(1550);
  await b.keyUp('KeyW', 'w', 87);
  await b.sleep(100);
  const end = await J(`({ x: +c.x.toFixed(1), y: +c.y.toFixed(1), speed: +c.speed.toFixed(1), onBridge: D.isOnBridge(c.x, c.y), inWater: D.isWater(c.x, c.y), district: s.district, routeLen: j.route ? Math.round(j.route.length) : null })`);
  step('cross-bridge', { mid, end });
  if (!(mid.onBridge && end.y < 920 && !end.inWater)) out.pass = false;

  // 8. 桥上防坠落：车放桥中，车头朝西冲向栏杆
  await b.evaluate(`window.__NRT_DEBUG__.placeCar(1560, 1100, Math.PI)`);
  await b.sleep(120);
  await b.keyDown('KeyW', 'w', 87); await b.sleep(900); await b.keyUp('KeyW', 'w', 87);
  await b.sleep(150);
  r = await J(`({ x: +c.x.toFixed(1), y: +c.y.toFixed(1), speed: +c.speed.toFixed(1), inWater: D.isWater(c.x, c.y), onBridge: D.isOnBridge(c.x, c.y), insideDeck: c.x > 1476 && c.x < 1644, carSpeedAbs: Math.abs(c.speed) })`);
  step('bridge-rail', r);
  if (!r.insideDeck || r.inWater) out.pass = false;

  // 9. 倒车测试
  await b.evaluate(`window.__NRT_DEBUG__.placeCar(1500, 1425, Math.PI / 2)`);
  await b.sleep(100);
  await b.keyDown('KeyS', 's', 83); await b.sleep(700); await b.keyUp('KeyS', 's', 83);
  r = await J(`({ speed: +c.speed.toFixed(1), gear: c.gear, x: +c.x.toFixed(1), y: +c.y.toFixed(1) })`);
  step('reverse', r);
  if (!(r.speed < -20 || r.speed === 0)) out.pass = false;

  // 10. 下车
  await b.key('KeyF', 'f', 70); await b.sleep(350);
  r = await J(`({ driving: s.driving, p: { x: +p.x.toFixed(1), y: +p.y.toFixed(1), inWater: D.isWater(p.x, p.y) }, distCar: +Math.hypot(p.x - c.x, p.y - c.y).toFixed(1) })`);
  step('exit-car', r);
  if (r.driving || r.p.inWater || r.distCar > 90) out.pass = false;

  // 11. 逐一完成余下 5 站
  const stations = [
    ['clock', [1442, 884]],
    ['station', [862, 872]],
    ['farm', [676, 1694]],
    ['overlook', [2085, 742]],
    ['lighthouse', [2460, 1420]]
  ];
  for (const [id, [x, y]] of stations) {
    await b.evaluate(`window.__NRT_DEBUG__.teleport(${x}, ${y})`);
    await b.sleep(420); // 让路线、到达横幅刷新
    const pre = await J(`({ stage: j.stage, prompt: (() => { const pr = j.getPrompt(s); return pr ? pr.text : null; })(), promptShown: !document.getElementById('prompt').classList.contains('hidden'), banner: j.banner ? j.banner.title : null })`);
    await b.key('KeyE', 'e', 69); await b.sleep(320);
    const post = await J(`({ stage: j.stage, coins: j.coins, completed: j.completed.slice(), completion: j.completion ? { title: j.completion.title, allDone: j.completion.allDone, reward: j.completion.reward, next: j.completion.nextName } : null, compHidden: document.getElementById('completion').classList.contains('hidden'), route: j.route ? Math.round(j.route.length) : null, allDone: j.allDone })`);
    step('station-' + id, { pre, post });
    if (!post.completion || (post.completion.allDone && id !== 'lighthouse')) out.pass = false;
    await b.key('KeyE', 'e', 69); await b.sleep(250);
    if (id !== 'lighthouse' && post.stage !== stations.findIndex(x => x[0] === id) + 2) out.pass = false;
  }
  await b.sleep(300);
  r = await J(`({ stage: j.stage, coins: j.coins, allDone: j.allDone, route: j.route, questTitle: document.getElementById('questTitle').textContent, questStep: document.getElementById('questStep').textContent, questDist: document.getElementById('questDist').textContent, cardText: document.getElementById('cardCount').textContent, coinText: document.getElementById('coinCount').textContent })`);
  step('all-done', r);
  if (r.stage !== 6 || r.coins < 780 || r.route !== null || !r.allDone) out.pass = false;

  // 12. 明信片拾取（选一张还没拿到的）
  const cardTest = await J(`(() => { const card = j.cards.find(c => !c.collected); if (!card) return null; dbg.teleport(card.x, card.y); return { id: card.id, x: card.x, y: card.y }; })()`);
  await b.sleep(600);
  const cardAfter = await J(`({ collected: j.cards.map(c => c.id + ':' + c.collected), coins: j.coins, cardText: document.getElementById('cardCount').textContent })`);
  step('postcard', { cardTest, cardAfter });

  // 13. 全图 M
  await b.key('KeyM', 'm', 77); await b.sleep(400);
  const mapState = await J(`({ open: s.fullmapOpen, hidden: document.getElementById('fullmap').classList.contains('hidden'), canvasNonEmpty: (() => { const c = document.getElementById('fullmapCanvas'); const d = c.getContext('2d').getImageData(300, 300, 12, 12).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s > 0; })() })`);
  await b.key('KeyM', 'm', 77); await b.sleep(250);
  const mapClosed = await J(`({ open: s.fullmapOpen, hidden: document.getElementById('fullmap').classList.contains('hidden') })`);
  step('fullmap', { mapState, mapClosed });
  if (!mapState.open || mapState.hidden || mapClosed.open || !mapClosed.hidden) out.pass = false;

  // 14. 帮助 H
  await b.key('KeyH', 'h', 72); await b.sleep(300);
  const help = await J(`({ helpOpen: s.helpOpen, startHidden: document.getElementById('startScreen').classList.contains('hidden'), btnText: document.getElementById('startBtn').textContent })`);
  await b.key('KeyH', 'h', 72); await b.sleep(250);
  const helpClosed = await J(`({ helpOpen: s.helpOpen, startHidden: document.getElementById('startScreen').classList.contains('hidden') })`);
  step('help', { help, helpClosed });
  if (!help.helpOpen || help.startHidden || helpClosed.helpOpen) out.pass = false;

  // 15. 小地图非空
  r = await J(`(() => { const c = document.getElementById('minimap'); const g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data; let non = 0; for (let i = 3; i < d.length; i += 400) if (d[i] > 0) non++; return { w: c.width, h: c.height, sampledOpaque: non }; })()`);
  step('minimap', r);
  if (r.sampledOpaque < 100) out.pass = false;

  await b.screenshot('D:\\NeonRiverTown\\scripts\\_after_test.png');
} catch (e) {
  console.error('TEST FAILED:', e.stack || e.message);
  out.pass = false;
  out.fatal = e.message;
  try { await b.screenshot('D:\\NeonRiverTown\\scripts\\_fail.png'); } catch (e2) {}
}
out.consoleErrors = b.errors.slice();
if (b.errors.length) out.pass = false;
out.logs = b.logs.slice(0, 40);
console.log('\nRESULT pass =', out.pass, 'errors =', b.errors.length);
if (b.errors.length) console.log(b.errors);
fs.writeFileSync('D:\\NeonRiverTown\\scripts\\test-report.json', JSON.stringify(out, null, 2));
b.close();
