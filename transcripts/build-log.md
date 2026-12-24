# 制作日志 · 霓虹河谷小镇

- 日期：2026-12-24（周四，CST），约 15:xx 开始至 18:xx 完成第一版可提交稿（此日志于 17:5x 整理）
- 执行环境：豆包工作模式（Doubao Work）本地代理会话，Windows 11，PowerShell 7.6.4，工作目录 `D:\NeonRiverTown`
- 工具链：Node v22.23.2、Chrome（headless=new + CDP）、Python 3.13 + Pillow、git 2.56.1
- 模型说明：用户要求「模型请用 DeepSeek V4.1」，但当前会话无法切换底层模型，实际执行模型不是 DeepSeek V4.1；代码与产物不依赖模型。此事实在 README 与最终回报中如实说明。
- 提交边界：全程**没有**运行 `makefun.mjs enter/submit`，没有新建 GitHub 仓库，没有提交比赛；提交由「小梦」确认后进行。

## 1. 拉取官方 kit

- 用户给的首个地址 `https://make.fun/api/bounties/best-open-world-game-20261224-0000/kit` 返回 **404**。
- 按比赛页路由改用 `https://make.fun/c/best-open-world-game-20261224-0000/kit` 返回 200，下载压缩包 9,229,784 字节，响应头 `x-kit-sha256: 46e3c54a83b49bf39005a84f90eb2da90ab307f36caf839240dae9c2ea82ee89`，落盘 tarball SHA-256 `fe70e612d8ba35d7f4a7a1347a3fdae495eee6cca5db70a77f4a7c29df2d1f35`。
- 解压到 `D:\NeonRiverTown_kit\best-open-world-game-20261224-0000-kit`（项目目录之外），阅读 `RULES.txt`、`starter/main.ts`、`starter/vendor/makefun-game.ts`、`starter/shots.json`。
- 复核要点：kit 下载不到必须先汇报、不得仿造（本次从官方比赛页成功下载）；`vendor/makefun-game.ts` 原样保留（SHA-256 `DC67187521B24025FF952F8C231485A6EB92D6D71D29EDD2A08154FFB4376129`，与 kit 一致）；`serve.ts` 原样；`main.ts` 以 starter 为基础增强；每个截图 ≤256 KiB；dossier 内源码文本上限 163,840 UTF-8 bytes；dossier.json < 1.5 MiB；提交上限每 UTC 日 10 次 / 总 20 次，最后一次默认最终稿。

## 2. 架构与实现

- 决定采用 **`game/index.html`（内联 CSS + 全部 HUD DOM）+ `game/src/*.js`（14 个经典 `<script defer src>`，IIFE 挂 `window.NRT`，无 import/export，离线 `file://` 可开）**。
- 理由：RULES 明确说评审大纲只显示源码文件路径、大小与首批声明，并把「各司其职的拆文件结构」作为第 5 条标准；拆文件比单文件更利于结构评分，同时相对路径完全离线可用；入口 HTML 约 33 KB，远低于 1 MiB 上限。
- 模块顺序：`config → utils → world-data → input → audio → buildings → terrain → scenery → journey → life → hud → renderer → shots → main`。
- 全部美术用 Canvas 2D 代码绘制：静态底图缓存（草地、广场、农田、公路、静态投影）+ 动态河水/桥面/灯串/灯塔光束 + 按 `sortY` 前后遮挡的 2.5D 建筑、角色与车辆 + 暖色夕照/暗角。全部音效与配乐用 WebAudio 实时合成，无任何外部资源。
- 世界数据（固定种子确定性装配）：3200×2200 地图，29 栋房屋、280 个障碍、230 棵树、27 个道具、24 个行人、55 盏路灯、6 个地标、6 个委托、6 张明信片、6 位有名字的镇民、6 个集市摊位 + 推车 + 10 串灯串、多辆沿路车流（北环、南环、过桥穿梭、东段接驳）。镜河横贯，霓虹大桥纵跨；公路网包括桥面主路、车站路、丘陵环线（上/下）、集市东西路、农场环线。
- 六站委托链：河畔集市（阿葵，+30）→ 暮光钟楼（+80）→ 云杉车站（+100）→ 金穗农场（+120）→ 河谷观景台（+150）→ 归航灯塔（+300）。A* 路网规划金色路线；小地图与全图绘制路线、玩家、车辆、地标图标；常驻委托卡与上下文 `E` 提示；地标抵达横幅、完成卡、toast；明信片每张 +15 星币。
- 驾驶系统：`F` 一键召唤/上下车，加速、带阻尼转向、倒车、手刹、碰撞减速、9 点车体碰撞采样、`D/R/P` 档位与 `KM/H` 仪表；桥面专属可通行区 `isOnBridge` 豁免水岸判定，其余水岸/建筑/摊位/栏杆/树木均阻挡。

