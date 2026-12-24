# 最终验证报告 · 霓虹河谷小镇

- 验证时间：2026-12-24 17:4x–18:1x CST（第一版可提交稿）
- 环境：Windows 11、PowerShell 7.6.4、Node v22.23.2、Chrome（`C:\Program Files\Google\Chrome\Application\chrome.exe`，headless=new CDP）、Python 3.13 + Pillow、git 2.56.1
- 项目根：`D:\NeonRiverTown`

## 1. 玩法全流程（`node scripts/test.mjs`）

**结果：22 / 22 步通过，`pass = true`，控制台 errors = 0。** 原始报告见 `transcripts/test-report.json`（脚本每次运行会重写 `scripts/test-report.json`）。

| # | 步骤 | 关键实测值 | 结果 |
| --- | --- | --- | --- |
| 1 | 开始游戏 | 点击开始按钮后 `started=true`、HUD 显示、开始页隐藏、出生 `(1372,1602)`、相机 `(1359.5,1598.2,0.96)` | 通过 |
| 2 | W 步行 | 650 ms 向北移动 110.8 单位，未撞摊位 | 通过 |
| 3 | Shift 冲刺 | 向东 145.4 单位 | 通过 |
| 4 | 水岸阻挡 | 从 `(1200,950)` 向南冲河，停在 y=1026.85，`inWater=false` | 通过 |
| 5 | 与阿葵对话 | `E` 打开对话，名字「阿葵」，动作「接受委托 · 去钟楼」 | 通过 |
| 6 | 接受委托 | `stage=1`、`coins=30`、`completed[0]=true`、委托卡「第 2 / 6 站 · 校准暮光钟」、路线 20 点 / 1528、toast 2 条 | 通过 |
| 7 | 一键上车 | 离车较远按 `F` 自动召唤并上车，`driving=true`，车 `(1314.5,1413.8)` | 通过 |
| 8 | 公路加速 | 速度 255.6 世界单位，仪表显示 `72` km/h，档位「D 前进」 | 通过 |
| 9 | 过桥 | 从 `(1581,1262,-π/2)` 直行：桥中 `(1581,1224)` `onBridge=true`；桥北 y=802.8、`inWater=false`、区域「暮光钟楼」、路线长度 145 | 通过 |
| 10 | 桥栏杆阻挡 | 桥中朝西撞栏杆，停在 x=1497.1（仍在桥面内）、速度 0、未落水 | 通过 |
| 11 | 倒车 | 速度 -85.4，档位「R 倒车」 | 通过 |
| 12 | 下车 | 落点 `(1536,1391.2)` 不在水里，距车 36，非驾驶态 | 通过 |
| 13 | 完成钟楼站 | 抵达横幅「抵达地标 · 暮光钟楼」；`E` 后 stage=2、coins=125、完成「校准暮光钟」+80、下一站云杉车站、新路线 659 | 通过 |
| 14 | 完成车站站 | `E` 后 stage=3、coins=225、+100、下一站金穗农场、路线 2236 | 通过 |
| 15 | 完成农场站 | `E` 后 stage=4、coins=345、+120、下一站河谷观景台、路线 2206 | 通过 |
| 16 | 完成观景台站 | `E` 后 stage=5、coins=495、+150、下一站归航灯塔、路线 2311 | 通过 |
| 17 | 完成灯塔站 | `E` 后 stage=6、coins=795、+300、allDone=true、路线清空 | 通过 |
| 18 | 全链完成状态 | 标题「黄昏巡游 · 圆满落幕」、步骤「巡游完成 · 6 / 6」、距离「自由探索中」、明信片 1/6（过桥时自动拾取 bridge 明信片 +15 已计入 795） | 通过 |
| 19 | 明信片拾取 | 传送到码头明信片 `(2610,1246)` 后自动拾取 pier +15，coins=810，卡片 2/6 | 通过 |
| 20 | 全图 `M` | 打开：全图可见、canvas 非空；再按 `M` 关闭并隐藏 | 通过 |
| 21 | 帮助 `H` | 打开：帮助面板（按钮「继续黄昏巡游 ▶」）；再按 `H` 关闭恢复 | 通过 |
| 22 | 小地图 | 524×360 canvas，采样 1887 个不透明像素，非空 | 通过 |

补充：`node scripts/smoke.mjs` 首次快速验证无控制台报错，世界数据为 29 栋房屋、280 个障碍、230 棵树、27 个道具、24 个行人、55 盏路灯、6 个地标、6 个委托、6 张明信片；`scripts/qa.mjs` 输出 4 张 QA 截图（正常游玩 / 驾驶导航 / 全图 / 帮助）目视正常，`renderer.render` 平均约 11.13 ms/帧。

## 2. 截图（最终交付）

`node scripts/shoot.mjs` → `python scripts/export_shots.py`；均由 `?shot=` 场景直接渲染、CDP 抓 1280×720 原图、Pillow 仅重编码为 JPEG（未裁剪/未合成/未修图）。

| 文件 | 场景 | 大小（bytes） | 尺寸 | JPEG 质量 | SHA-256 前 16 位 |
| --- | --- | --- | --- | --- | --- |
| `screenshots/1-panorama.jpg`（cover） | `?shot=panorama` 小镇全景 | 243,485 | 1280×720 | 84 | `88D476FCD41D9366` |
| `screenshots/2-bridge.jpg` | `?shot=bridge` 开车过桥 | 247,836 | 1280×720 | 89 | `6CFDE8602AC24377` |
| `screenshots/3-market.jpg` | `?shot=market` 集市接任务 | 247,608 | 1280×720 | 88 | `3A0A8E9CF874CF3A` |
| `screenshots/4-lighthouse.jpg` | `?shot=lighthouse` 灯塔地标 | 236,844 | 1280×720 | 89 | `396ACC8A7DF54430` |

