import { launch } from './browser.mjs';
const b = await launch();
const report = {};
try {
  await b.navigate('file:///D:/NeonRiverTown/game/index.html');
  await b.sleep(1200);
  report.ready = await b.evaluate(`(() => {
    const has = !!window.__NRT_DEBUG__;
    const D = has ? window.__NRT_DEBUG__.D : null;
    const s = has ? window.__NRT_DEBUG__.state : null;
    return {
      hasDebug: has, title: document.title,
      counts: D ? { houses: D.houses.length, obstacles: D.obstacles.length, trees: D.trees.length, props: D.props.length, peds: D.pedestrians.length, postcards: D.postcards.length, lamp: D.lamps.length, landmarks: D.landmarks.length, quests: D.quests.length } : null,
      postcardNames: D ? D.postcards.map(p => p.id + ':' + (p.name || '')) : null,
      stateMode: s ? s.mode : null,
      canvas: (() => { const c = document.getElementById('game'); return c ? [c.width, c.height] : null; })(),
      startVisible: !document.getElementById('startScreen').classList.contains('hidden'),
      hudHidden: document.getElementById('hud').classList.contains('hidden')
    };
  })()`);
  console.log(JSON.stringify(report.ready, null, 2));
  console.log('errors:', JSON.stringify(b.errors, null, 2));
  console.log('logs:', JSON.stringify(b.logs.slice(0, 20), null, 2));
  await b.screenshot('D:\\NeonRiverTown\\scripts\\_attract.png');
} catch (e) {
  console.error('SMOKE FAILED:', e.message);
  console.error('errors:', b.errors);
} finally { b.close(); }