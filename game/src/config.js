// 霓虹河谷小镇 · 全局配置与调色板
// 所有坐标均以 3200×2200 的手绘世界为单位，渲染时由摄像机统一缩放。
(function (NRT) {
  'use strict';

  NRT.META = {
    title: '霓虹河谷小镇',
    subtitle: 'NEON RIVER TOWN',
    version: '1.0.0',
    seed: 0x4e454f4e,
    build: '2026-12-24',
    tagline: '在黄昏的河谷里，驾车穿过霓虹大桥，点亮六座地标，把最后一盏归航灯留给晚风。'
  };

  NRT.WORLD = {
    width: 3200,
    height: 2200,
    riverHalf: 88,
    bridgeX: 1560,
    bridgeY1: 920,
    bridgeY2: 1280,
    bridgeHalf: 84,
    duskHour: 18.7,
    maxDt: 0.04
  };

  NRT.ROAD = { half: 50, sidewalk: 15 };

  NRT.PLAYER = {
    walkSpeed: 168,
    sprintSpeed: 238,
    radius: 12,
    stepBob: 8.5
  };

  NRT.CAR = {
    name: '小橘',
    model: '河谷巡游车',
    length: 78,
    width: 38,
    radius: 18,
    accel: 210,
    reverseAccel: 122,
    brake: 350,
    drag: 0.55,
    rollResist: 22,
    maxSpeed: 330,
    maxReverse: 126,
    steerRate: 2.55,
    offroadFactor: 0.62,
    enterRadius: 128,
    summonRadius: 560,
    kmh: 0.28
  };

  NRT.CAMERA = {
    minZoom: 0.66,
    maxZoom: 1.26,
    defaultZoom: 0.96,
    driveZoom: 0.88
  };

  NRT.PALETTE = {
    ink: '#17152f',
    night: '#1f1b3d',
    plum: '#3b2452',
    plumDeep: '#261a3e',
    cream: '#fff1d6',
    creamDim: '#e6cfb4',
    gold: '#ffd071',
    amber: '#ffb45c',
    coral: '#ff7967',
    pink: '#ff6fae',
    teal: '#58e3d2',
    cyan: '#75e8f2',
    mint: '#93e9bd',
    leaf: '#5d8a64',
    grass: '#77835a',
    road: '#3d3b58',
    roadEdge: '#2d2c43',
    sidewalk: '#d7b696',
    water: '#246a86',
    waterDeep: '#184766',
    shadow: 'rgba(27,23,62,0.32)'
  };

  NRT.ROOFS = ['#3e7d80', '#b85b59', '#7d4c7e', '#cf8b4f', '#4a617d', '#a34d66', '#55765f'];
  NRT.WALLS = ['#f2d9ba', '#ecc8ab', '#e0c9ae', '#d5dfd1', '#f1c6ae', '#e8d2c1', '#cbd6da'];

  // 按坐标判断当前街区名，用于 HUD 左上角的“当前区域”与截图信息密度。
  NRT.DISTRICTS = [
    { name: '河畔集市', x: 1370, y: 1596, r: 255 },
    { name: '暮光钟楼', x: 1435, y: 860, r: 200 },
    { name: '云杉车站', x: 860, y: 800, r: 195 },
    { name: '金穗农场', x: 560, y: 1740, r: 300 },
    { name: '河谷观景台', x: 2095, y: 662, r: 215 },
    { name: '归航灯塔', x: 2485, y: 1350, r: 230 },
    { name: '霓虹大桥', x: 1560, y: 1100, r: 0, rect: [1470, 900, 180, 380] },
    { name: '北岸街区', x: 1080, y: 560, r: 280 },
    { name: '东岸街区', x: 2220, y: 1700, r: 360 },
    { name: '河湾公园', x: 1850, y: 720, r: 150 },
    { name: '南岸街区', x: 1680, y: 1900, r: 300 },
    { name: '镜河上游', x: 430, y: 1000, r: 320 }
  ];

  NRT.getDistrict = function (x, y) {
    for (const d of NRT.DISTRICTS) {
      if (d.rect) {
        const [rx, ry, rw, rh] = d.rect;
        if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return d.name;
      } else if (Math.hypot(x - d.x, y - d.y) <= d.r) {
        return d.name;
      }
    }
    return x > 1560 ? '河谷东岸' : '河谷西岸';
  };

  NRT.QUEST_ICONS = {
    market: '集', clock: '钟', station: '站', farm: '穗', overlook: '景', lighthouse: '塔'
  };
})(window.NRT = window.NRT || {});