全部 ≤ 262,144 bytes（256 KiB），`screenshots/` 内只有这 4 个图片文件。`shots.json` 记录对应查询参数。

## 3. 参赛构建（`main.ts`）

命令（PowerShell）：

```powershell
cd D:\NeonRiverTown
$env:MAKEFUN_OUTPUT_DIR='out'; node main.ts
```

输出：

```text
[neon-river-town] game files: 16, screenshots: 1-panorama.jpg, 2-bridge.jpg, 3-market.jpg, 4-lighthouse.jpg
[neon-river-town] dossier written: 1469067 bytes -> out\dossier.json
```

- 退出码 0。
- `out/` 内容：`out/game/`（`index.html` + `src/` 下 14 个 JS，共 15 个文件、351,466 bytes）、`out/screenshots/`（4 张 JPG，与 `screenshots/` 字节一致）、`out/dossier.json`（**1,469,067 bytes**，< 1.5 MiB = 1,572,864 bytes）。
- `dossier.json` 最终 SHA-256：`54F8B14C2FE5443D366C44422BFE0945F94D70E108FC65A28BFF85327D19AA69`。
- 确定性：连续运行两次 `node main.ts`，两次 `out/dossier.json` 的 SHA-256 一致（此前在 favicon 修改前测得 `B45F6E86…F38A` 两次相同；修改 `index.html` 后重建为当前 1,469,067 B 版本）。
- `game/index.html` 33,377 bytes（≤ 1 MiB）。
- `vendor/makefun-game.ts` 与 kit 副本 SHA-256 完全一致：`DC67187521B24025FF952F8C231485A6EB92D6D71D29EDD2A08154FFB4376129`；`serve.ts` 与 kit 原样一致（True）。`main.ts` 由 starter 增强，未改 vendor 的 caps / refusal 逻辑。

### `main.ts` 与 kit starter 的差异

- 校验 `game/index.html` 存在，否则报错退出 1。
- 校验 `screenshots/` 至少 3 张、至多 4 张 PNG/JPEG，否则退出 1（避免带 starter 默认图或空目录构建）。
- 构建前 `rmSync` 清理旧的 `out/game` 与 `out/screenshots`，避免残留旧文件。
- 复制后统计并打印 `game/` 文件数与截图清单；`buildDossier` 返回值先存变量，写盘后打印字节数。
- 其余（复制截图、写 dossier、caps、refusal 报告）沿用 starter 逻辑。

## 4. HTTP 模式验证（`serve.ts`）

- 启动 `node serve.ts --port 8123`（后台），无头 Chrome 访问 `http://127.0.0.1:8123/`。
- 页面 14 个脚本全部成功加载（`config → utils → world-data → input → audio → buildings → terrain → scenery → journey → life → hud → renderer → shots → main`），资源列表里没有任何外部 URL，只有 `game/src/*.js`。
- 点击开始按钮后 `started=true`，按 `E` 打开阿葵对话 `dialog.name = "阿葵"`。
- 首次检查发现唯一控制台报错为 `/favicon.ico` 404（浏览器默认请求，不是游戏资源）；在 `game/index.html` `<head>` 添加内联 `data:image/svg+xml` favicon 后复测 **errors = []**（0 报错、0 404、0 外部请求）。
- 测试完成后停止后台服务。

## 5. 离线（`file://`）说明

所有玩法测试、截图与 QA 均使用 `file:///D:/NeonRiverTown/game/index.html` 直接打开（`scripts/browser.mjs` 的 navigate 目标），14 个 `defer` 脚本相对路径全部正常加载，无控制台报错，证明双击 `game/index.html` 可离线游玩。

## 6. Git 与仓库

- 仓库：`https://github.com/a1409769526-code/makefun-neon-river-town-20261224`（公开，main）。
- 本地配置仓库级作者（沿用历史作者）：`才疏学浅 <a1409769526@gmail.com>`。
- 第一次提交：`9a810cbe21788aa7800b2821e4a4c07670e167b1`（`Build Neon River Town: playable dusk open-world town with quest chain and real screenshots`），覆盖 `.gitignore`、`README.md`、`game/`（15 文件）、`main.ts`、`serve.ts`、`shots.json`、`vendor/makefun-game.ts`、`screenshots/`（4 图）、`scripts/`（自测脚本与报告，不含 raw）、`transcripts/`（不含本报告）。
- 本地凭据可用：`GIT_TERMINAL_PROMPT=0 GIT_ASKPASS=echo git push origin main` 成功，`5c62fc2..9a810cb main -> main`；`git ls-remote origin main` 返回同一 commit，`git status` 显示 `main...origin/main` 同步。**已成功推送到既有仓库，未新建仓库、未绕过登录、未提交比赛。**
- 随后仅补充本文件 `transcripts/test-report.md` 与可能的小文档修订，并以第二个普通提交推送，不改变游戏、截图与 `dossier.json`。

## 7. 未做 / 限制

- 未运行 `makefun.mjs enter/submit`，未消耗提交次数；提交由「小梦」确认后操作。
- 未切换模型到 DeepSeek V4.1（当前会话无法切换），实际执行模型不是 DeepSeek V4.1，已在 README 与回报中说明。
- `transcripts/` 为整理后的制作记录 + 自测报告，不是 harness 原始会话日志，不含 token usage / run record；官方 Transcript gate 如要求原始日志，需「小梦」另行用真实会话记录上传。
- 未针对 Firefox / Safari / 移动触屏做适配测试。