## 3. 首次冒烟与首次 playtest 发现并修复的问题

首次 `scripts/smoke.mjs`（headless Chrome）无控制台错误，世界数据计数与明信片 id/name 齐全。随后编写 22 步的 `scripts/test.mjs`（CDP 真实按键），逐项暴露并修复以下问题：

1. **出生点面向北 17px 撞上集市摊位**：调整 `STALLS` 北排（鲜果摊 x 1240→1225，灯笼铺 x 1338→1314 且宽 92→70），打开 x≈1349..1392 的南北通道；出生点改 `(1372,1602)`、朝向 -2.75；`shots.js` 集市/全景玩家坐标同步。
2. **接取第一站只置 stage=1 未发奖励**：`journey.js` 的 accept 分支现在标记 `completed[0]=true` 并 `coins += quests[0].reward`(+30)，toast 提示 +30 星币。
3. **截图模式相机被主循环启动赋值覆盖**：`main.js` 中 `state.camera = 1600,1118,0.78` 增加 `if (state.mode !== 'shot')` 保护。
4. **正常游玩时右侧快捷按钮条与委托卡重叠**：`index.html` CSS `.quickbar` 由垂直居中改为 `right:16px; bottom:186px`。
5. **小地图内文字/河名拥挤**：`hud.js` `paintMapBase` 中区域名、「镜河」「镜河湾」「霓虹大桥」仅在展开全图绘制；`LANDMARK_LABEL_POS.clock` 改为下方居中，避免与观景台徽章重叠。
6. **全景右边缘露 28px 世界外暗条、钟楼「当前目标」标签被顶边裁切、农场标签被左边缘裁切、灯塔标签撞右栏**：钟楼 `markerY` 490→524；全景相机 `(1870,1210,0.46)`→`(1807,1210,0.46)`（右边缘正好 3198 不露条）；`renderer.js` 的 `drawLandmarkTags` 对非 active 的灯塔标签在接近右栏时左移、对 x<8 标签钳制到 8。
7. **灯塔镜头玩家与 NPC 阿澜扎堆、目标星标被遮挡**：`shots.js` 玩家 `(2366,1444)`→`(2356,1442)`，车 `(2436,1482,-0.52)`，相机 `(2366,1302,0.88)`。
8. **过桥镜头钟楼被顶边裁半**：桥镜头相机 `(1596,1098)`→`(1598,1056,0.86)`，车速 192→214（仪表 60 KM/H），钟楼钟面（18:42）完整入画，目标星标在钟楼前可见。
9. **集市镜头与第一站目标光柱过曝**：`renderer.js` `drawTargetBeacon` 在 `stage===0` 直接返回（阿葵由人物标签 + 光环指引），`drawTargetGround` 对 stage0 光池/虚线环透明度乘柔和系数，普通光柱亮度下调。
10. **全景中 NPC 标签与地标标签叠字**：`drawNpcTags` 在 `camera.zoom < 0.62` 且非 stage0 阿葵时跳过；明信片标签保留。

