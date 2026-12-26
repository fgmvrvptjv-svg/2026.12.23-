# GAME-001-PRANK-01-FIX-01 ｜ 八招命中同步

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

## P0、P1　原件和八招画面

从 [批准的 HTML](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/b09f01303993f2f062758447bd1e7520e7219e32/docs/tasks/GAME-001/PRANK-01/reference/index.html) 用 `git show` 取出原始字节，在 Edge 打开并运行。长度 139276 字节，SHA-256 为 `2cc2a7c973650885dc37d2f3e1bc4adedd891e94a193b7bd03f9c7fb8daaed8d`。[原八招执行单](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/4701b356dae3d22f987fff01a8e68f2b27b156f7/docs/tasks/GAME-001/PRANK-01/TASK.md)。

沿用原来的逐帧取样时间，按未经缩放的画布 RGBA 字节计算 SHA-256，与工程页在相同相对时刻的画面逐一比对。每 80 毫秒取样，补充定格、回位前后和逐击前后 1 毫秒。专测命中正点的样本另算，原 540 对没有删除，也没有加入容差。下表中的回位单位为毫秒。

| 招式 | 回位 | 原定画面对数 | 最终差异时刻 |
| --- | ---: | ---: | --- |
| 爆浆糊脸 | 4250 | 59 | 无 |
| 屁屁五连喷 | 4800 | 75 | 无 |
| 粑粑机枪 | 5050 | 93 | 无 |
| 喷射飞踢 | 5400 | 81 | 无 |
| 踩屎起飞 | 4150 | 57 | 无 |
| 巨屎压顶 | 5150 | 70 | 无 |
| 飞天马桶塞 | 3800 | 53 | 无 |
| 屁屁气球 | 3800 | 52 | 无 |

[540 对逐帧摘要](evidence/frames.json) · [逐发起点、落点与回位时间](evidence/shots.json) · [八招并排对照图](evidence/compare.png)

## P2　计数、弹丸、爆点、黏附、布偶和声音

**原因和修改**　原版分别用加法、连减和飞行进度判断同一次命中。小数运算只差一点点，也会让显示顺序错开。现在 [事件表](../../../../../public/prank-motion.js) 在初始化时把每一发的计划发射、命中时间写成整数毫秒。[绘制](../../../../../public/prank.js) 直接用当前时间与开招时间加命中偏移比较，保留当前时间精度。已命中的发数决定连击和哪些弹丸消失，命中时间也决定爆点、黏附、布偶摆动、震动及音效请求。保留原件的发射姿势和连续弹道插值，沿用 [原有污渍去重](../../../../../public/prank-mud.js)、音效限流和过期音效处理。

**如何判断**　先在派单版留证，再测修复版。[主测试](../../../../../tests/prank.js) 分别加载派单版和当前版的脚本。[边界测试](../../../../../tests/prank-boundary.js) 独立列出预期时刻。实际读取连击文字、当前绘出的弹体及中心、爆点九道光芒、布偶轮廓和变换矩阵，逐帧用 Canvas 路径判断爆点是否在摆动的布偶内，另读黏附数量和限流前的音效请求。命中前以即将出现的爆点核对同帧布偶，命中时和之后使用当帧实际爆点。核对其他在途弹丸数量，要求前一刻不可加数，正点本弹消失并且只加一次，后一刻不得重复播放或记污。

| 招式 | 全部应命中时刻，单位 ms | 旧版正点计数先变 | 旧版正点一起迟到 | 现版整数起点 / 小数起点 |
| --- | --- | --- | --- | --- |
| 五连喷 | 1070、1340、1610、1880、2150 | 1610 | 1880、2150 | 25/25 · 25/25 |
| 机枪 | 780、931、1082、1233、1384、1535、1686、1837、1988、2139、2290、2651 | 2139、2651 | 1384 | 60/60 · 60/60 |
| 飞踢 | 1340、1930、2640、3340 | 3340 | 1930 | 20/20 · 20/20 |

每发取 −1、−0.05、0、+0.05、+1 毫秒。旧版 105 个时刻中 12 个不合格，涉及 8 发。上表的 4 发整体迟到还在 +0.05 毫秒补出声音，所以另多 4 次异常。原件对照的 540 个采样点不能替代正点检查。

[旧版 105 点](evidence/before.json) · [修复后 105 点](evidence/after.json) · [额外小数起点 105 点](evidence/fractional.json)

