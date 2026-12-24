// 真实渲染截图采集：打开 ?shot=... 场景，用 Chrome Page.captureScreenshot 抓取 1280×720 PNG
import { launch } from './browser.mjs';
import fs from 'node:fs';
import path from 'node:path';

const rawDir = 'D:\\NeonRiverTown\\scripts\\raw';
fs.mkdirSync(rawDir, { recursive: true });
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['panorama', 'bridge', 'market', 'lighthouse'];
const b = await launch({ width: 1280, height: 720 });
const report = { shots: [], errors: [] };
try {
  for (const name of names) {
    await b.navigate(`file:///D:/NeonRiverTown/game/index.html?shot=${name}`);
    await b.sleep(1100);
    const info = await b.evaluate(`(() => {
      const d = window.__NRT_DEBUG__; if (!d) return { ok: false };
      const s = d.state;
      return {
        ok: true, mode: s.mode, shot: d.app._shot, clock: s.clock,
        stage: d.journey.stage, coins: d.journey.coins, cards: d.journey.cards.filter(c => c.collected).length,
        driving: s.driving, cam: { x: s.camera.x, y: s.camera.y, zoom: s.camera.zoom },
        player: { x: d.player.x, y: d.player.y }, car: { x: d.car.x, y: d.car.y },
        dialog: d.journey.dialog ? d.journey.dialog.actionText : null,
        completion: d.journey.completion ? d.journey.completion.title : null,
        banner: d.journey.banner ? d.journey.banner.title : null,
        toasts: d.journey.toasts.length,
        route: d.journey.route ? { n: d.journey.route.points.length, len: Math.round(d.journey.route.length) } : null,
        hudHidden: document.getElementById('hud').classList.contains('hidden'),
        bodyClass: document.body.className,
        startHidden: document.getElementById('startScreen').classList.contains('hidden') || getComputedStyle(document.getElementById('startScreen')).display === 'none'
      };
    })()`);
    const file = path.join(rawDir, name + '.png');
    await b.screenshot(file);
    const size = fs.statSync(file).size;
    report.shots.push({ name, file, size, info });
    console.log(name, '→', size, 'bytes', JSON.stringify(info));
  }
} catch (e) {
  console.error('SHOOT FAILED:', e.stack || e.message);
  report.error = e.message;
} finally {
  report.errors = b.errors.slice();
  if (b.errors.length) console.log('CONSOLE ERRORS:', b.errors);
  fs.writeFileSync('D:\\NeonRiverTown\\scripts\\shots-report.json', JSON.stringify(report, null, 2));
  b.close();
}