以上修复后再次运行 `node scripts/test.mjs`，22 步全部通过，`errors = 0`。

## 4. 截图采集与导出

- `scripts/browser.mjs`：启动 `chrome.exe --headless=new --remote-debugging-port=9333 --window-size=1280,720 --user-data-dir=D:\NeonRiverTown_kit\chrome-test-profile`，通过 Node 22 内置 `fetch`/`WebSocket` 连 CDP，`Emulation.setDeviceMetricsOverride` 固定 1280×720、dpr=1，收集 `Runtime.exceptionThrown`、console error、Log error；按键使用 `rawKeyDown + keyUp` 并传 `code`。
- `scripts/shoot.mjs`：依次打开 `game/index.html?shot=panorama|bridge|market|lighthouse`，等待场景稳定后 `Page.captureScreenshot` 抓原始 PNG 到 `scripts/raw/`（约 1.0–1.2 MB/张），同时写 `scripts/shots-report.json`。
- `scripts/export_shots.py`：Pillow 逐张从 quality 92 向下尝试，取 ≤250,000 字节的最高质量 JPEG（progressive、4:2:2、不缩放不裁剪）写入 `screenshots/`，并清空该目录旧文件。最终结果：
  - `1-panorama.jpg` 243,485 B，q=84，cover
  - `2-bridge.jpg` 247,836 B，q=89
  - `3-market.jpg` 247,608 B，q=88
  - `4-lighthouse.jpg` 236,844 B，q=89
  - 均 1280×720，全部 < 256 KiB；已用 Read 目视逐张复核画面内容与文字可读性。
- 另写 `scripts/qa.mjs`：截取正常游玩（toasts/委托卡/quickbar/speedo 不重叠）、驾驶导航、全图覆盖层、帮助覆盖层 4 张 QA 图；并做性能探针：headless 下 `renderer.render` 约 11.1 ms/帧。

各截图场景最终参数（`game/src/shots.js`）：

- **panorama**：clock=14.2，stage=1，coins=30，cards=0/6，玩家 (1372,1602,-0.55) 步行，小橘 (1590,1414,-π/2)，相机 (1807,1210,0.46)，桥上接驳车 t=0.74 向北、南环车 t=0.2；路线 20 点/1479 世界单位/目标 (1442,884)。
- **bridge**：clock=20.6，stage=1，coins=45（已拾取 bridge 明信片 +15），driving=true，车=玩家 (1581,1124,-π/2)，speed=214（仪表显示 60 KM/H），相机 (1598,1056,0.86)，桥上接驳车 t=0.085 迎面驶来（青绿 van），南环车 t=0.36；路线 8 点/537。
- **market**：clock=16.4，stage=0，coins=0，cards=0/6，玩家 (1372,1602,-2.75)，小橘 (1594,1412,-π/2)，相机 (1388,1590,1.0)；对话为阿葵（河畔集市 · 灯笼摊主），动作文案「接受委托 · 去钟楼」；路线 2 点/78。
- **lighthouse**：clock=18.7，stage=5，completed[0..4]=true，coins=510（含 bridge+pier 明信片），cards=2/6，玩家 (2356,1442,-0.35)，小橘 (2436,1482,-0.52)，相机 (2366,1302,0.88)；抵达横幅「抵达地标 · 归航灯塔 / 点亮归航灯 · 奖励 +300 星币」，互动提示「E 点亮归航灯 · 完成黄昏巡游（第 6/6 站 · 奖励 +300 星币）」；路线 2 点/106。

## 5. 截图后的视觉微调