| 同一发从左到右依次为前 0.05 毫秒、正点、后 0.05 毫秒 | 旧版 | 修复后 |
| --- | --- | --- |
| 五连喷 | [5 发](evidence/before-spray.png) | [5 发](evidence/after-spray.png) |
| 机枪 | [12 发](evidence/before-rapid.png) | [12 发](evidence/after-rapid.png) |
| 飞踢 | [4 发](evidence/before-jetkick.png) | [4 发](evidence/after-jetkick.png) |

**保留的开发中失败**

- 第一版把发射也换成整数插值。原件五连喷第三发的发射姿势在 1200 毫秒这一帧还未出现，新版露出了一点弹体。[原件](evidence/diff-0.png) 与 [中间版](evidence/diff-1.png)。第一个差异使当次运行中断，后六招在该次未测。已恢复原件的发射姿势和弹道插值，并让画面对照先收集全部差异再做汇总断言。最终 540 对完全一致。
- 加入 438.2 和 244.1 毫秒起点后，发现直接相减也会少一点。以 2048.2 减 438.2 为例，实际得到 1609.9999999999998。中间版本的五连喷第 3、4 发，机枪第 1、2 发和飞踢第 2 发因此延后，[共 10 个异常时刻](evidence/fractional-first.json)。直接比较绝对时刻后重新跑过两组 105 点。

**重放、切招和清理均通过。** 直接从 479 毫秒跳到 2000 毫秒，机枪补齐 9 发黏附，同刻再画没有重复音效和计数。跳至 2700 毫秒后为 12 发。首发前 0.05 毫秒重播、切到马桶塞、气球、中途冲洗、重置、退出再进都没有后续旧命中。连续切换 50 次，黏附、飞溅和地面污迹峰值为 14、155、130，均在上限内。昵称与静音刷新后保持，静音时没有新声源，连续进出 15 次无重复动画。已验证音效请求和浏览器声源，未试听外放。

[累积污渍](evidence/dirty.png) · [冲洗中](evidence/rinse.png) · [清理后](evidence/clean.png)

## P3、P4　规则和回归

- P0、P1、P2 在本机通过。P3 通过，恶搞仍为 5、12、4 发，乱斗仍为 5 发。人物、地图、动作数量、AI、弹道、伤害、冷却、计分、联机协议和服务器没有修改。另单 H1 只调整画面上的复活提示避让。
- P4 的本机自动化通过，真机与跨设备部分未验证。A1 缓存、A2 人机、A3 联机、A4 异常及 A5 操作的分项结论、三种浏览器 18 组截图、v2 到 v5 升级及未测原因见[共用验收报告](../../FIX-01/RESULT.md)和[共用运行日志](../../FIX-01/evidence/shared/test-output.txt)。A2 本机通过。A1、A3、A4、A5 仅在所列环境通过。
- 未验证 iPhone Safari、安卓 Chrome、微信、系统软键盘、实体键盘、真实扬声器、飞行模式、锁屏和后台恢复、手机与电脑跨局域网设备、公网和八名真人。当前只有一台 Windows 开发机。请用已有测试设备复核输入、旋转、离线重开与同房对战，按共用报告列出的步骤保留录像。

## 环境、命令和实际耗时

Windows 10.0.26200，Node.js 26.15.1，Playwright 1.66.1，无头 Edge 131.0.2903.70。原件和工程在同一版本的浏览器上执行。[保留全部运行输出](evidence/test-output.txt)，本机绝对路径已去掉。按 README 准备完整 Git 历史和依赖后执行下列命令。

| 命令 | 实测耗时和结果 |
| --- | --- |
| `npm.cmd run test:prank -- --before` | 58.369 秒，确认旧版的 12 处异常，复现成功。命令专门断言旧缺陷存在 |
| `npm.cmd run test:prank -- --boundary` | 整数起点首轮 20.443 秒通过。增加小数起点后 23.544 秒失败，见上方中间版记录 |
| `npm.cmd run test:prank` | 首轮 47.912 秒在 1200 毫秒失败。恢复发射插值后 123.123 秒通过。最后加入小数起点修正后 164.179 秒通过，包含两组临界点及 540 对画面 |
| `npm.cmd run test:prank-layout`、`npm.cmd run test:upgrade` 等 | [本轮共用命令及耗时](../../FIX-01/RESULT.md)，从上版 v4 验到本次 v5 |
