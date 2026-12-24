// 霓虹河谷小镇 · 世界数据与场景布局
// 地标、六站委托、道路、河流、摊位、房屋、植被、路灯、行人、车流都在这里定义；
// buildWorld() 会把它们装配成可碰撞、可寻路、可渲染的确定性世界（固定种子）。
(function (NRT) {
  'use strict';

  const W = NRT.WORLD;

  // ---- 六座地标（同时是委托链的六站） ----
  const LANDMARKS = [
    { id: 'market', name: '河畔集市', en: 'RIVERSIDE MARKET', x: 1370, y: 1582, targetX: 1300, targetY: 1572, radius: 108, icon: '集', color: '#ffd071', markerX: 1370, markerY: 1452 },
    { id: 'clock', name: '暮光钟楼', en: 'DUSK CLOCK TOWER', x: 1420, y: 780, targetX: 1442, targetY: 884, radius: 112, icon: '钟', color: '#ffd58a', markerX: 1420, markerY: 524 },
    { id: 'station', name: '云杉车站', en: 'SPRUCE STATION', x: 860, y: 735, targetX: 862, targetY: 872, radius: 112, icon: '站', color: '#7fe7ef', markerX: 860, markerY: 486 },
    { id: 'farm', name: '金穗农场', en: 'GOLDEN EAR FARM', x: 505, y: 1688, targetX: 676, targetY: 1694, radius: 112, icon: '穗', color: '#ffd071', markerX: 470, markerY: 1420 },
    { id: 'overlook', name: '河谷观景台', en: 'VALLEY OVERLOOK', x: 2095, y: 662, targetX: 2085, targetY: 742, radius: 108, icon: '景', color: '#ff9fc5', markerX: 2095, markerY: 512 },
    { id: 'lighthouse', name: '归航灯塔', en: 'HOMEWARD LIGHTHOUSE', x: 2500, y: 1335, targetX: 2460, targetY: 1420, radius: 112, icon: '塔', color: '#ffb36a', markerX: 2500, markerY: 1048 }
  ];

  // ---- 六站委托链：集市接任务 → 钟楼 → 车站 → 农场 → 观景台 → 灯塔 ----
  const QUESTS = [
    {
      id: 'lantern', landmarkId: 'market', title: '黄昏巡游的邀约', short: '集市接委托', kind: 'talk', giver: '阿葵',
      objective: '穿过霓虹大桥来到南岸，在河畔集市找到摊主阿葵', prompt: 'E 与阿葵交谈',
      reward: 30, action: '接受委托 · 去钟楼',
      done: '阿葵把一盏暖黄的小灯塞进你的背包：“点灯人，出发吧！”',
      nextHint: '沿霓虹大桥向北，到暮光钟楼校准钟摆'
    },
    {
      id: 'clock', landmarkId: 'clock', title: '校准暮光钟', short: '校准钟摆', kind: 'visit',
      objective: '沿霓虹大桥向北，到暮光钟楼校准十八点四十二分的钟摆', prompt: 'E 校准钟摆',
      reward: 80, done: '钟声漫过河谷，暮色被轻轻点亮。老秦朝你竖起了大拇指。',
      nextHint: '去西侧的云杉车站，取回末班车的旧唱片'
    },
    {
      id: 'station', landmarkId: 'station', title: '末班车的唱片', short: '取回唱片', kind: 'visit',
      objective: '前往西侧云杉车站，在站台取回留给黄昏巡游的旧唱片', prompt: 'E 取回旧唱片',
      reward: 100, done: '唱片封套上写着“献给晚风”。站台的老喇叭里响起温柔萨克斯。',
      nextHint: '沿南岸公路去西南角的金穗农场，帮禾婶收一篮南瓜'
    },
    {
      id: 'farm', landmarkId: 'farm', title: '南瓜与晚风', short: '收一篮南瓜', kind: 'visit',
      objective: '穿过南岸公路来到金穗农场，帮禾婶收一篮夕照南瓜', prompt: 'E 收下夕照南瓜',
      reward: 120, done: '南瓜沉甸甸的，带着太阳晒过的甜香。风车在晚霞里转得更快了。',
      nextHint: '回北岸走丘陵环线，到河谷观景台点亮观景镜'
    },
    {
      id: 'overlook', landmarkId: 'overlook', title: '点亮观景镜', short: '点亮观景镜', kind: 'visit',
      objective: '沿丘陵环线登上北岸高地，在河谷观景台点亮黄铜观景镜', prompt: 'E 点亮观景镜',
      reward: 150, done: '镜筒里，整条霓虹河谷像一条发光的绸带，灯串一路亮到了灯塔。',
      nextHint: '下山往东，去镜河湾的归航灯塔点亮最后一盏灯'
    },
    {
      id: 'lighthouse', landmarkId: 'lighthouse', title: '黄昏的归航灯', short: '点亮归航灯', kind: 'visit', final: true,
      objective: '前往东南镜河湾，在归航灯塔点亮黄昏巡游的最后一盏灯', prompt: 'E 点亮归航灯',
      reward: 300, done: '归航灯亮起，光柱扫过河面。整座霓虹河谷小镇，在这一刻为你亮灯。',
      nextHint: '黄昏巡游完成！继续自由探索，收集散落小镇的黄昏明信片吧'
    }
  ];

  // ---- 六位有名字的镇民（阿葵是首位委托发布者，其余提供风物对话） ----
  const NAMED_NPCS = [
    { id: 'akui', name: '阿葵', role: '河畔集市 · 灯笼摊主', x: 1300, y: 1572, facing: 0.4, hair: '#3d8b91', jacket: '#ff8770', accent: '#ffd071', skin: '#ffd6b8' },
    { id: 'laoqin', name: '老秦', role: '暮光钟楼 · 守望员', x: 1322, y: 878, facing: -0.2, hair: '#c9c4c1', jacket: '#4a6b96', accent: '#ffcf70', skin: '#f1c6a4' },
    { id: 'laozhou', name: '老周', role: '云杉车站 · 站长', x: 952, y: 912, facing: -2.2, hair: '#4f4a5a', jacket: '#3f837f', accent: '#ffd58a', skin: '#edc09c' },
    { id: 'heshen', name: '禾婶', role: '金穗农场 · 农场主', x: 592, y: 1708, facing: 0.2, hair: '#7b5a44', jacket: '#d19a52', accent: '#e9645c', skin: '#f0c4a0' },
    { id: 'xiaolan', name: '小岚', role: '河谷观景台 · 向导', x: 2142, y: 752, facing: -0.6, hair: '#52395b', jacket: '#d36a93', accent: '#75e8f2', skin: '#ffd8bd' },
    { id: 'alan', name: '阿澜', role: '归航灯塔 · 守夜人', x: 2396, y: 1456, facing: 2.5, hair: '#2d4c61', jacket: '#476a9c', accent: '#ffb45c', skin: '#efc3a0' }
  ];

  // ---- 河畔集市的摊位、推车与灯串 ----
  const STALLS = [
    { x: 1225, y: 1538, w: 92, d: 42, h: 60, theme: 0, name: '鲜果摊' },
    { x: 1314, y: 1534, w: 70, d: 42, h: 62, theme: 1, name: '灯笼铺' },
    { x: 1438, y: 1538, w: 92, d: 42, h: 60, theme: 2, name: '面包坊' },
    { x: 1202, y: 1624, w: 92, d: 42, h: 58, theme: 3, name: '河鲜摊' },
    { x: 1248, y: 1672, w: 92, d: 42, h: 58, theme: 6, name: '手作铺' },
    { x: 1340, y: 1668, w: 92, d: 42, h: 60, theme: 7, name: '糖水铺' }
  ];
  const MARKET_CART = { x: 1450, y: 1575, w: 64, d: 30, h: 46, name: '汽水推车' };
  const MARKET_POLES = [
    { x: 1168, y: 1540 }, { x: 1290, y: 1508 }, { x: 1488, y: 1510 },
    { x: 1470, y: 1624 }, { x: 1352, y: 1712 }, { x: 1188, y: 1688 }
  ];
  const MARKET_STRINGS = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 3], [1, 3], [5, 2], [5, 3], [0, 5], [4, 3]];

  // ---- 道路控制点：一条主桥纵贯南北，南北各成环线，全部可步行或驾车 ----
  const ROADS_RAW = [
    { id: 'bridge', pts: [[1560, 818], [1560, 920], [1560, 1280], [1560, 1354]], main: true },
    { id: 'marketNorth', pts: [[1560, 1354], [1500, 1410]], main: true },
    { id: 'marketEast', pts: [[1500, 1410], [1730, 1460], [1960, 1510], [2200, 1510], [2380, 1510], [2480, 1460], [2465, 1424]], main: true },
    { id: 'marketWest', pts: [[1500, 1410], [1230, 1420], [1010, 1470], [820, 1600], [650, 1710]], main: true },
    { id: 'farmLoop', pts: [[1730, 1460], [1660, 1580], [1500, 1690], [1330, 1770], [1100, 1860], [860, 1900], [670, 1850], [650, 1710]], main: true },
    { id: 'stationRoad', pts: [[1560, 830], [1330, 805], [1080, 815], [870, 850]], main: true },
    { id: 'hillUp', pts: [[1560, 830], [1570, 640], [1720, 552], [1920, 505], [2130, 500], [2280, 575], [2320, 680]], main: true },
    { id: 'hillDown', pts: [[2320, 680], [2300, 800], [2170, 880], [1960, 890], [1750, 860], [1560, 830]], main: true }
  ];

  const RIVER_RAW = [
    [-120, 1080], [180, 1092], [460, 1148], [760, 1130], [1020, 1138], [1260, 1170],
    [1480, 1142], [1700, 1096], [1940, 1102], [2200, 1146], [2460, 1138], [2680, 1108],
    [2860, 1142], [3060, 1098], [3320, 1112]
  ];

  const TRACKS = { x1: 300, x2: 1280, y: 618, platform: { x: 620, y: 682, w: 520, d: 34 } };

  // 金穗农场大田：麦浪、薰衣草与南瓜垄
  const FIELD = { x: 760, y: 1650, w: 350, d: 170 };

  // ---- 房屋候选点：builder 会剔除压路、压水、压地标的候选，再补齐配色 ----
  const HOUSE_CANDIDATES = [
    // 北岸 · 车站与铁道北侧
    { x: 520, y: 505, w: 150, d: 102, h: 78, roof: 1 },
    { x: 720, y: 482, w: 140, d: 98, h: 74, roof: 0 },
    { x: 940, y: 500, w: 150, d: 104, h: 84, roof: 2, shop: true, sign: '云杉旅社' },
    { x: 1140, y: 505, w: 140, d: 98, h: 76, roof: 3 },
    { x: 1320, y: 538, w: 146, d: 102, h: 80, roof: 4, shop: true, sign: '猫头鹰咖啡' },
    { x: 1250, y: 668, w: 128, d: 84, h: 72, roof: 6 },
    // 北岸 · 西侧与河湾
    { x: 462, y: 758, w: 148, d: 102, h: 82, roof: 5, shop: true, sign: '晚霞书店' },
    { x: 448, y: 930, w: 150, d: 106, h: 86, roof: 2, shop: true, sign: '橘子汽水' },
    { x: 682, y: 935, w: 146, d: 102, h: 80, roof: 4 },
    { x: 862, y: 950, w: 144, d: 98, h: 78, roof: 1 },
    { x: 1096, y: 932, w: 140, d: 94, h: 76, roof: 6 },
    { x: 300, y: 1390, w: 138, d: 94, h: 74, roof: 3 },
    // 北岸 · 钟楼以东与河湾公园
    { x: 1738, y: 956, w: 138, d: 82, h: 78, roof: 0, shop: true, sign: '河风杂货' },
    { x: 1900, y: 962, w: 132, d: 78, h: 74, roof: 3 },
    { x: 2238, y: 952, w: 144, d: 90, h: 80, roof: 2, shop: true, sign: '河谷药铺' },
    { x: 2402, y: 962, w: 138, d: 88, h: 76, roof: 6 },
    { x: 2572, y: 968, w: 142, d: 88, h: 78, roof: 4, shop: true, sign: '灯塔杂货铺' },
    { x: 2748, y: 882, w: 144, d: 98, h: 78, roof: 1 },
    { x: 2892, y: 984, w: 144, d: 94, h: 80, roof: 0 },
    { x: 2962, y: 792, w: 136, d: 90, h: 74, roof: 5 },
    { x: 2704, y: 702, w: 146, d: 98, h: 80, roof: 3, shop: true, sign: '归航酒馆' },
    { x: 2468, y: 604, w: 144, d: 100, h: 80, roof: 0 },
    // 南岸 · 河岸第一排
    { x: 1112, y: 1332, w: 144, d: 96, h: 78, roof: 0, shop: true, sign: '转角唱片' },
    { x: 932, y: 1340, w: 142, d: 96, h: 76, roof: 3 },
    { x: 752, y: 1432, w: 144, d: 96, h: 76, roof: 2, shop: true, sign: '阿福修车行' },
    { x: 560, y: 1492, w: 144, d: 96, h: 78, roof: 5 },
    { x: 1728, y: 1338, w: 148, d: 88, h: 82, roof: 0, shop: true, sign: '河湾面包房' },
    { x: 1904, y: 1348, w: 148, d: 90, h: 80, roof: 3, shop: true, sign: '河风旅馆' },
    { x: 2074, y: 1352, w: 142, d: 88, h: 78, roof: 1 },
    { x: 2242, y: 1344, w: 146, d: 90, h: 78, roof: 4, shop: true, sign: '晚风茶馆' },
    { x: 2740, y: 1296, w: 134, d: 84, h: 74, roof: 2 },
    { x: 2842, y: 1438, w: 140, d: 90, h: 76, roof: 5 },
    { x: 2776, y: 1198, w: 128, d: 76, h: 72, roof: 1 },
    // 南岸 · 东岸街区
    { x: 2048, y: 1676, w: 146, d: 94, h: 78, roof: 3 },
    { x: 2228, y: 1684, w: 146, d: 94, h: 78, roof: 1 },
    { x: 2420, y: 1702, w: 142, d: 92, h: 76, roof: 6, shop: true, sign: '旧时光相馆' },
    { x: 2738, y: 1622, w: 148, d: 96, h: 80, roof: 0, shop: true, sign: '河岸面馆' },
    { x: 2924, y: 1564, w: 142, d: 96, h: 78, roof: 4 },
    { x: 2946, y: 1782, w: 148, d: 96, h: 82, roof: 2 },
    // 南岸 · 集市南侧与腹地
    { x: 1788, y: 1784, w: 146, d: 94, h: 78, roof: 5 },
    { x: 1892, y: 1954, w: 144, d: 92, h: 78, roof: 0, shop: true, sign: '汽水站' },
    { x: 2090, y: 1924, w: 142, d: 94, h: 76, roof: 3 },
    { x: 1262, y: 1982, w: 144, d: 94, h: 78, roof: 1 },
    { x: 1502, y: 1956, w: 144, d: 96, h: 80, roof: 4, shop: true, sign: '河谷花店' },
    { x: 982, y: 2052, w: 144, d: 92, h: 76, roof: 6 },
    { x: 2404, y: 1992, w: 142, d: 94, h: 78, roof: 0 },
    { x: 2622, y: 1942, w: 144, d: 94, h: 80, roof: 2 },
    { x: 1762, y: 2072, w: 140, d: 88, h: 74, roof: 5 },
    { x: 322, y: 1710, w: 140, d: 92, h: 76, roof: 0 },
    { x: 182, y: 1300, w: 138, d: 92, h: 76, roof: 3 }
  ];

  // ---- 少量手工摆件（其余由 builder 按可用空地补齐） ----
  const PROPS_RAW = [
    { type: 'crate', x: 1170, y: 1518 }, { type: 'crate', x: 1160, y: 1548 }, { type: 'barrel', x: 1492, y: 1522 },
    { type: 'crate', x: 1482, y: 1664 }, { type: 'barrel', x: 1164, y: 1660 }, { type: 'crate', x: 1388, y: 1712 },
    { type: 'bench', x: 1312, y: 908, a: -0.1 }, { type: 'bench', x: 1478, y: 922, a: 0.1 },
    { type: 'planter', x: 1352, y: 928 }, { type: 'planter', x: 1490, y: 852 }, { type: 'planter', x: 1268, y: 920 },
    { type: 'flagpole', x: 1510, y: 832, color: '#ff7967' }, { type: 'flagpole', x: 1280, y: 850, color: '#58e3d2' },
    { type: 'bench', x: 756, y: 922, a: 0 }, { type: 'bench', x: 986, y: 922, a: 0 },
    { type: 'crate', x: 670, y: 842 }, { type: 'barrel', x: 672, y: 860 }, { type: 'luggage', x: 1000, y: 838 },
    { type: 'hay', x: 588, y: 1762 }, { type: 'hay', x: 612, y: 1776 }, { type: 'hay', x: 566, y: 1782 },
    { type: 'scarecrow', x: 790, y: 1672 }, { type: 'scarecrow', x: 1092, y: 1802 }, { type: 'crate', x: 574, y: 1700 },
    { type: 'bench', x: 2022, y: 700, a: 0.25 }, { type: 'bench', x: 2172, y: 728, a: -0.2 },
    { type: 'planter', x: 2044, y: 736 }, { type: 'planter', x: 2196, y: 616 },
    { type: 'crate', x: 2392, y: 1388 }, { type: 'barrel', x: 2412, y: 1404 }, { type: 'bench', x: 2352, y: 1464, a: 0.2 },
    { type: 'bench', x: 2592, y: 1252, a: -0.45 }, { type: 'crate', x: 2576, y: 1272 },
    { type: 'planter', x: 300, y: 1000 }, { type: 'signpost', x: 1452, y: 1362, label: '霓虹河谷 ↑' },
    { type: 'signpost', x: 2404, y: 1568, label: '归航灯塔 →' }
  ];

  const POSTCARDS_RAW = [
    { id: 'bridge', name: '霓虹大桥的晚霞', x: 1622, y: 1152 },
    { id: 'pier', name: '镜河湾的暮色码头', x: 2610, y: 1246 },
    { id: 'windmill', name: '风车与麦浪', x: 418, y: 1808 },
    { id: 'hill', name: '观景台的灯串', x: 2224, y: 750 },
    { id: 'clock', name: '钟楼广场的鸽子', x: 1315, y: 904 },
    { id: 'station', name: '云杉站台', x: 700, y: 842 }
  ];

  const NAMED_DIALOG = {
    akui: ['嘿，点灯人！河畔集市的灯笼都是我一盏盏扎出来的。', '每到黄昏，我就喜欢看它们映在河面上的样子。'],
    laoqin: ['这座钟楼每天十八点四十二分敲响，分秒不差。', '你听——钟声会顺着河风，一直飘到灯塔。'],
    laozhou: ['末班蒸汽火车刚进站，木椅还是暖的。', '站台留了一张旧唱片，说是要给今晚的点灯人。'],
    heshen: ['今年的夕照南瓜长得特别好，个个都像小灯笼。', '风车转三圈，南瓜就甜一分，老一辈都这么说。'],
    xiaolan: ['从观景镜望出去，整座小镇像摊开的手绘地图。', '等六盏灯全亮，河谷会变成一条金色的河。'],
    alan: ['灯塔的光每十二秒扫过河面一次，船家看见就知道该回家了。', '今晚的归航灯，交给你来点亮。']
  };

  // 行人巡逻线（closed=false 时到端点折返）
  const PED_LOOPS = [
    { pts: [[1210, 1588], [1300, 1598], [1398, 1592], [1468, 1584], [1458, 1650], [1340, 1652], [1232, 1650], [1210, 1588]], closed: true, count: 4, zone: 'market' },
    { pts: [[1503, 946], [1503, 1258], [1617, 1258], [1617, 946], [1503, 946]], closed: true, count: 3, zone: 'bridge' },
    { pts: [[1345, 904], [1410, 922], [1490, 910], [1532, 874], [1498, 820], [1400, 838], [1338, 862], [1345, 904]], closed: true, count: 3, zone: 'clock' },
    { pts: [[704, 842], [788, 880], [958, 880], [1018, 842], [906, 812], [748, 818], [704, 842]], closed: true, count: 2, zone: 'station' },
    { pts: [[612, 1724], [704, 1752], [722, 1682], [642, 1656], [612, 1724]], closed: true, count: 2, zone: 'farm' },
    { pts: [[1972, 742], [1982, 620], [2080, 562], [2218, 600], [2228, 725], [2128, 772], [1990, 760], [1972, 742]], closed: true, count: 2, zone: 'overlook' },
    { pts: [[2372, 1440], [2460, 1462], [2548, 1470], [2620, 1432], [2580, 1392], [2492, 1402], [2404, 1412], [2372, 1440]], closed: true, count: 2, zone: 'lighthouse' },
    { pts: [[668, 676], [1008, 676]], closed: false, count: 2, zone: 'platform' },
    { pts: [[1770, 988], [2030, 1000], [2260, 1004]], closed: false, count: 2, zone: 'northbank' },
    { pts: [[1790, 1238], [2030, 1240], [2250, 1236]], closed: false, count: 2, zone: 'southbank' }
  ];

  // 沿公路行驶的车辆：南北环线、过桥穿梭线与灯塔线
  const TRAFFIC_ROUTES = [
    {
      id: 'southLoop', closed: true, speed: 82,
      pts: [[1500, 1410], [1230, 1420], [1010, 1470], [820, 1600], [650, 1710], [670, 1850], [860, 1900], [1100, 1860], [1330, 1770], [1500, 1690], [1660, 1580], [1730, 1460], [1500, 1410]],
      cars: [{ t: 0.09, speed: 84, dir: 1, color: '#ff8a65', type: 'hatch' }, { t: 0.58, speed: 74, dir: 1, color: '#5ec8d8', type: 'van' }]
    },
    {
      id: 'northLoop', closed: true, speed: 78,
      pts: [[1560, 830], [1570, 640], [1720, 552], [1920, 505], [2130, 500], [2280, 575], [2320, 680], [2300, 800], [2180, 880], [1960, 890], [1750, 860], [1560, 830]],
      cars: [{ t: 0.26, speed: 78, dir: 1, color: '#ffd071', type: 'taxi' }, { t: 0.76, speed: 70, dir: 1, color: '#b784e8', type: 'hatch' }]
    },
    {
      id: 'bridgeShuttle', closed: false, speed: 82,
      pts: [[1560, 842], [1560, 920], [1560, 1100], [1560, 1280], [1560, 1352], [1500, 1410]],
      cars: [{ t: 0.25, speed: 84, dir: -1, color: '#62d6c2', type: 'van' }]
    },
    {
      id: 'eastShuttle', closed: false, speed: 76,
      pts: [[1730, 1460], [1960, 1510], [2200, 1510], [2380, 1510], [2480, 1460], [2465, 1425]],
      cars: [{ t: 0.3, speed: 76, dir: 1, color: '#ff7d9e', type: 'taxi' }]
    }
  ];

  const TREE_TYPES = [
    { name: 'maple', dark: '#a94845', mid: '#e0674d', light: '#f59a55', hi: '#ffd08a', trunk: '#5b3a38' },
    { name: 'ginkgo', dark: '#b77736', mid: '#e5a23f', light: '#f7c65b', hi: '#ffe59c', trunk: '#614437' },
    { name: 'teal', dark: '#2f6660', mid: '#478a77', light: '#67a986', hi: '#a5d6a0', trunk: '#453c38' },
    { name: 'plum', dark: '#984b74', mid: '#d56b92', light: '#f295ad', hi: '#ffd0d8', trunk: '#52394a' },
    { name: 'pine', dark: '#244f52', mid: '#356d68', light: '#4e8c7c', hi: '#8fc3a0', trunk: '#3f3535' }
  ];

  // =====================================================================
  // buildWorld：确定性装配
  // =====================================================================
  function buildWorld() {
    const U = NRT.Utils;
    const rand = U.mulberry32(NRT.META.seed);
    const half = W.riverHalf;
    const D = {
      landmarks: LANDMARKS, quests: QUESTS, namedNpcs: NAMED_NPCS, stalls: STALLS, cart: MARKET_CART,
      namedDialog: NAMED_DIALOG, tracks: TRACKS, field: FIELD, treeTypes: TREE_TYPES
    };

    // 河流
    D.riverDense = U.catmullRom(RIVER_RAW, 16, false);
    D.riverHalfAt = function () { return half; };
    D.riverAt = function (x) {
      let best = null, bd = Infinity;
      for (let i = 0; i < D.riverDense.length - 1; i++) {
        const a = D.riverDense[i], b = D.riverDense[i + 1];
        if (x < Math.min(a[0], b[0]) - 1 || x > Math.max(a[0], b[0]) + 1) continue;
        const t = b[0] === a[0] ? 0 : U.clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
        const y = U.lerp(a[1], b[1], t);
        const d = Math.abs(x - U.lerp(a[0], b[0], t));
        if (d < bd) { bd = d; best = { x, y }; }
      }
      return best || { x, y: 1110 };
    };
    D.riverBanks = (function () {
      const L = [], R = [];
      for (let i = 0; i < D.riverDense.length; i++) {
        const p = D.riverDense[i];
        const a = D.riverDense[Math.max(0, i - 1)], b = D.riverDense[Math.min(D.riverDense.length - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        L.push([p[0] + nx * half, p[1] + ny * half]);
        R.push([p[0] - nx * half, p[1] - ny * half]);
      }
      return { left: L, right: R, polygon: L.concat(R.slice().reverse()) };
    })();

    D.isOnBridge = function (x, y) {
      return x >= W.bridgeX - W.bridgeHalf && x <= W.bridgeX + W.bridgeHalf && y >= W.bridgeY1 && y <= W.bridgeY2;
    };
    D.isWater = function (x, y) {
      if (D.isOnBridge(x, y)) return false;
      const n = U.nearestOnPolyline(x, y, D.riverDense);
      return n.dist < half - 4;
    };
    D.isWaterRaw = function (x, y) {
      const n = U.nearestOnPolyline(x, y, D.riverDense);
      return n.dist < half - 4;
    };

    // 公路
    D.roads = ROADS_RAW.map(function (r) {
      const dense = U.catmullRom(r.pts, 12, false);
      return { id: r.id, pts: r.pts, dense: dense, length: U.polylineLength(dense, false), main: !!r.main };
    });
    D.roadDenseAll = [];
    for (const r of D.roads) for (const p of r.dense) D.roadDenseAll.push([p[0], p[1], r.id]);
    D.nearestRoad = function (x, y) {
      let best = { dist: Infinity, x: 0, y: 0, angle: 0, roadId: '', s: 0, total: 0 };
      for (const r of D.roads) {
        const n = U.nearestOnPolyline(x, y, r.dense);
        if (n.dist < best.dist) { best = n; best.roadId = r.id; best.total = r.length; }
      }
      return best;
    };
    D.isOnRoad = function (x, y, margin) {
      margin = margin == null ? 4 : margin;
      return D.nearestRoad(x, y).dist <= NRT.ROAD.half + margin;
    };

    // 导航图：把每条公路等弧长采样后合并节点，生成可 A* 的路网
    D.graph = buildNavGraph(D.roads);

    // ---- 碰撞体 ----
    const obstacles = [];
    function addRect(x, y, w, d, tag) { obstacles.push({ type: 'rect', x: x, y: y, w: w, d: d, tag: tag || 'rect' }); }
    function addCircle(x, y, r, tag) { obstacles.push({ type: 'circle', x: x, y: y, r: r, tag: tag || 'circle' }); }

    // 地标建筑占地
    addRect(1420, 780, 112, 76, 'clockTower');
    addRect(1248, 802, 152, 94, 'townHall');
    addRect(860, 735, 300, 96, 'station');
    addRect(760, 618, 540, 36, 'train');
    addRect(470, 1650, 190, 130, 'barn');
    addRect(450, 1855, 150, 100, 'farmhouse');
    addCircle(598, 1602, 34, 'silo');
    addCircle(345, 1810, 36, 'windmill');
    addRect(FIELD.x + FIELD.w / 2, FIELD.y + FIELD.d / 2, FIELD.w, FIELD.d, 'field');
    addRect(2138, 635, 112, 86, 'pavilion');
    addCircle(2048, 662, 22, 'telescope');
    addCircle(2500, 1335, 46, 'lighthouse');
    addRect(2315, 1360, 118, 86, 'keeperCottage');
    addRect(1850, 712, 168, 18, 'townSign');
    for (const s of STALLS) addRect(s.x, s.y, s.w + 2, s.d + 2, 'stall');
    addRect(MARKET_CART.x, MARKET_CART.y, MARKET_CART.w, MARKET_CART.d, 'cart');

    // ---- 保留区：不让房屋和树木侵入 ----
    const reservedRects = [
      { x: 1370, y: 1600, w: 560, d: 250, tag: 'market' },
      { x: 1410, y: 870, w: 520, d: 150, tag: 'clock' },
      { x: 860, y: 640, w: 1060, d: 270, tag: 'rail+station' },
      { x: 620, y: 1760, w: 700, d: 360, tag: 'farm' },
      { x: FIELD.x + FIELD.w / 2, y: FIELD.y + FIELD.d / 2, w: FIELD.w + 12, d: FIELD.d + 12, tag: 'field' }
    ];
    const reservedCircles = [
      { x: 2095, y: 662, r: 148, tag: 'overlook' },
      { x: 2500, y: 1335, r: 140, tag: 'lighthouse' },
      { x: 1850, y: 708, r: 96, tag: 'townSign' },
      { x: 860, y: 850, r: 74, tag: 'stationFront' },
      { x: 1440, y: 884, r: 46, tag: 'clockFront' },
      { x: 676, y: 1694, r: 40, tag: 'farmFront' },
      { x: 2085, y: 742, r: 38, tag: 'overlookFront' },
      { x: 2460, y: 1420, r: 40, tag: 'lighthouseFront' }
    ];

    function rectRoadClear(cx, cy, w, d, margin) {
      const ex = w / 2 + NRT.ROAD.half + NRT.ROAD.sidewalk + margin;
      const ey = d / 2 + NRT.ROAD.half + NRT.ROAD.sidewalk + margin;
      for (let i = 0; i < D.roadDenseAll.length; i++) {
        const x = D.roadDenseAll[i][0], y = D.roadDenseAll[i][1];
        if (Math.abs(x - cx) < ex && Math.abs(y - cy) < ey) return false;
      }
      return true;
    }
    function rectRiverClear(cx, cy, w, d, margin) {
      for (let i = 0; i < D.riverDense.length; i += 2) {
        const p = D.riverDense[i];
        if (U.distToRect(p[0], p[1], cx, cy, w, d) < half + margin) return false;
      }
      return true;
    }
    function rectReserved(x, y, w, d) {
      for (const r of reservedRects) if (U.rectsOverlap({ x: x, y: y, w: w, d: d }, r, 6)) return true;
      for (const c of reservedCircles) if (U.distToRect(c.x, c.y, x, y, w, d) < c.r) return true;
      return false;
    }
    function rectObstacleHit(x, y, w, d, gap) {
      for (const o of obstacles) {
        if (o.type === 'rect' && U.rectsOverlap({ x: x, y: y, w: w, d: d }, o, gap)) return true;
        if (o.type === 'circle') {
          const dx = Math.max(Math.abs(o.x - x) - w / 2, 0), dy = Math.max(Math.abs(o.y - y) - d / 2, 0);
          if (Math.hypot(dx, dy) < o.r + gap) return true;
        }
      }
      return false;
    }
    function circleObstacleHit(x, y, r, gap) {
      for (const o of obstacles) {
        if (o.type === 'circle') { if (Math.hypot(x - o.x, y - o.y) < o.r + r + gap) return true; }
        else if (U.distToRect(x, y, o.x, o.y, o.w, o.d) < r + gap) return true;
      }
      return false;
    }
    function pointInReserved(x, y, r) {
      for (const rr of reservedRects) {
        if (U.distToRect(x, y, rr.x, rr.y, rr.w, rr.d) < r) return true;
      }
      for (const rc of reservedCircles) if (Math.hypot(x - rc.x, y - rc.y) < rc.r + r) return true;
      return false;
    }
    function roadDist(x, y) {
      let best = Infinity;
      for (const r of D.roads) {
        const n = U.nearestOnPolyline(x, y, r.dense);
        if (n.dist < best) best = n.dist;
      }
      return best;
    }
    function riverDist(x, y) { return U.nearestOnPolyline(x, y, D.riverDense).dist; }

    // ---- 房屋生成 ----
    const houses = [];
    let houseIndex = 0;
    for (const c of HOUSE_CANDIDATES) {
      const w = c.w, d = c.d;
      if (c.x < 60 || c.x > W.width - 60 || c.y < 80 || c.y > W.height - 80) continue;
      if (!rectRoadClear(c.x, c.y, w, d, 2)) continue;
      if (!rectRiverClear(c.x, c.y, w, d, 20)) continue;
      if (rectReserved(c.x, c.y, w, d)) continue;
      if (rectObstacleHit(c.x, c.y, w, d, 22)) continue;
      const seed = Math.floor(rand() * 1e9);
      const roof = NRT.ROOFS[c.roof != null ? c.roof : Math.floor(rand() * NRT.ROOFS.length)];
      const wall = NRT.WALLS[Math.floor(rand() * NRT.WALLS.length)];
      const b = {
        id: 'house' + houseIndex, x: c.x, y: c.y, w: w, d: d, h: c.h, roof: roof, wall: wall,
        shop: !!c.shop, sign: c.sign || '', seed: seed, kind: 'house', floor: 1 + (rand() > 0.68 ? 1 : 0)
      };
      houses.push(b);
      addRect(c.x, c.y, w + 4, d + 4, 'house');
      houseIndex++;
    }
    D.houses = houses;
    D.buildings = houses;

    // ---- 商户招牌自动命名（没写店名的普通房屋保持素雅） ----
    finalizeHouseNames(D.houses, rand);

    // ---- 树木 ----
    const trees = [];
    function tryTree(x, y, r, size, typeIdx, hero) {
      if (x < 45 || x > W.width - 45 || y < 45 || y > W.height - 45) return false;
      if (riverDist(x, y) < half + 22 + r * 0.4) return false;
      if (D.isOnBridge(x, y)) return false;
      if (roadDist(x, y) < NRT.ROAD.half + NRT.ROAD.sidewalk + r + 3) return false;
      if (pointInReserved(x, y, r + 8)) return false;
      if (circleObstacleHit(x, y, r, 10)) return false;
      for (const t of trees) if (Math.hypot(t.x - x, t.y - y) < (t.size * 0.44 + size * 0.44) * 0.86) return false;
      const t = {
        x: x, y: y, size: size, r: r, type: typeIdx % TREE_TYPES.length,
        seed: Math.floor(rand() * 1e9), hero: !!hero, h: size * 1.15
      };
      trees.push(t);
      return true;
    }

    // 河岸双排景观树：形成整条河谷的绿色画框
    for (let i = 10; i < D.riverDense.length - 10; i += 4) {
      const p = D.riverDense[i];
      const nx = 1560;
      if (Math.abs(p[0] - nx) < 130) continue;
      const a = D.riverDense[i - 1], b = D.riverDense[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const ux = -dy / len, uy = dx / len;
      for (const side of [-1, 1]) {
        if (rand() < 0.18) continue;
        const off = half + 36 + rand() * 20;
        const x = p[0] + ux * off * side + (rand() - 0.5) * 12;
        const y = p[1] + uy * off * side + (rand() - 0.5) * 12;
        const types = side < 0 ? [0, 1, 1, 2, 3] : [0, 1, 2, 2, 3];
        const ti = types[Math.floor(rand() * types.length)];
        tryTree(x, y, 11, 46 + rand() * 14, ti);
      }
    }

    // 手工主景树：每个地标旁都有颜色鲜明的“英雄树”
    const heroTrees = [
      [1184, 1508, 16, 64, 3], [1552, 1512, 15, 60, 0], [1344, 1742, 15, 62, 1],
      [1300, 824, 16, 62, 1], [1528, 958, 14, 58, 0], [1204, 768, 15, 60, 3],
      [656, 806, 15, 60, 2], [1064, 704, 14, 58, 0], [548, 566, 15, 62, 1],
      [1992, 598, 15, 60, 3], [2228, 640, 14, 58, 0], [2180, 536, 15, 62, 1],
      [2568, 1432, 14, 58, 0], [2276, 1302, 15, 60, 2], [2688, 1372, 14, 56, 3],
      [612, 1846, 16, 62, 1], [296, 1618, 15, 60, 0], [730, 1540, 14, 58, 2]
    ];
    for (const ht of heroTrees) tryTree(ht[0], ht[1], ht[2] * 0.72, ht[3], ht[4], true);

    // 随机林木：全图散布，但避开道路、建筑、农田、广场与水体
    let attempts = 0;
    const targetTrees = 230;
    while (trees.length < targetTrees && attempts < 5200) {
      attempts++;
      const x = 70 + rand() * (W.width - 140);
      const y = 70 + rand() * (W.height - 140);
      const size = 40 + rand() * 22;
      const r = 8 + rand() * 4;
      // 让广场与密集街区外围更密，中心稍稀疏
      if (pointInReserved(x, y, 20)) continue;
      const types = [0, 0, 1, 1, 2, 2, 3, 4];
      tryTree(x, y, r, size, types[Math.floor(rand() * types.length)]);
    }
    for (const t of trees) {
      t.r = Math.min(t.r, 10.5);
      addCircle(t.x, t.y, t.r, 'tree');
    }
    D.trees = trees;

    // ---- 路灯 ----
    const lamps = [];
    function addLamp(x, y, kind) {
      if (x < 30 || x > W.width - 30 || y < 30 || y > W.height - 30) return false;
      if (D.isWaterRaw(x, y) || D.isOnBridge(x, y)) return false;
      for (const l of lamps) if (Math.hypot(l.x - x, l.y - y) < 42) return false;
      for (const o of obstacles) {
        if (o.tag === 'tree' || o.tag === 'house' || o.tag === 'field') continue;
        if (o.type === 'circle') { if (Math.hypot(x - o.x, y - o.y) < o.r + 8) return false; }
        else if (U.distToRect(x, y, o.x, o.y, o.w, o.d) < 8) return false;
      }
      lamps.push({ x: x, y: y, kind: kind || 'street', phase: rand() * 6.28 });
      return true;
    }
    // 沿路交替放置，路灯随道路转弯形成节奏
    for (const road of D.roads) {
      if (road.id === 'bridge') continue;
      const pts = road.dense;
      let acc = 70;
      let flip = 1;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
        acc += seg;
        if (acc >= 132) {
          acc = 0; flip = -flip;
          const dx = b[0] - a[0], dy = b[1] - a[1], len = seg || 1;
          const nx = -dy / len, ny = dx / len;
          const off = NRT.ROAD.half + NRT.ROAD.sidewalk + 9;
          const x = b[0] + nx * off * flip, y = b[1] + ny * off * flip;
          if (Math.abs(x - W.bridgeX) > 112 || y < 880 || y > 1320) addLamp(x, y, 'street');
        }
      }
    }
    // 桥面两侧成排的霓虹桥灯
    const bridgeLamps = [];
    for (const yy of [952, 1024, 1096, 1168, 1240]) {
      for (const side of [-1, 1]) bridgeLamps.push({ x: W.bridgeX + side * 73, y: yy, side: side, phase: yy * 0.01 });
    }
    D.bridgeLamps = bridgeLamps;
    // 地标与广场手工补灯
    const manualLamps = [
      [1310, 922], [1524, 862], [1152, 1570], [1550, 1548], [1368, 1742],
      [742, 894], [1030, 902], [652, 1742], [2104, 760], [2012, 656], [2216, 700],
      [2366, 1498], [2556, 1442], [2644, 1400], [1688, 1478], [1866, 1552], [2120, 1576]
    ];
    for (const ml of manualLamps) {
      if (Math.abs(ml[0] - W.bridgeX) < 70 && ml[1] > 915 && ml[1] < 1285) continue;
      addLamp(ml[0], ml[1], 'plaza');
    }
    D.lamps = lamps;

    // ---- 集市灯串立杆 ----
    D.poles = MARKET_POLES.map(function (p, i) { return { type: 'pole', x: p.x, y: p.y, h: 60, phase: i * 0.9 }; });
    D.lightStrings = MARKET_STRINGS.map(function (pair) {
      return { a: D.poles[pair[0]], b: D.poles[pair[1]] };
    });

    // ---- 小摆件：手工清单 + 河岸长椅 ----
    const props = [];
    function tryProp(p) {
      if (p.x < 40 || p.x > W.width - 40 || p.y < 40 || p.y > W.height - 40) return false;
      if (D.isWaterRaw(p.x, p.y)) return false;
      const r = p.type === 'bench' ? 14 : p.type === 'hay' ? 14 : p.type === 'signpost' ? 10 : 9;
      if (p.type !== 'bench' && p.type !== 'signpost' && p.type !== 'flagpole' && p.type !== 'planter') {
        if (roadDist(p.x, p.y) < NRT.ROAD.half + NRT.ROAD.sidewalk + r) return false;
      }
      if (circleObstacleHit(p.x, p.y, r, 2)) return false;
      const p2 = Object.assign({ seed: Math.floor(rand() * 1e9) }, p);
      props.push(p2);
      return true;
    }
    for (const p of PROPS_RAW) tryProp(p);
    // 河岸长椅：自动贴着河岸线摆放，保证不会落水
    for (const bx of [1810, 2040, 2270]) {
      for (const side of [-1, 1]) {
        const rp = D.riverAt(bx);
        tryProp({ type: 'bench', x: bx, y: rp.y + side * (half + 34), a: 0, side: side });
      }
    }
    // 广场周围的花箱与咖啡桌
    const extraProps = [
      { type: 'planter', x: 1566, y: 1482 }, { type: 'planter', x: 1138, y: 1690 },
      { type: 'table', x: 1272, y: 1488 }, { type: 'table', x: 1556, y: 1672 },
      { type: 'crate', x: 652, y: 1836 }, { type: 'barrel', x: 672, y: 1848 },
      { type: 'planter', x: 1988, y: 592 }, { type: 'planter', x: 2246, y: 630 },
      { type: 'crate', x: 2512, y: 1482 }, { type: 'barrel', x: 2536, y: 1470 }
    ];
    for (const p of extraProps) tryProp(p);
    D.props = props;

    // ---- 商人、行人与车流数据 ----
    D.postcards = POSTCARDS_RAW.map(function (p) { return Object.assign({ collected: false }, p); });
    D.pedestrians = buildPedestrians(PED_LOOPS, rand);

    D.obstacles = obstacles;
    D.bridge = { x: W.bridgeX, y1: W.bridgeY1, y2: W.bridgeY2, half: W.bridgeHalf };

    // 广场灯串的发光节点（预先算好，供地形辉光层与动态叠加层共用）
    D.stringBulbs = [];
    for (const s of D.lightStrings) {
      const a = s.a, b = s.b;
      const n = 9;
      for (let k = 1; k < n; k++) {
        const t = k / n;
        const sag = Math.sin(t * Math.PI) * 16;
        D.stringBulbs.push({
          x: U.lerp(a.x, b.x, t), y: U.lerp(a.y, b.y, t),
          h: U.lerp(a.h, b.h, t) - sag + 18,
          color: ['#ffd071', '#ff8c76', '#7fe7ef', '#ff9ec7'][(k + D.stringBulbs.length) % 4],
          phase: D.stringBulbs.length * 0.7
        });
      }
    }
    return D;
  }

  // 生成路网图（节点 + 邻接表）
  function buildNavGraph(roads) {
    const U = NRT.Utils;
    const nodes = [];
    const link = [];
    function addEdge(a, b) {
      if (a === b) return;
      const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
      if (!nodes[a].adj.some((e) => e.to === b)) nodes[a].adj.push({ to: b, w: w });
      if (!nodes[b].adj.some((e) => e.to === a)) nodes[b].adj.push({ to: a, w: w });
    }
    function addNode(x, y, force) {
      if (!force) {
        for (let i = 0; i < nodes.length; i++) {
          if (Math.hypot(nodes[i].x - x, nodes[i].y - y) < 34) return i;
        }
      }
      nodes.push({ x: x, y: y, adj: [] });
      return nodes.length - 1;
    }
    for (const road of roads) {
      const pts = U.resample(road.dense, 44, false);
      // 保证控制端点精确进入路网
      pts[0] = [road.pts[0][0], road.pts[0][1]];
      pts[pts.length - 1] = [road.pts[road.pts.length - 1][0], road.pts[road.pts.length - 1][1]];
      let prev = -1;
      for (const p of pts) {
        const id = addNode(p[0], p[1], false);
        if (prev >= 0) { addEdge(prev, id); link.push([prev, id]); }
        prev = id;
      }
    }
    // 把 彼此很近的相邻道路节点连起来（立交口/共享端点）
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < 50) addEdge(i, j);
      }
    }
    return { nodes: nodes };
  }

  function finalizeHouseNames(houses, rand) {
    // 少数未命名但在主街上的房屋，根据位置自动挂牌，增加街景可读性
    const extras = ['云杉杂货', '河湾咖啡', '晚风花房', '橘灯画室', '钟楼茶馆', '金穗烘焙', '星屑唱片', '暮色邮局'];
    let k = 0;
    for (const h of houses) {
      if (h.shop && !h.sign) {
        h.sign = extras[k % extras.length];
        k++;
      }
    }
  }

  function buildPedestrians(loops, rand) {
    const U = NRT.Utils;
    const out = [];
    const palettes = [
      ['#ff8272', '#3f8d98', '#ffd071'], ['#64cfc4', '#6b4d83', '#ffd6a4'], ['#f2b45a', '#4b6b96', '#ffd9c2'],
      ['#e078a4', '#4d7c76', '#ffe0b2'], ['#89a7e8', '#b45b57', '#f3d0b0'], ['#d6b65e', '#5b4a7a', '#ffe0bf'],
      ['#ed8b66', '#355f7c', '#ffe2ba'], ['#7ad1a2', '#83526f', '#f7d2b4']
    ];
    let serial = 0;
    for (const loop of loops) {
      const total = U.polylineLength(loop.pts, loop.closed);
      for (let k = 0; k < loop.count; k++) {
        const pal = palettes[serial % palettes.length];
        out.push({
          id: 'ped' + serial, loop: loop, loopId: loops.indexOf(loop), closed: loop.closed, zone: loop.zone,
          dist: (k + 0.4) * (total / loop.count) + rand() * 10, dir: serial % 3 === 0 ? -1 : 1,
          speed: 24 + rand() * 14, pause: 0, phase: rand() * 6.28, scale: 0.9 + rand() * 0.14,
          shirt: pal[0], pants: pal[1], hat: pal[2], hair: ['#3a2c3a', '#5a3b34', '#6a4d3a', '#2d3a52', '#7b5a8a'][serial % 5],
          skin: ['#ffd6b8', '#f3c4a2', '#e7b48f', '#ffdcc4'][serial % 4], hasHat: serial % 4 === 0, bag: serial % 3 === 0,
          total: total
        });
        serial++;
      }
    }
    return out;
  }

  NRT.WorldData = { LANDMARKS, QUESTS, NAMED_NPCS, STALLS, ROADS_RAW, RIVER_RAW, POSTCARDS_RAW, TRAFFIC_ROUTES, buildWorld };
})(window.NRT = window.NRT || {});