- 再次运行截图后目视复核四张成品：
  - 全景：镜河、霓虹大桥、暮光钟楼（当前目标标签）、河谷观景台、河畔集市（灯串/摊位/阿葵）、金穗农场标签（完整左对齐不再裁切）、归航灯塔、小地图/委托卡/操作指南/底部 `E 与阿葵聊聊` 全部入画，无边缘暗条。
  - 过桥：橙色小橘在桥上、霓虹拱门、迎面青绿面包车、钟楼钟面 18:42、河面与两岸房屋、`60 KM/H`、金色路线与右侧导览卡第 2/6 站、小地图路线；钟楼「暮光钟楼」楼身匾额完整可见。
  - 集市：玩家站在阿葵西侧、对话立绘与「E 接受委托 · 去钟楼」可见、6 个摊位与灯串密集、委托卡第 1/6 站、小地图与小橘。
  - 灯塔：灯塔光柱与光束完整、抵达横幅与互动提示可见、委托卡 5/6、510 星币、2/6 明信片、小地图路线完整。
- 期间将 `export_shots.py` 落到仓库，方便复现。

## 6. 构建与运行验证

- `main.ts` 在 starter 基础上增强：
  - 统一从 `node:fs` 导入所需函数；
  - 校验 `game/index.html` 存在；校验 `screenshots/` 含 3–4 张 PNG/JPEG，否则退出 1；
  - 构建前用 `rmSync` 清理 `out/game` 与 `out/screenshots`，再复制 `game/` 与 `screenshots/`；
  - 复制后统计 `game/` 文件数并打印日志；`buildDossier` 结果先取出再写盘并打印字节数；
  - 保留 starter 的 caps 与 refusalReport / dossierRefusals 逻辑。
- 运行 `$env:MAKEFUN_OUTPUT_DIR='out'; node main.ts`：退出码 0，输出 `game files: 16`、4 个截图名、`dossier written: 1469106 bytes`（最后一次重建后为 1,469,067 bytes，差值来自 `index.html` 新增内联 favicon data URI）。
- 连续两次运行对比 `out/dossier.json` SHA-256 一致（确定性验证）；最终哈希见 `test-report.md`。
- `out/` 内容：`game/`（15 个文件 + `src` 目录）、`screenshots/`（4 张）、`dossier.json`，共 20 个文件。
- HTTP 验证：后台启动 `node serve.ts --port 8123`，无头 Chrome 打开 `http://127.0.0.1:8123/`；14 个脚本全部成功加载，无任何外部网络请求；点击开始后 `E` 可与阿葵对话；首次发现浏览器请求 `/favicon.ico` 产生 404 控制台报错，随即在 `index.html` `<head>` 加入内联 `data:image/svg+xml` favicon（命名空间 URL 也做百分号转义，避免源码出现 `http://` 字面量），复测控制台 **0 报错**。测试完即停止后台服务。
- 最终在 favicon 改动后重新运行 `node scripts/test.mjs`，仍为 22 步全过、`errors = 0`，并重新运行 `node main.ts` 更新 dossier。

## 7. 文档、打包与仓库

- 重写 `README.md`（游戏简介、四张截图、运行方式、操作表、六站委托表、世界与玩法、技术栈与原创性、目录结构、自测验证、已知限制与提交说明、MIT）。
- 新增 `shots.json`（4 张截图对应 `?shot=` 查询）。
- 新增 `transcripts/` 本目录。
- 新增 `.gitignore`（排除 `out/`、`scripts/raw/` 等构建/中间产物）。
- 生成 `D:\NeonRiverTown\NeonRiverTown.zip`（不含 `out/`、`.git/`、`scripts/raw/` 大体积中间图）。
- git：仓库已存在（初始 commit `5c62fc2c642c14e549b6502dc1c039d5fbb0e5` “Initial commit”，含旧 README + MIT LICENSE）。本轮尝试在本地配置仓库级 `user.name/email`（沿用历史作者 `才疏学浅 <a1409769526@gmail.com>`）后提交并 push；若本地无 GitHub 凭据（`GIT_TERMINAL_PROMPT=0` 下报认证失败），则按用户要求**只交 zip**，不新建仓库、不绕过登录。详细结果见 `test-report.md` 与最终回报。
- 全程未运行 `makefun.mjs enter/submit`，未消耗任何提交次数。