# 大便超人 · 屋顶乱斗

打开中文网页就能玩。给布偶起名试八招，和 1～7 名电脑乱斗，或邀请好友组一个 2～8 人的房间。无需账号。游戏使用 SVG、Canvas 动画、系统中文字体和本地合成的短音效。

[复活提示、联机与离线复测](docs/tasks/GAME-001/FIX-01/RESULT.md) · [八招命中同步复测](docs/tasks/GAME-001/PRANK-01/FIX-01/RESULT.md)

[八招首次整合](docs/tasks/GAME-001/PRANK-01/RESULT.md) · [原执行单](docs/tasks/GAME-001/TASK.md) · [人物改版](docs/tasks/GAME-001/ART-01/RESULT.md) · [整改 01～04](docs/tasks/GAME-001/REVIEW-01/RESULT.md) · [第一轮历史记录](docs/tasks/GAME-001/RESULT.md)

![红衣长身人物与主菜单](docs/tasks/GAME-001/PRANK-01/evidence/home.png)

[参考稿与两种游戏姿势](docs/tasks/GAME-001/ART-01/evidence/poses.png) · [首页改版前后](docs/tasks/GAME-001/ART-01/evidence/before-after.png) · [动作慢放](docs/tasks/GAME-001/ART-01/evidence/motion.gif)

## Windows 从零启动

