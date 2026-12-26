# GAME-001-ART-01 · 红衣人物改版与回归记录

[任务 #3](https://github.com/fgmvrvptjv-svg/2026.12.23-/issues/3) · [固定执行单](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/3f3150350b9cb88dc7b07e35ff8e9704243654f0/docs/tasks/GAME-001/ART-01/TASK.md) · [原尺寸参考图](https://github.com/fgmvrvptjv-svg/2026.12.23-/blob/3f3150350b9cb88dc7b07e35ff8e9704243654f0/docs/tasks/GAME-001/ART-01/hero-reference.png) · [原 PR #2](https://github.com/fgmvrvptjv-svg/2026.12.23-/pull/2) · [整改 01～04](../REVIEW-01/RESULT.md) · [测试输出](evidence/test-output.txt)

2026-12-26，在 `codex/game-001-playable` 上延续原 PR。下表列出实际开发起点、功能整改和人物提交。人物提交后只补充 README、报告和证据。原执行单、首轮测试记录和历史截图保留。

| 版本 | 完整提交号 |
| --- | --- |
| PR 基线 main | [`9d079b971b2d22ff6a7bf56b88680a7616b69d41`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/9d079b971b2d22ff6a7bf56b88680a7616b69d41) |
| 本次修改前，原 PR 头 | [`035cdcda50e116d03e475fb30fce007d37117fb9`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/035cdcda50e116d03e475fb30fce007d37117fb9) |
| 整改 01～04，换人物之前 | [`215ebe603c82c845f7de9e096f1e8a121e60003f`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/215ebe603c82c845f7de9e096f1e8a121e60003f) |
| 人物改版及实测游戏代码 | [`89f59ee184697ab0299245860e9cc83bddaed210`](https://github.com/fgmvrvptjv-svg/2026.12.23-/commit/89f59ee184697ab0299245860e9cc83bddaed210) |

本地直推 GitHub 超时，改用 GitHub 连接器上传。表中使用 GitHub 可查的提交号。按 Git 文件树核对，本机实测的整改提交 `e89bfa53166c7cbcbf6e628543c21e8ce706e5b3` 和人物提交 `5ba67809cc08035256b99adb299a4577d481c001` 与上表对应版本的文件分别完全一致。对应文件树为 `3941e3a11a3ecab062873a525163a9a3e5faaeda` 和 `ac58e6601b65c2289b67fb1199a2b3eaba1cbe56`。

## ART-1 · 人物对照

![原版与红衣新版首页](evidence/before-after.png)

![两种参考定格与实际游戏绘制对照](evidence/poses.png)

实际打开了资料提交 `3f3150350b9cb88dc7b07e35ff8e9704243654f0` 中 1774×887 的透明 PNG。对照表按两个姿势各自的边界展示，左侧持管朝左，右侧腾空朝右。首页让持管人物朝向右侧菜单。游戏没有加载参考图，也未合并资料分支。

[人物绘制代码](../../../../public/hero.js) 按轮廓重新绘制连体红衣鞋、长圆顶头套、单白眼孔、方下巴和平嘴。手握灰管，青蓝管线随腰背和发力弯折。空中出手采用背身转体、屈腿、伸臂和尖角褶。首页与[图标](../../../../public/icon.svg)由同一持管姿势导出。其他动作根据两张定格补绘，包括踏步、屈膝跳起、投掷后坐、五连发、冲刺、落地缓冲、受击、击倒和复活。

## ART-2 · 游戏画面与连续动作

[打开 195 帧动作演示 GIF](evidence/motion.gif) · [十个动作定格](evidence/actions.png) · [演示生成脚本](../../../../tests/art.js)

![动作连续定格](evidence/actions.png)

演示让两名角色通过正式战斗逻辑接收脚本按键，模拟 585 个物理帧，每 3 帧取一张，放慢空中发射段。左侧放大展示人物动作，右侧为同一局的场地绘制。演示没有录制真人操作。下表各图为实际打开游戏页面的浏览器截图。

| 位置 | 运行证据 |
| --- | --- |
| 首页和布偶 | [电脑首页](evidence/home.png) · [竖屏首页](evidence/portrait.png) · [两招反转并排](evidence/upgrade-prank.png) · [WebKit 布偶](evidence/webkit-prank.png) |
| 单机乱斗 | [电脑八人局](evidence/solo-eight.png) · [触屏模拟八人局](evidence/chromium-eight-844.png) · [并列结算](evidence/solo-result.png) |
| 好友联机 | [电脑交战](evidence/match-pc.png) · [触屏交战](evidence/match-mobile.png) · [边跑边出招](evidence/touch-844.png) |
| 双端结算 | [房主 14 分](evidence/online-pc.png) · [客人 11 分](evidence/online-mobile.png) |

**发射方向通过**　同机两个独立 Edge 进程通过真实服务开房。双端观察到左侧玩家在第 42 帧向右出手，朝向与水平球速符号均为 +1。右侧玩家第 45 帧向左出手，两者均为 −1。脚本比对的是两端接收的第一份空中出手快照，具体帧号会随操作时点改变。

**保留原战斗判定**　与改前比较，`public/game.js` 和城市图未变。人物站立高度约 64 个场地单位，连同管线全宽约 35，红衣躯干更窄。原规则按球心与玩家的水平距离不超过 30、垂直距离距脚底上方 28 不超过 34 判定，球可见半径约 10。横向球心判定带总宽 60，含球半径，不能直接当作人物宽度。按站姿整体包围宽度估算，球的边缘与外轮廓相距数个单位时仍可能命中，躯干和弯曲手臂旁的空隙更明显。出手初段视觉由管口或拳头衔接实际弹道。未擅改碰撞、计分、冷却或服务器判定。

## ART-3 · 电脑和手机视口

**环境**　Windows 10.0.26200，Node.js 26.15.1，Playwright 1.66.1，ws 8.23.4。桌面 Edge 131.0.2903.70、Playwright WebKit 27.2 和 Chromium 161.0.8219.4，均在同一台电脑无头运行。服务监听回环地址，手机尺寸使用触屏模拟。

| 场景与预期 | 实测通过范围 |
| --- | --- |
| 桌面键盘与触控键分别能移动、跳和出招 | [控件脚本](../../../../tests/controls.js) 操作真实页面，另一个连接观察移动、跳跃、投掷、冲刺、连发和取消。568×320 与 844×390 都验证了边跑边跳、边跑边投。旋转后计时继续，[竖屏提示](evidence/rotate.png)和[返回横屏](evidence/wide.png) |
| 缩到 568×180 后点起名，昵称改变且不误静音 | [Chromium](evidence/chromium-joke-short.png)、[WebKit](evidence/webkit-joke-short.png) 实际点按钮中心 (348, 95) 均成功，Edge 同样通过 |
| 小屏标题避开帮助，竖屏布偶页无横向溢出 | [568×320 首页](evidence/chromium-home-narrow.png) · [320×568 布偶页](evidence/webkit-joke-portrait.png)。两引擎均做边界、控件相交及中心命中检查 |
| 红衣统一，八人编号和血条与分数对应 | [568×320](evidence/chromium-eight-narrow.png) · [844×390](evidence/webkit-eight-844.png)。小屏显示编号，玩家自己有黄色“我”。三种绘制宽度的开局标记不重叠，字号至少 12.5 CSS 像素。混战时标记会让位，角色仍可相互穿过 |

## ART-4 · 离线更新与完整回归

| 用例 | 步骤、预期和结果 |
| --- | --- |
| 旧版升级 | [升级脚本](../../../../tests/upgrade.js) 从原 PR 的 Git 提交读取旧资源，安装 [v2](evidence/upgrade-old.png)，在同端口换成 v3，触发浏览器检查更新。旧页面使用 v2，关闭后重开 v3 接管、旧缓存清理。关服、退出 Edge，原临时浏览器资料断网重启。[新版首页](evidence/upgrade-new.png)、[两种恶搞](evidence/upgrade-prank.png)、[七名电脑乱斗](evidence/upgrade-battle.png) 均为新角色。比对首页、图标和人物相关脚本的实际响应、缓存和本地内容一致 |
| 完整离线单机 | Edge 关服断网重开、布偶起名和两招、结算重玩、联网恢复建房通过。1 和 7 名电脑分别用时 90.441、90.068 秒。触屏模拟离线七名电脑局 WebKit 90.012 秒，Chromium 90.28 秒，均能再开 |
| 2～8 人与异常 | [规则和房间](../../../../tests/server.test.js) 合计 23/23 通过。2～8 人分别能开局，覆盖错号、满员、第九人拒绝、房间隔离、失联、移交、补人等。另开八条独立连接打满 90 秒，各端逐秒抽样和结算一致，依入场顺序为 20、17、16、15、15、11、11、6 分 |
| 双人对局 | [两进程测试](../../../../tests/online.js) 电脑 1440×900 和触屏模拟 844×390 独立连接。90 秒局逐秒抽样比较坐标、生命、技能和得分，最终均为甜筒 14、泡芙 11，重开还原。WebKit 和 Chromium 另跑 6 秒跨引擎同房、技能、结算重开和房主退出 |
| 01～04 | [分项记录](../REVIEW-01/RESULT.md)。另两间 90 秒房间分别验证房主先退和客人先退，成绩保留、补人重开和比赛中剩一人处理均通过。100、500 毫秒每帧的受控前台计时均正确 |

## 失败与未测

- **已修复并复跑**　检查初版动作图时发现屈膝轮廓翻折，改为按髋和踝的位置计算关节，共用膝盖。定格脚本第一次误传绘图上下文，已修正并重导。上述最终运行用例没有残留失败。
- **未验证**　没有连接 iPhone Safari、安卓 Chrome、微信内置浏览器真机。真实飞行模式、锁屏、系统软键盘、缺口及手势区、真实切后台、扬声器听感、手机电脑跨设备局域网、跨公网和八名真人均留待验证。无头 Edge 未派发系统切后台事件，脚本仅模拟可见性变化。
- **待复测方法**　按 [README](../../../../README.md) 在可信测试环境联网打开，先看新版人物和离线就绪。苹果、安卓分别关页开飞行模式重进两个单机模式。实测起名、房号、软键盘、多指、旋转、锁屏与返回。用同一局域网内手机和电脑各进一端，双向跳投、掉线、打完 90 秒并比对排名和再开，记录设备型号、版本和两端截图。公网仅在已有授权测试地址可用时另测。本次没有部署、购买服务或合并。

复跑命令和取参考资料的方法见 [README](../../../../README.md)。第一轮原始报告仍在 [GAME-001/RESULT.md](../RESULT.md)。
