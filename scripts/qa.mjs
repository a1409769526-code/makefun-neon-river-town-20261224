import { launch } from './browser.mjs';
const b = await launch();
try {
  await b.navigate('file:///D:/NeonRiverTown/game/index.html');
  await b.sleep(700);
  await b.evaluate(`document.getElementById('startBtn').click()`);
  await b.sleep(900);
  await b.screenshot('D:\\NeonRiverTown\\scripts\\raw\\qa-normal.png');
  // 驾驶视图：先走到车旁（直接放到车侧）再按 F 上车
  await b.evaluate(`(() => { const d = window.__NRT_DEBUG__; d.teleport(d.car.x + 50, d.car.y); })()`);
  await b.sleep(200);
  await b.key('KeyF', 'f', 70); await b.sleep(400);
  await b.keyDown('KeyW', 'w', 87); await b.sleep(700);
  await b.screenshot('D:\\NeonRiverTown\\scripts\\raw\\qa-drive.png');
  await b.keyUp('KeyW', 'w', 87);
  // 全图
  await b.key('KeyM', 'm', 77); await b.sleep(500);
  await b.screenshot('D:\\NeonRiverTown\\scripts\\raw\\qa-fullmap.png');
  await b.key('KeyM', 'm', 77); await b.sleep(200);
  // 帮助
  await b.key('KeyH', 'h', 72); await b.sleep(400);
  await b.screenshot('D:\\NeonRiverTown\\scripts\\raw\\qa-help.png');
  await b.key('KeyH', 'h', 72); await b.sleep(200);
  const perf = await b.evaluate(`(() => { const d = window.__NRT_DEBUG__; const r = d.renderer; const t0 = performance.now(); for (let i = 0; i < 20; i++) r.render(d.state); const t1 = performance.now(); return { renderMsPerFrame: +((t1 - t0) / 20).toFixed(2) }; })()`);
  console.log('perf', perf);
  console.log('errors', b.errors);
} catch (e) { console.error(e.stack || e.message); console.error(b.errors); }
b.close();