1. 安装 [Node.js](https://nodejs.org/)（22 或更新版本，含 npm）和 [Git for Windows](https://git-scm.com/download/win)。重新打开 PowerShell。
2. 首次获取待审分支时，在放项目的文件夹运行下面两行。已有该分支的本地副本时直接在项目根目录继续即可。

```powershell
git clone --branch codex/game-001-playable https://github.com/fgmvrvptjv-svg/2026.12.23-.git poop-heroes
Set-Location .\poop-heroes
```

3. 在有 `package.json` 的目录运行以下命令。首次安装依赖需要网络，无需另外编译游戏。

```powershell
npm.cmd ci
npm.cmd start
```

4. 保持终端打开，用浏览器访问 [http://127.0.0.1:3000/](http://127.0.0.1:3000/)。不要双击 HTML。停止服务按 Ctrl+C。端口冲突时先运行 `$env:PORT = "3100"`，再启动并改用 3100 端口。

## 玩法

- **单机恶搞**　填昵称并点“起名”。横屏和竖屏都能直接点选八招，再点同一招可重放。污渍会累积，点“冲洗”保留昵称，点“重置”清掉昵称和污渍。回主页会结束演出。昵称仅存当前浏览器。
  - 爆浆糊脸、屁屁五连喷、粑粑机枪、喷射飞踢各有不同的发射位置和节奏。恶搞机枪为 12 发，乱斗连发仍为 5 发。
  - 踩屎起飞、巨屎压顶、飞天马桶塞、屁屁气球可随时切换。试试先把布偶糊一脸，再用马桶塞把头套拔起来。
- **单机乱斗**　选择电脑人数，点“开始乱斗”。一局 90 秒，击倒得 1 分。倒地 2.2 秒后满血复活，短暂受保护。同分并列，结算点“再来一局”。
- **好友联机**　房主点“创建房间”，把六位房号和游戏网址告诉好友。好友在同一服务输入房号，满 2 人后房主即可开始。每人一个独立浏览器页面，最多 8 人，全程没有电脑补位。比赛中停止加入，结算后可用原房号补人。别人退出时你的成绩仍保留，可以主动回到房间，或由房主再开。
- 左上角返回，右上角静音。联机返回会离开房间。房主离开后由下一位接手，至少 2 人继续对战，只剩 1 人时回到原房间等待。断网后请检查连接再进房，当前版本不保留断线席位。

| 动作 | 电脑 | 手机横屏 |
| --- | --- | --- |
| 跑动 | A / D 或 ← / → | 左手摇杆 |
| 跳跃、下穿平台 | 空格、W 或 ↑ 跳，S 或 ↓ 下穿 | 右手跳跃，摇杆下拉穿台 |
| 抛物线投掷 | J，可按住 | 投掷，可按住 |
| 机关枪五连发 | K，冷却 6 秒 | 连发 |
| 放屁冲刺闪避 | L，冷却 2 秒 | 冲刺 |

站定出手会自动瞄准射程内的近敌，移动时只瞄前方。便球下落时会被平台挡住。每个人都穿红衣，看头顶黄色“我”和计分栏对应的编号、血条颜色。小屏优先显示编号。手指滑出操作区会松手。竖屏会提示旋转，保持前台仍然计时。单机乱斗切到后台暂停，联机按服务器时间继续。

## 用手机连开发电脑

在可信的测试局域网内，让手机与开发电脑连同一个 Wi-Fi。先停掉默认服务，再在 PowerShell 里运行以下命令。

```powershell
ipconfig
$env:HOST = "0.0.0.0"
$env:PORT = "3000"
npm.cmd start
```

- 查当前网络适配器的 IPv4 地址。假设为 `192.168.1.23`，两端打开 `http://192.168.1.23:3000/`。手机上的 localhost 指向手机自己。0.0.0.0 是监听设置，不能用来邀请好友。
- 访问不通时检查设备是否同一局域网、访客网络是否隔离设备、电脑防火墙是否允许该服务在专用网络被访问。测试结束按 Ctrl+C，关闭该终端即可清除本次环境变量。
- 默认与网页同一服务的 `/ws` 通信。如使用独立的测试服务，在“好友联机 → 联机服务地址”输入双方都可达的地址，例如 `ws://192.168.1.23:3000/ws`。输入 HTTP(S) 根地址也能自动换成 WS(S)。HTTPS 网页配 WSS。两端要连同一个服务进程。
- 跨公网需要双方可访问的游戏服务。房号只能在创建它的进程内使用，不会打通两个局域网。本轮仅供测试，没有公网地址，没有部署。房间保存在内存，服务重启后需重新建房。进入房间请用测试昵称。

## 离线准备与手机浏览器

1. 在浏览器正常窗口联网打开网页。开发电脑可使用上面的回环地址。手机通过普通 HTTP 局域网地址能测试在线玩法，**准备离线包需手机信任的 HTTPS 测试地址**。若已有内网 HTTPS 反向代理，将站点根目录转发到游戏服务，并为 `/ws` 开启 WebSocket 转发。应使用证书受信任且名称匹配的地址。
2. 等左上角显示“离线可玩”。这时 Service Worker 已经接管页面，并检查了单机资源清单。保存此网址。关闭开发服务，关页断网，再用同一浏览器、同一配置打开完全相同的网址，即可玩两个单机模式。
3. 清理网站数据、切换浏览器、域名或端口、系统回收缓存，都可能需要重新准备。离线时联机入口会提示联网，恢复网络和服务后重试。开发时修改前端资源需同步更新 `public/sw.js` 的版本和资源清单，或清除测试站点数据后重新加载。
4. 从旧版升级时，联网打开一次，让浏览器有时间检查并下载更新。关掉该站点的所有旧标签页，再联网打开。看到单机恶搞旁的“8 招”和“离线可玩”说明已切到新版。这样不会在对战中强行刷新。
5. 目标是现代桌面浏览器、iPhone Safari、安卓 Chrome。微信内若遇静音、触控或缓存限制，点右上角“…”选择“在浏览器中打开”，也可复制链接到系统浏览器。不同浏览器不共用离线包。实测环境与未验证项见[验收记录](docs/tasks/GAME-001/FIX-01/RESULT.md)。

## 复跑测试

先执行 `npm.cmd ci`。测试各自监听临时回环端口并自行停止，不需要先开游戏。请在独立工作副本中逐个复跑，浏览器脚本会更新同名证据图片。八招对照会从指定 Git 提交取出原件并校验，运行游戏本身无需下载原件。

```powershell
npm.cmd test
npm.cmd run test:browser
npm.cmd run test:online
npm.cmd run test:controls
npm.cmd run test:review -- --full
npm.cmd run test:upgrade
git fetch origin collaboration/game-001-prank-01
npm.cmd run test:prank
npm.cmd run test:prank-battle
```

缓存升级测试会读取历史提交，依次核对 v2、v3、派单版 v4 和本轮 v5。更新时请先关掉同一地址的所有旧页面，再重新打开游戏。以下命令可以单独复核八招命中临界点和空中出手，最后一条另开两个七电脑对战页面增加负载。联机逐轮记录会追加到 `FIX-01/evidence/h2/` 内的日志。

```powershell
npm.cmd run test:prank -- --boundary
npm.cmd run test:online -- --air 10
npm.cmd run test:online -- --air 10 --load
```

前三个浏览器脚本默认用 Windows Edge，其他系统可以设置 `CHANNEL` 指定已安装的 Chromium 系浏览器通道。浏览器验收包含真实 90 秒对局，请等到输出结算。另有两组跨引擎及触屏模拟补测，需先下载 Playwright 的测试引擎。

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.tmp\pw"
node node_modules/playwright/cli.js install --only-shell webkit chromium
npm.cmd run test:engines
npm.cmd run test:layout
npm.cmd run test:mobile-offline
npm.cmd run test:prank-layout
```

另可运行下列命令，从指定提交读取人物参考图，将人物专项对照、定格和动作演示生成到 `.tmp/prank/art/`。升级测试和对照图需要保留 Git 历史。参考图只用于开发验收，游戏资源已随仓库提供。修改人物轮廓后可用 `node tools/hero-svg.js` 从同一份站姿更新首页和图标。

```powershell
git fetch origin collaboration/game-001-art
npm.cmd run test:art
```

游戏规则及可调参数在 [public/game.js](public/game.js) 的 `CFG` 和 `PLATFORMS`。离线模式本机按 60 Hz 模拟，联机模式由 [server.js](server.js) 按相同规则模拟，约每秒同步 20 次。客户端只上传按键，按服务器状态画面补间和结算。
