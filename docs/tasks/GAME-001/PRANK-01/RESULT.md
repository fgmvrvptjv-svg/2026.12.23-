# GAME-001-PRANK-01 · 八招整合与复测记录

[任务 #4](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/4) · [固定执行单](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/4701b356dae3d22f987fff01a8e68f2b27b156f7/docs/tasks/GAME-001/PRANK-01/TASK.md) · [确认版 HTML](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/b09f01303993f2f062758447bd1e7520e7219e32/docs/tasks/GAME-001/PRANK-01/reference/index.html) · [原 PR #2](https://github.com/fgmvrvptjv-svg/2026.12.23-/pull/2) · [运行和复跑方法](../../../../README.md) · [终端记录](evidence/test-output.txt)

2026-12-26，已提交原开发分支，等待独立双审。此次范围是恶搞模式八招及乱斗现有投掷的视觉表现。手机部分使用浏览器触屏模拟，真机与跨设备仍待验。**八人混战中复活字样可能被编号挡住**，新旧版本同样复现，详见下方 P3。

## P0 · 实际起点与原件

| 核对项 | 结果 |
| --- | --- |
| 仓库和分支 | `fgmvrvptjv-svg/2026.12.23-`，`codex/game-001-playable`，领取时 Git 工作区干净，远端、PR、本地相同 |
| 修改前 | [`af864390ea923aab3b5a9a3f371da4682ddb6c4d`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/af864390ea923aab3b5a9a3f371da4682ddb6c4d) |
| 整合和测试脚本 | [`e14c90bc88000f362fc6593efb44148e44228ca2`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/e14c90bc88000f362fc6593efb44148e44228ca2)。此后仅补 README、本记录与证据。含证据的完整提交号见 [PR #2](https://github.com/fgmvrvptjv-svg/2026.12.23-/pull/2) 和 [任务 #4](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/4) 的交审记录 |
| 存档 | `b09f01303993f2f062758447bd1e7520e7219e32` 的 `docs/tasks/GAME-001/PRANK-01/reference/index.html`，139276 字节，SHA-256 为 `2cc2a7c973650885dc37d2f3e1bc4adedd891e94a193b7bd03f9c7fb8daaed8d` |
| 领取 | 在 [领取记录](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/4#issuecomment-8094067474) 前，用 Git 按原始字节取出文件，先在 Edge 本地直接打开、逐个点击八招、等候各自回到待机。对照脚本每次也重新提取并核验。资料分支没有合入工程 |

## P1 · 八招对照

[查看八组并排定格](evidence/compare.png) · [每发起点、时刻、落点和取样数](evidence/shots.json)

每行的动图左侧是原件，右侧是开发版。两个页面分别点击同一按钮，每招从重置后的场景开始。脚本固定动画时间，每 80 毫秒取一帧，另取关键时刻、每击前后 1 毫秒和结束前后。先比较两个 1080×500 画布未经压缩的像素，再缩放编码为动图。**540 对同步取样像素全部一致**，其中 475 对组成 8 段 GIF。结果限同机、同一引擎、相同时间和初始状态，未包含网页外框和音频。真实时间与触屏操作另测。

| 招式与连续帧 | 对照目标和整合版观察 | 预期回位时间 | 同步画布通过数 |
| --- | --- | ---: | ---: |
| [爆浆糊脸](evidence/mask.gif) | 蓄力后从管口发射，1.02 秒糊脸，布偶眨眼、挂泥下滴，臭气和苍蝇出现 | 4.25 秒 | 59/59 |
| [屁屁五连喷](evidence/spray.gif) | 脚踩稳、弯腰转身，5 次后坐，依次打到身体和头部的不同位置 | 4.80 秒 | 75/75 |
| [粑粑机枪](evidence/rapid.gif) | 布偶吊起，管口快速连发，每发命中后摆动，最后一发稍停、加大并计到 12 | 5.05 秒 | 93/93 |
| [喷射飞踢](evidence/jetkick.gif) | 喷流向下，腾空移动蹬腿，向后打 4 发并落地，连击在左侧 | 5.40 秒 | 81/81 |
| [踩屎起飞](evidence/skid.gif) | 先落到脚下，踩滑、翻身，2.49 秒摔地再溅一次 | 4.15 秒 | 57/57 |
| [巨屎压顶](evidence/meteor.gif) | 上抛、阴影变大、砸下、压扁、向两侧挤开，布偶回弹 | 5.15 秒 | 70/70 |
| [飞天马桶塞](evidence/plunger.gif) | 吸住外套，拉起后露出小布偶挥手，外套落回 | 3.80 秒 | 53/53 |
| [屁屁气球](evidence/balloon.gif) | 布偶膨胀、飘起、漏气乱飞后落地，恢复原状 | 3.80 秒 | 52/52 |

[逐帧脚本](../../../../tests/prank.js) 对三组共 21 发分别检查发射位置、飞行终点和实际画出的爆点。根据命中时的摆角和头部转角把局部黏附点转换到场景坐标，要求爆点偏差小于 0.001 个场地单位，并检查每次命中前后画出的数字。五连喷第 1～5 发命中在 1.07～2.15 秒，机枪第 1～12 发在 0.78～2.651 秒，飞踢第 1～4 发在 1.34～3.34 秒。飞踢连击框锚点为 (147,133)，位于人物和轨迹左边。

## P2 · 切换、清理和声音

| 预期 | 实测结果 |
| --- | --- |
| 原招停止，已飞出的碎滴继续下落 | 机枪打中一发后重播，下一发到达前计数为 0。再切到气球，只有先前那块污渍，旧招不再命中。连续 50 次切招和 15 次返回重进，退出后演出循环为 0，重进为 1 |
| 布偶污渍跟随相应部位，地面痕迹固定，数量有上限 | [积污](evidence/dirty.png)。布偶污渍、飞溅粒子、地面痕迹的代码上限依次为 14、250、130，压力测试取样峰值依次为 14、155、130，回位后空中粒子归零，污渍保留 |
| 冲洗留名，重置同时清名 | 昵称“糯米团”刷新后保留。飞踢中[冲洗](evidence/rinse.png)，[干净后仍保留昵称](evidence/clean.png)。机枪中重置后三类计数均为 0，刷新仍是“小布袋”。昵称只写当前浏览器本地存储 |
| 本地短音效、静音 | 检测 Web Audio 声源启动，静音后连发和切招均未新增声源，刷新后静音保持。仅核对声源与开关逻辑，未进行扬声器听感验收 |

## P3 · 工程边界和既有问题

- [恶搞演出](../../../../public/prank.js)、[发射和摆动](../../../../public/prank-motion.js)、[场景残留与清理](../../../../public/prank-mud.js) 分开。预计算每发的起点、飞行曲线和目标，事件只在当前招式内去重。换招时取消尚未脱离布偶的大滴及其预定落点。已有的两招继续共用人物、布偶和场地。
- [共用绘制](../../../../public/ooze.js) 提供卷尖、黏液、挂滴、气味与飞溅。[乱斗](../../../../public/art.js) 从已有战斗快照绘制拖尾、命中和落地反馈，污迹最多 27 处，0.92 秒内消退。[音效](../../../../public/audio.js) 直接在浏览器合成。没有嵌入试玩网页、外部资源或原件的禁网策略。
- 与修改前比较，`public/game.js`、`public/main.js`、`public/controls.js`、`public/hero.js`、`public/city.svg`、`server.js` 没有变化。八招仅在恶搞页面注册。AI、血量、计分、弹道、冷却、地图、协议和服务器判定未变。
- [跨层近垂直投掷](evidence/battle-vertical.png) 从 (340,540) 瞄准 (344/340/336,424)。三组前四个绘制位置到物理球心的差值均约为 24.70、10.98、2.74、0 场地单位，之后保持 0。第 10 帧命中，目标剩 75 血。用 20 Hz 取样测试向下射击，平台拦截、目标仍有 100 血，平台附近第 27 帧有污迹，第 72 帧消退。[乱斗连发](evidence/battle-rapid.png) 仍为 5 发，5 次命中，剩 25 血。
- **既有问题，待另行处理**　[八人混战同帧对照](evidence/battle-respawn.png)。在 568×320 触屏模拟下，以相同输入驱动新旧画布各 5400 步。1235 个出现复活文字的帧中，两版均有 413 帧的文字外框与编号牌外框相交。此数统计矩形相交，不能解释为遮挡像素比例。第 4351 帧可见 8 号牌挡字。建议另单处理提示与标记的排布。
- **视觉与判定的差距**　弹丸主体绘制宽度约 30～42 场地单位，另有拖尾。仍按球心距目标横向不超过 30、与脚底上方 28 的垂直差不超过 34 判定。靠近边缘时视觉接触与命中可能不同，建议用边界回放单独评估，未调整判定。

## P4 · 浏览器、离线和联机回归

Windows 10.0.26200，Node.js 26.15.1，Playwright 1.66.1，ws 8.23.4。Edge 131.0.2903.70、Chromium 161.0.8219.4、WebKit 27.2 均在同一台 Windows 电脑无头运行，真实房间服务监听回环地址。测试使用临时资料和测试昵称。[脚本输出](evidence/test-output.txt) 按命令分段，安装步骤见 [README](../../../../README.md)。

### 操作和遮挡

三个浏览器均通过下表六组尺寸。正常视口检查按钮、画布、起名和静音等控件的边界、相交及点击落点。触屏模拟中实际点选八招，演出中旋转再转回，检查动作未重启。短视口允许滚动。每种浏览器的完整截图均在 [evidence](evidence/)。

| 操作场景 | Edge | Chromium | WebKit |
| --- | --- | --- | --- |
| 电脑鼠标 1440×900 | [通过](evidence/layout-msedge-1440x900.png) | [通过](evidence/layout-chromium-1440x900.png) | [通过](evidence/layout-webkit-1440x900.png) |
| 窄横屏 568×320 | [通过](evidence/layout-msedge-568x320.png) | [通过](evidence/layout-chromium-568x320.png) | [通过](evidence/layout-webkit-568x320.png) |
| 宽横屏 844×390 | [通过](evidence/layout-msedge-844x390.png) | [通过](evidence/layout-chromium-844x390.png) | [通过](evidence/layout-webkit-844x390.png) |
| 窄竖屏 320×568 | [通过](evidence/layout-msedge-320x568.png) | [通过](evidence/layout-chromium-320x568.png) | [通过](evidence/layout-webkit-320x568.png) |
| 宽竖屏 390×844 | [通过](evidence/layout-msedge-390x844.png) | [通过](evidence/layout-chromium-390x844.png) | [通过](evidence/layout-webkit-390x844.png) |
| 模拟输入法缩高 568×180 | [通过](evidence/layout-msedge-568x180.png) | [通过](evidence/layout-chromium-568x180.png) | [通过](evidence/layout-webkit-568x180.png) |

### 逐项复跑

表内脚本名使用 `npm.cmd run` 执行，规则测试单独用 `npm.cmd test`。完整命令见 README。

| 命令 | 检查目标与结果 |
| --- | --- |
| `test:prank` | 取出 Git 存档，与当前页面比较八段动画和每发落点，执行中途换招、重播、冲洗和重置。P1、P2 的断言全部通过 |
| `test:prank-layout`、`test:layout` | 新增 18 组场景和旧版布局断言均通过。568×180 的起名按钮中心 (208,90) 可正常点中，名字更新、声音不变。[八人标记](evidence/chromium-eight-narrow.png) |
| `test:prank-battle` | 复现 P3 的跨层出手、平台、五连发及复活文字重叠。脚本能复现既有遮挡，不能据此把遮挡写成已修复 |
| `test:upgrade` | [v2](evidence/upgrade-v2.png) → [派单 v3](evidence/upgrade-v3.png) → [v4](evidence/upgrade-v4.png)。同一端口和浏览器资料，两个旧页分别看到已安装、等待接管的更新，关一页后仍用旧文件，全部关闭后接管并清理。依次关服、关浏览器、用保留的资料断网重启。核对缓存、页面响应和本地文件。v3 [两招](evidence/upgrade-v3-prank.png)和人机开局正常。v4 [八招](evidence/upgrade-v4-prank.png)逐个播放回位，七名电脑[整局排名](evidence/upgrade-v4-result.png)及重开通过。[断网提示](evidence/upgrade-offline.png)，恢复服务后[双页同房](evidence/upgrade-recovered.png) |
| `test:browser` | Edge [主页](evidence/home.png)、离线关页重开，起名、原两招与重置正常。开 1、7 名电脑，分别耗时 90.152、90.276 秒，核对排名和重开归零，恢复联网可建房。[开局](evidence/solo-eight.png) · [结算](evidence/solo-result.png) |
| `test:mobile-offline` | 812×375 触屏模拟关服离线重开、布偶、七名电脑整局、触控出招、重开均通过。[Chromium](evidence/chromium-offline.png) 用时 89.953 秒，[WebKit](evidence/webkit-offline.png) 用时 90.046 秒 |
| `npm.cmd test` | 23/23 通过。含 1、7 名电脑，计分、复活、五连发、2～8 人分别开局、房间隔离、错号、满员第 9 人被拒、失联、房主移交及补人 |
| `test:online` | [电脑键盘端](evidence/match-pc.png)、[触屏模拟端](evidence/match-mobile.png) 各一个 Edge 进程，同房打满 90 秒。两端观察到第 51 帧双方空中出手，朝向和水平速度方向分别为 +1、−1。逐秒抽查状态一致，命中、血量、排名和重开通过，[房主](evidence/online-pc.png)与[客人](evidence/online-mobile.png)均为 15 比 12。另开 8 条独立连接打满 90 秒，各端结算一致，入场顺序得分 20、17、16、15、15、11、11、6 |
| `test:engines`、`test:controls` | WebKit 与 Chromium 在 6 秒短局同房，出招、结算、重开和房主退出通过。Edge 键盘、[568×320](evidence/narrow.png)、[844×390](evidence/touch-844.png) 双指跑跳及投掷、滑出、取消、静音、房号重试、旋转、模拟后台和掉线转单机通过 |
| `test:review -- --full` | 100、500 毫秒每帧均在前台 10 秒后显示 1:20，模拟后台 30 秒不扣时，正常结算一次，重开归零。两个 90 秒平局分别验证[房主先退](evidence/host-left.png)及[客人先退](evidence/guest-left.png)，保留成绩、补人和比赛中只剩一人处理均通过 |
| `test:art` | 重跑原人物定格和 195 帧演示，跳跃、投掷、落地、冲刺、连发、受击、击倒、复活及八人标记测试通过。重生成文件留在本机临时目录，保留[原报告](../ART-01/RESULT.md)和[原整改记录](../REVIEW-01/RESULT.md) |

### 本轮遇到的问题

- 升级脚本最初只等第一页就检查第二页，读不到等待中的更新。改为在两页各自等待安装完成，关一页后再次断言另一页仍使用旧文件。第二次运行在联网恢复后的后台截图超时，已让页面切到前台，并将截图等待上限设为 60 秒。完整再跑通过。
- 首次并行运行联机脚本时，等待双方空中出手超时。没有改动出招步骤和判定，再跑原脚本通过并打满整局。首次超时原因没有证实，建议复审时独立再跑。
- 未连接 iPhone Safari、安卓 Chrome、微信内置浏览器真机。真实输入法、刘海与手势区、飞行模式、锁屏、系统后台恢复、扬声器听感、手机电脑跨设备局域网、跨公网与八名真人均未验证。缩小浏览器高度和模拟可见性变化只能覆盖部分行为。

### 真机补测方法

用已有可信 HTTPS 测试环境，在苹果、安卓及微信里分别确认首页显示八招和离线就绪。开软键盘输入中文并提交，横竖屏换招，观察机枪、飞踢、清洗和恢复。关闭旧标签页，飞行模式下关页重开，试八招和整局人机，锁屏后再返回。恢复网络后手机与电脑同房，双向移动、攻击并打满 90 秒，核对两端成绩和重开。记录机型、版本、网络和截图。没有现成的可信测试环境时保留待验。

未合并、未关闭任务、未部署、未更新私密试玩站点、未购买服务。
