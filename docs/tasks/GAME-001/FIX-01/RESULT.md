# GAME-001-FIX-01 ｜ 复活倒计时、空中出手及离线结算

2026-12-26 · 已提交 [原 PR #2](https://github.com/fgmvrvptjv-svg/2026.12.23-/pull/2)，等待独立双审。只改开发分支 `codex/game-001-playable`。本轮两张执行单按各自的固定版本读取，资料分支未并入游戏。未合并、关单、部署、更新私密站点或购买服务。

[八招整改单](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/efcd6c948a2b6ac96066a28702fb58b71d63540a/docs/tasks/GAME-001/PRANK-01/FIX-01.md) · [#4 派单](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/4#issuecomment-8094927162) · [#4 领取](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/4#issuecomment-8094966059) · [历史整改单](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/1f04002e194349c01cded2a6d802b1017d63c6aa/docs/tasks/GAME-001/FIX-01/TASK.md) · [#5 领取](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/5#issuecomment-8094967935) · [派单时的报告](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/3327f5f98b0515781928715c7ca8baf1b1b392a1/docs/tasks/GAME-001/PRANK-01/RESULT.md)

| 检查点 | 完整提交 |
| --- | --- |
| main 基线 | [`9d079b971b2d22ff6a7bf56b88680a7616b69d41`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/9d079b971b2d22ff6a7bf56b88680a7616b69d41) |
| 派单、领取和实际起点，工作区干净，PR 和本地一致 | [`3327f5f98b0515781928715c7ca8baf1b1b392a1`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/3327f5f98b0515781928715c7ca8baf1b1b392a1) |
| H1 显示与逐帧复测 | [`88f1a82b141f6db19201b9ca75dbae50de275b73`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/88f1a82b141f6db19201b9ca75dbae50de275b73) |
| H2 空中出手采集 | [`bb0f4243f7db74bfb2b3275d50afa0fb2d672485`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/bb0f4243f7db74bfb2b3275d50afa0fb2d672485) |
| H3 离线结算验证 | [`d8c238ee208ef5f50ada9f15d4acf815a9140fa0`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/d8c238ee208ef5f50ada9f15d4acf815a9140fa0) |
| H2 补强第一发和重开检查 | [`a951b2be7366eb17646db2dfca528ef4f7041789`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/a951b2be7366eb17646db2dfca528ef4f7041789) |
| #4 命中同步与临界点测试 | [`871e23a24a183873d8a5f398b3dc82e892b581b2`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/871e23a24a183873d8a5f398b3dc82e892b581b2) |
| 共用缓存、升级测试和输出目录，最终代码 | [`217fc39af615c35faa291454755270d76f01f0c3`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/217fc39af615c35faa291454755270d76f01f0c3) |

[本轮代码范围](https://github.com/fgmvrvptjv-svg/2026.12.23-/compare/3327f5f98b0515781928715c7ca8baf1b1b392a1...217fc39af615c35faa291454755270d76f01f0c3)。其后只补文档和证据，含证据的完整提交号及固定链接见 [#4](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/4)、[#5](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/5) 和 [PR #2](https://github.com/fgmvrvptjv-svg/2026.12.23-/pull/2)。本页相对链接会跟随当前查看的提交。旧报告、旧截图和原件未改动。

## 结论和范围

H1、H2、H3 的本机复测通过。H1 只调整复活提示、编号牌相关显示及其回归测试。H2 和 H3 只调整采集与验证。游戏逻辑、服务器、人物、模式、地图、操作、伤害、计分和时长保持原样。本次 13 类规定命令在各自最终复测中全部通过。开发中实际发生的失败和未测项在下文及[八招报告](../PRANK-01/FIX-01/RESULT.md)中保留。

## 逐项复现与复测

### H1　复活倒计时可读性　通过（Windows Edge 触屏模拟）

**复现与修复**　在派单版 `3327f5f98b0515781928715c7ca8baf1b1b392a1`，倒计时先画在倒地位置，其他玩家的编号牌和引线随后覆盖文字。现在先算出仍在场玩家的编号牌、血条和引线位置，再按实际字形和描边大小给倒计时找空位。优先放在上方正中，遇到人或牌就向两侧、下一行找。保留被击倒动画和显示时长。编号、血条、引线仍然逐一对应玩家，牌边也留出了描边宽度。

**方法**　Windows 10.0.26200，Node.js 26.15.1，Playwright 1.66.1，无头 Edge 131.0.2903.70。568×320 触屏模拟，战场有效宽 348 CSS 像素。p0 对 7 名电脑，全程按住投掷、连发，按原规则逐步重放 5400 步。按倒地计时独立判断哪些帧应显示倒计时，每帧都核对实际显示的文字、秒数、位置、字号、描边、编号、血条、引线和边界。从画布调用读取字形和圆角牌面，不沿用以前的固定坐标。将各层分别画到透明画布，同一像素两层透明度都达到 128 才算重叠。字体为 `900 41.3793px "Microsoft YaHei", sans-serif`，小屏折算约 12 CSS 像素，描边约 3 CSS 像素。使用本机实测值，字体不同会改变旧版相交次数。

| 测量项 | 派单版 | 修复后 |
| --- | ---: | ---: |
| 应显示且实际显示正确的倒计时帧 | 1235 | 1235 |
| 文字外框与牌面外框相交 | 413 | 0 |
| 字形与牌面、牌边、引线各自重叠 | 374、414、47 | 0、0、0 |
| 文字描边与牌面、牌边、引线各自重叠 | 442、458、56 | 0、0、0 |
| 文字或描边越出战场 | 0 | 0 |

各列可能同时发生，不能相加。[第 4351 步](evidence/h1/battle-respawn-4351.png) 的字形与牌面重合像素从 1204 降到 0，[第 4713 步](evidence/h1/battle-respawn-4713.png) 从 1447 降到 0。[窄屏靠左与宽屏靠右](evidence/h1/battle-respawn-edges.png) 另用专用场景检查 568×320 和 844×390、三人同时在复活期且上方被占的情况，提示均完整，全部重叠项均为 0。图片保留战场画布原始分辨率。[逐帧明细](evidence/h1/frames.csv) 的 box 是相交的编号牌数，其后六列是重合像素数。[汇总与关键帧坐标](evidence/h1/summary.json) 保存了字形、编号牌圆角和引线数据。

**运行记录**

- 修改前先复制派单版测试，只调整输出目录和相对导入路径，执行 `node .tmp/fix/h1-old.mjs` 用时 6.96 秒。原断言仅比较相交次数没有增加，虽然命令通过，实际仍有 413 帧外框相交。[原始日志](evidence/h1/baseline/original.txt) 和 [旧截图](evidence/h1/baseline/battle-respawn.png)。
- 保持派单版绘制不变，设 `H1_OUTPUT=.tmp/fix/h1-before/` 后执行 `npm.cmd run test:prank-battle` 用时 17.12 秒。新断言捕获 413 帧外框相交、374 帧字形被牌面遮挡，按预期失败，退出码为 1。[失败日志](evidence/h1/baseline/failed.txt) 和 [旧版逐帧明细](evidence/h1/baseline/frames.csv)。
- 修复后执行 `npm.cmd run test:prank-battle` 用时 19.34 秒，通过。[通过日志](evidence/h1/passed.txt)。[跨层发射](evidence/h1/battle-vertical.png) 横向差 4、0、−4 三种情形均从第 4 帧起贴合真实弹道，第 10 帧命中，余 75 血。向下投掷被平台截住，目标仍为 100 血，污迹出现并消退。[乱斗连发](evidence/h1/battle-rapid.png) 仍为 5 发，命中 5 次，余 25 血。

### H2　空中出手（A3）

[H2 单独提交](https://github.com/fgmvrvptjv-svg/2026.12.23-/compare/88f1a82b141f6db19201b9ca75dbae50de275b73...bb0f4243f7db74bfb2b3275d50afa0fb2d672485)从 `88f1a82b141f6db19201b9ca75dbae50de275b73` 到 `bb0f4243f7db74bfb2b3275d50afa0fb2d672485`。首轮两组片段在整合工作区运行，受测脚本与上述提交相同。

在 Windows、Node.js 26.15.1、Edge 131.0.2903.70 上，用两个独立浏览器进程建房。一个是 1440×900 键盘端，一个是 844×390 触屏模拟端。测试通过真实按键、浏览器触摸事件和 WebSocket 消息观察，不改游戏状态、时间、弹道或服务器。

**整改前。** 从 `3327f5f98b0515781928715c7ca8baf1b1b392a1` 单独取出游戏和原测试，只跑双人房，旁听两端收发包，另外两个页面各跑一局七电脑乱斗。保留原脚本松手、等 190 毫秒、再定位投掷按钮的顺序。

- [未加延迟的对照](evidence/h2/before-0.jsonl)通过，含启动与整局 103.569 秒。两人在服务器快照第 33 步离地、第 54 步出手、第 78 步落地。[电脑截图](evidence/h2/before-match-pc.png)和[触屏模拟截图](evidence/h2/before-match-mobile.png)保留了本局画面。
- [驱动延迟复现](evidence/h2/before-900.jsonl)失败，含启动与等待 50.154 秒。由于本机自然负载下未直接复现，专门在原有 `await wait(190)` 后、定位按钮前，仅给测试驱动再加 `await wait(900)`。两端看到第 109 步离地、第 153 步已经落地，驱动到第 186 步才发令，两个客户端发包时各自最后收到第 190 步，两端首次看到投掷均在第 195 步，方向及球速均正确。等待空中投掷 6 秒超时，原因是输入晚了。此案例只证明采集存在时序风险，不代表正常操作会出现 900 毫秒延迟。

**整改后。** [联机测试](../../../../tests/online.js)在移动前就取得摇杆、跳跃、投掷位置。两端都收到双方离地的快照后立即发出投掷指令。新增按人核对首次出手在离地到落地之间，方向、水平与竖直速度、两端所见服务器步数一致。失败会记录输入是否发出、是否落地后才发包、是否收到动作和两端是否一致。原有空中投掷和朝向断言仍保留。

| 命令 | 负载 | 连续结果 | 两端确认离地至发令 | 发令至观察到输入包 | 离地至首次投掷 | 总耗时 |
| --- | --- | --- | --- | --- | --- | --- |
| `node tests/online.js --air 10` | 普通 | [10/10](evidence/h2/air-normal.jsonl) | 2.0～11.6 毫秒 | 2.3～18.0 毫秒 | 2～6 步 | 32.024 秒 |
| `node tests/online.js --air 10 --load` | 另两页各跑七电脑乱斗 | [10/10](evidence/h2/air-load.jsonl) | 3.0～10.8 毫秒 | 4.3～28.9 毫秒 | 3～6 步 | 42.520 秒 |

首轮共 20 次独立开房，两组全部通过，无重试。每名角色第一次出手时距离落地至少还差 39 步。逐轮日志的 `pc`、`mobile` 表示观察端，`players` 依次为键盘玩家、触屏模拟玩家。`ms` 是相对本轮起点的观察时间，`input` 的 `frame` 是发包时已收到的最近快照，动作的 `frame` 是首次看见该动作时的服务器步数。时间差包含测试工具开销，不是公网延迟。两端同机，未验证真实手机和电脑跨设备输入。

**加严后复跑。** 首轮通过后补上两道检查。首次出手的快照必须自带对应弹丸和速度，不能由下一发补过。发出重开要求后，两房所有客户端都要收到第 0 帧，玩家身份、人数与上局相同，时间 90 秒、满血、积分及冷却归零、场上无球，逐端完整首帧一致。重新运行两组片段各连续 10/10 通过。没有添加七电脑负载的 10 次确认至发令为 1.1～12.1 毫秒，添加负载的 10 次为 2.2～71.2 毫秒。同时另有本机回归命令在执行。两个 JSONL 文件前十行和后十行分别记录这两轮，共 40/40。

**90 秒整局。** 两轮均同时开一间双人房和一间八连接房，游戏起始时间 90 秒，结算时间 0 秒。对照相同房间每次收到的步数、命中和击倒事件、逐人血量和分数，另比每秒快照、最终玩家状态、排名和重开。双人另核对两个浏览器页面的实际成绩。对照按每场的真实得分计算，没有写死比分。

| 轮次 | 双人房每端快照数 / 命中事件 | 八人房每端快照数 / 命中事件 | 结算和重开 |
| --- | --- | --- | --- |
| 首轮 | 1799 / 108 | 1800 / 573 | 一致，[两端截图](evidence/h2/first/) |
| 加严后 | 1800 / 112 | 1801 / 572 | 一致，双方第 39、42 步在空中首次出手 |

[两轮实测记录及名次](evidence/h2/online.jsonl) · [电脑战斗](evidence/h2/match-pc.png) · [触屏模拟战斗](evidence/h2/match-mobile.png) · [电脑结算](evidence/h2/online-pc.png) · [触屏模拟结算](evidence/h2/online-mobile.png)。两轮双人比分恰好都是 13、11，八人按入场顺序为 20、17、16、15、15、11、11、6。八连接用 8 个真实 WebSocket 客户端，未模拟八位真人的操作。

### H3　手机离线结算时测试驱动误报

Windows、Node.js 26.15.1、Playwright Chromium 161.0.8219.4 和 WebKit 27.2，均为 812×375 触屏模拟。用 `git show` 取 `3327f5f98b0515781928715c7ca8baf1b1b392a1` 的 `server.js`、`public/`、`tests/mobile-offline.js` 到隔离目录，游戏代码不变。每局都等缓存就绪，关闭本地服务，开启浏览器断网模拟，关旧页重进，给布偶起名、使用气球、重置，再选 7 名电脑。

| 旧版检查 | 实测结果 | 证据 |
| --- | --- | --- |
| 原脚本常规局，仅更改证据路径 | 两引擎通过，总耗时 115.724 秒。旧脚本从开局点击返回后计时，读到 90.033、89.241 秒 | [日志](evidence/h3/old-normal.txt) · [Chromium](evidence/h3/before-regular/chromium-offline.png) · [WebKit](evidence/h3/before-regular/webkit-offline.png) |
| 旧循环读到 0:02 后插入 `await page.waitForTimeout(2160)`，再按原顺序点技能、普攻、跳跃 | 退出码 1，总耗时 114.855 秒。Chromium 的驱动实际等了 2191 毫秒，点击技能超时。WebKit 这次轮询没采到 0:02，重开后才读到 1:29，原断言失败，不能算命中目标时序 | [全部失败记录](evidence/h3/old-delayed.txt) · [Chromium 超时时的结算](evidence/h3/before-delayed/chromium-timeout.png) · [WebKit 结算](evidence/h3/before-delayed/webkit-offline.png) |
| WebKit 单独复跑。在剩余 3～5 秒时让测试驱动等到 0:02，再做同样延迟 | 实等 2161 毫秒，复现技能点击超时，退出码 1，总耗时 113.054 秒 | [日志](evidence/h3/old-webkit.txt) · [超时时的结算](evidence/h3/before-webkit/webkit-timeout.png) |

两次目标误报都因技能键随结算页出现而隐藏。原脚本等待 12 秒后抛错。取证代码在此时截屏、读出八行成绩和零页面错误，确认再来一局为 1:30、八人零分，再原样抛出异常。日志只去除了本地绝对路径。

**整改只涉及 `tests/mobile-offline.js`。** 每次输入前都检查游戏页、按键和倒计时。延迟局强制覆盖 0:02 检查后等待 2160 毫秒再发出触屏输入，漏测会失败。只有因对局结束后按键隐藏而产生的点击超时才进入待核验状态。用页面点击和界面切换的时间差核实 90 秒对局（允许 89.95～95 秒，不计驱动等待和截图），核对八名玩家、逐行分数、名次与并列、页面错误及重开首帧。重开须显示 1:30、八人分数全为零。没有改游戏时间或战斗逻辑。

**同版游戏复测通过。** 在上述隔离副本运行修复后的脚本，仅将截图目录指向 `h3/self/`，总耗时 229.238 秒，退出码 0。四局均有八行有效成绩、无页面异常、重开 1:30 且全员零分。[四局完整日志](evidence/h3/self.txt)

| 触屏模拟引擎 | 常规局 | 检查后延迟局 |
| --- | --- | --- |
| Chromium | [90.011 秒](evidence/h3/self/chromium-regular.png) | [90.013 秒](evidence/h3/self/chromium-delayed.png)，驱动实等 2161 毫秒，技能键超时后核验通过 |
| WebKit | [90.018 秒](evidence/h3/self/webkit-regular.png) | [90.039 秒](evidence/h3/self/webkit-delayed.png)，驱动实等 2161 毫秒，普攻键超时后核验通过 |

**反例通过。** 两引擎都在重开后立即退回主页，旧八行成绩仍在页面结构中，但未发生本局结算。此时实际点击隐藏技能键触发的超时仍会抛出。再用真实观测记录的副本，分别代入 50 秒、130 秒、缺一行、模拟页面错误、重开 1:29、重开残留分数，全部被拒绝。后六项是判定函数反例，未改动正在运行的游戏。

**复跑方法**　按 README 安装 Chromium 与 WebKit 后运行 `npm.cmd run test:mobile-offline`，默认包含两引擎的常规局、延迟局和反例。浏览器断网模拟与停止本地服务不能替代手机真机飞行模式。

**整合工作区复跑。** 四局均用 812×375，八行、名次、用时、重开和反例均通过。[运行输出](evidence/shared/test-output.txt)含两次驱动实等和结算记录。WebKit 窄屏截图底部的“返回主页”下沿在首屏之外，八行成绩和“再来一局”完整可见。本项实际点击的是“再来一局”，未单独验收该尺寸下结算页的“返回主页”。

| 浏览器 | 常规 | 0:02 后多等 2160 毫秒 |
| --- | --- | --- |
| Chromium | [90.014 秒](evidence/h3/chromium-regular.png) | [90.013 秒](evidence/h3/chromium-delayed.png) |
| WebKit | [90.024 秒](evidence/h3/webkit-regular.png) | [90.010 秒](evidence/h3/webkit-delayed.png) |

## 两单共用验收

| 分项 | 结论与证据 |
| --- | --- |
| P0、P1 | 通过。批准的单文件原件按固定提交取出，校验长度和 SHA-256，实际运行并逐招比较，540 对无差异。[八招并排图](../PRANK-01/FIX-01/evidence/compare.png) |
| P2 | 通过。21 发先复现旧版异常，再验整数、小数起点各 105 个时刻。重播、切招、洗掉、重置、返回及限流前请求均通过。[逐发复测和中间失败](../PRANK-01/FIX-01/RESULT.md) |
| P3 | 通过。H1 同输入复活遮挡为零，跨层和平台碰撞未改，恶搞 5、12、4 发，乱斗连发 5 发。[红衣动作及八人辨识](evidence/shared/actions.png) |
| P4 | 本机通过，真机未验证。三引擎各 6 组，另测升级、断网和联机，见下表。 |
| A1 离线 | 本机通过，真机飞行模式未验证。缓存准备后停服、浏览器断网、重启、起名、八招、七电脑整局与重开，断网联机有提示，恢复后第二页同房。[断网](evidence/shared/upgrade-offline.png) · [恢复](evidence/shared/upgrade-recovered.png) |
| A2 人机 | 通过。对战 1、7 名电脑分别 90.298 和 90.273 秒，结算重开均正常。七电脑局有并列第 1 和第 3。单测覆盖追击、跳台、冲刺、命中、复活和计分。[八人战场](evidence/shared/solo-eight.png) · [结算](evidence/shared/solo-result.png) |
| A3 联机 | 本机通过。两浏览器独立进程完整 90 秒，两轮均核对输入、命中、血量、成绩和重开，见 H2。手机与电脑跨设备待验。 |
| A4 人数与异常 | 本机通过。单人等待、2～8 人逐人数开局、拒绝第九人、错号、两房隔离、停止上报、心跳超时、掉线、退出、房主移交、只剩一人、补位和重开。2～8 人逐人数用短局，另有独立八连接整局。真机锁屏及八真人待验。 |
| A5 操作 | 浏览器自动化通过。键盘事件、触屏模拟、修正错房号、双指边跑边跳和投掷、技能、冲刺、滑出与取消、旋转、掉线转单机。[窄屏](evidence/shared/narrow.png) · [宽屏](evidence/shared/touch-844.png) · [旋转](evidence/shared/rotate.png)。系统后台和实体设备未验证。 |

### 01～04 及三引擎布局

01 起名不会误触静音。02 小屏横竖切换、八人编号及操作区检查通过。03 两个独立 90 秒房间分别让房主或客人先退，留在结算的人仍能看到原排名，可补人再开，中途只剩一人时回房间。04 用 100 和 500 毫秒两种帧间隔模拟前台低帧，10 秒后剩 1:20，模拟后台 30 秒不扣时，前台满 90 秒仅结算一次，重开归零。无头 Edge 切换标签时未派发预期后台事件，另行派发模拟事件通过。系统真实后台行为待验。

| 浏览器 | 横屏 568×320 | 横屏 844×390 | 竖屏 320×568 | 竖屏 390×844 | 缩高 568×180 | 电脑 1440×900 |
| --- | --- | --- | --- | --- | --- | --- |
| Windows Edge 131.0.2903.70 | [触屏通过](evidence/shared/layout-msedge-568x320.png) | [触屏通过](evidence/shared/layout-msedge-844x390.png) | [触屏通过](evidence/shared/layout-msedge-320x568.png) | [触屏通过](evidence/shared/layout-msedge-390x844.png) | [滚动通过](evidence/shared/layout-msedge-568x180.png) | [鼠标通过](evidence/shared/layout-msedge-1440x900.png) |
| Chromium 161.0.8219.4 | [触屏通过](evidence/shared/layout-chromium-568x320.png) | [触屏通过](evidence/shared/layout-chromium-844x390.png) | [触屏通过](evidence/shared/layout-chromium-320x568.png) | [触屏通过](evidence/shared/layout-chromium-390x844.png) | [滚动通过](evidence/shared/layout-chromium-568x180.png) | [鼠标通过](evidence/shared/layout-chromium-1440x900.png) |
| WebKit 27.2 | [触屏通过](evidence/shared/layout-webkit-568x320.png) | [触屏通过](evidence/shared/layout-webkit-844x390.png) | [触屏通过](evidence/shared/layout-webkit-320x568.png) | [触屏通过](evidence/shared/layout-webkit-390x844.png) | [滚动通过](evidence/shared/layout-webkit-568x180.png) | [鼠标通过](evidence/shared/layout-webkit-1440x900.png) |

每格链接到实测截图。正常尺寸核对起名、静音状态、八招可选、飞踢连击、冲洗、重置、控件边界、相互遮挡和可点击中心。四种手机尺寸还在演出中横竖切换，确认招式未重开。缩高模拟可用区域减少，核对起名区、按钮不重叠、提交和滚动点选八招，允许面板滚动。电脑用鼠标，未模拟手机输入法。主机 Edge 本次正常启动。

### 缓存和静态资源

[升级脚本](../../../../tests/upgrade.js) 读取历史提交 v2 `035cdcda50e116d03e475fb30fce007d37117fb9`、v3 `af864390ea923aab3b5a9a3f371da4682ddb6c4d`、v4 `3327f5f98b0515781928715c7ca8baf1b1b392a1` 和工作区 v5。共 15 个缓存条目，核对[清单](../../../../public/sw.js)已包含所有变更的游戏资源，本轮没有新增运行文件。旧标签存在时新版本等待，最后一页关闭后接管并清理旧缓存。逐个核对实际响应和缓存字节。v4、v5 都关服断网，保留临时浏览器资料重启，完整播放八招，另打一局七电脑，核对排名和重开。恢复同一地址的服务后从原页面建房、第二页加入。

[v2](evidence/shared/upgrade-v2.png) · [v3](evidence/shared/upgrade-v3.png) · [v4 八招](evidence/shared/upgrade-v4-prank.png) · [v4 结算](evidence/shared/upgrade-v4-result.png) · [v5 八招](evidence/shared/upgrade-v5-prank.png) · [v5 结算](evidence/shared/upgrade-v5-result.png)

### 运行记录

Windows 10.0.26200，Node.js 26.15.1，ws 8.23.4，Playwright 1.66.1，无头浏览器版本见上表。按 [README](../../../../README.md) 使用已有依赖和已安装引擎。PowerShell 用 `npm.cmd`。各脚本监听临时回环端口，截图输出到本轮专用目录。部分任务并行，表中为各自耗时，含命令启动、浏览器和清理。单项修完即回归，过程中对照原件发现的差异和小数计时修复仅涉及恶搞模式，最终重新运行八招、三引擎布局及缓存升级。H2 补强后也完成全量联机复跑。

[共用命令原始输出](evidence/shared/test-output.txt) · [八招命令原始输出及失败](../PRANK-01/FIX-01/evidence/test-output.txt) · [联机逐轮数据](evidence/h2/)。日志去掉本地路径及终端控制符，旧版专项和受控延迟失败见 H1～H3。

| 执行命令 | 实际耗时（秒） | 结论 |
| --- | ---: | --- |
| `npm.cmd test` | 7.994 | 23/23，跳过 0 |
| `npm.cmd run test:prank` | 47.912、123.123、164.179 | 首次失败，恢复发射插值后通过，再修小数起点后通过。附加临界点测试的开发中失败见八招报告 |
| `npm.cmd run test:prank-layout` | 132.803、170.106 | 两次通过 |
| `npm.cmd run test:prank-battle` | 18.324 | 通过，另有 H1 整改前后专项 |
| `npm.cmd run test:art` | 16.729 | 定格、八人标记和 195 帧动作采样通过 |
| `npm.cmd run test:layout` | 11.474 | 通过 |
| `npm.cmd run test:controls` | 18.572 | 通过，后台按模拟记录 |
| `npm.cmd run test:review -- --full` | 120.588 | 通过 |
| `npm.cmd run test:upgrade` | 236.740、266.219 | 两次通过，第二次针对最终代码 |
| `npm.cmd run test:mobile-offline` | 230.878 | 四局和反例通过 |
| `npm.cmd run test:browser` | 112.759 | 两局及恢复联网通过 |
| `npm.cmd run test:engines` | 20.230 | 两引擎离线、同房短局、排名、重开及离房通过 |
| `npm.cmd run test:online` | 103.626、104.158 | 双浏览器与八连接整局均通过 |
| `npm.cmd run test:online -- --air 10` | 73.107 | 加严后 10/10 |
| `npm.cmd run test:online -- --air 10 --load` | 59.830 | 加严后 10/10 |

## 未验证和补测办法

可用环境为同一台 Windows 电脑。无连接到本次测试的真实手机、微信、外放及手动输入设备，无第二台跨网设备、八位真人或已授权的公网联机环境。Playwright 输入、浏览器断网、缩小窗口、模拟后台事件和多个同机进程均按模拟记录。

- 在 iPhone Safari、安卓 Chrome、微信内置浏览器分别试起名，弹出真实输入法，横竖屏切换，双指跑跳和投掷。监听外放与静音切换，用实体键盘复测组合键。
- 首次缓存完成，关掉旧页面并开飞行模式，重新进入八招、人机对局，核对锁屏、切后台、回来后倒计时和输入。恢复网络再建房。
- 用手机和电脑在同一局域网，以已获准的测试环境补跨公网，分别打满 90 秒。另约八名真人测试多端并发、掉线、房主移交和重开，逐端录像对照排名、血量及计分。公开环境测试须由负责人另行安排。
