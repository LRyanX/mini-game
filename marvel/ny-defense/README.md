# 集结 · 纽约防线

英文版 eng06。你指挥初代复仇者追捕洛基，救出受困市民，在钢铁侠返回前守住传送门。剧情取材自第一部电影，压缩了事件顺序，战斗、布景和镜头为游戏设计。

## 启动

在本目录运行 `python3 -m http.server 8776 --bind 127.0.0.1`，打开[本地入口](http://127.0.0.1:8776/)。在 avengers 目录启动服务时，使用[分目录入口](http://127.0.0.1:8776/ny-defense/?v=eng06)。项目使用本地 ES 模块、WebGL 2 和 Web Audio。首次操作开启声音。电脑可用鼠标拖动，手机竖屏用单指。

## 行动路线

[直接体验第五、六章](http://127.0.0.1:8776/ny-defense/?v=eng06&preview=battle)。也可以[直接挑战第六章](http://127.0.0.1:8776/ny-defense/?v=eng06&preview=titan)。两个入口都能独立重玩。

1. **广场对峙**　按住让队长冲到市民前方，能量撞击盾牌时松手，把光束折射给钢铁侠。洛基分身后，观察脚下，击中有影子的真身。
2. **失速危机**　绕涡轮中心沿同一方向转动，达到转速后松手。钢铁侠带动扇叶，美队赶到控制台合闸。救援机接近时，横滑让钢铁侠给较低一舷补充推力。甲板接近水平时把手指滑回中间或抬手，避免惯性让另一侧下沉。两舷亮绿时救援机下降最快。
3. **夺回鹰眼**　按住让黑寡妇潜行，红光扫过时松手隐蔽。可以点美队让鹰眼转头一次。
4. **队长下令**　从美队滑向危险地点，依次派出浩克和钢铁侠。也可直接拖动两名队员。浩克能迅速破障，优先处理倒计时短的一侧。清障后带队接应乘客。
5. **护送穿街**　路口击退三架敌机，校车前只需打断两根牵引爪，停机坪击落两架掠翼。每处只有一批敌人。引力雷和燃料能波及附近的目标，留着也能通关。
6. **巨兽坠城**　连击和回位进度从街头延续到楼顶。先把巨兽撞向两侧高塔，再跳上它的背部，最后正面对付巨兽之心。第六章可独立重试。
7. **借盾登塔**　等飞艇飞近，黑寡妇借盾跃上飞艇，利用楼间空隙攀升。
8. **最后的钥匙**　黑寡妇和浩克轮流接球，向任意水晶反射。先破紫晶能延长持球时间，先破绿晶能消除曲射，橙晶存在时可以借边界反弹。结界消失后夺取权杖，趁屏障收缩刺入。
9. **穿越裂口**　钢铁侠接住核弹，按住爬升，松手滑降。预判惯性，避开五道高低电网，穿过传送门。
10. **等他回来**　美队保护塔顶，钢铁侠返回时由黑寡妇关闭传送门，浩克接住下坠的队友。

## 第五、六章的自由连招

在敌人身上起手，或在空白处让队伍选择当前目标。一次滑动超过短距离就会出招，继续变向可以衔接下一位英雄。底部是固定招式表，亮起代表可用。在同一方向一直滑动或按住不会自动重复出招。

| 手势 | 英雄 | 对战作用 |
| --- | --- | --- |
| 上滑 | 美国队长 | 破甲、挑空并打断攻击。来袭前截击还能存下一次防护 |
| 横滑 | 浩克 | 依滑动方向撞飞。敌人排在同一侧时可撞伤两架，临墙可撞墙 |
| 下滑 | 雷神 | 劈落浮空目标，电流在相邻或已锁定的敌人间传导 |
| 轻点敌人 | 鹰眼 | 持续标记，放大后续冲拳和落雷伤害 |

街头可以先挑空再雷击，也可以先标记再撞飞或引雷。红色预警表示对方即将发动攻击。清除当前威胁后立即进入下一段。每章单独显示目标进度。

### 第六章的三种战况

- **双塔**　浩克的横撞决定巨兽倒向哪一边。美队盾挑让巨兽失衡，鹰眼锚定减缓回摆，雷神的落雷能让偏离中心的巨兽继续侧翻。两塔可以任意顺序撞倒。
- **背甲**　横滑会改变美队站位，浩克同时跃向该侧。近身盾击伤害更高。鹰眼可以给另一侧做导电标记，雷神能同时击中两侧相连的脊甲。红光亮起后可以盾挡，也可以跳到另一侧让放电反噬，尾部电源会因此直接炸毁。
- **核心**　可以先让鹰眼锁住下颚再用浩克撕开，也能让雷神击中美队的盾牌引雷，或在正面冲撞前盾反。颚甲打开时核心受到的伤害更高，最后一击要衔接不同英雄。

主线中各章连续运行。普通章节有三次行动机会，街战与巨兽战用一条防线表示承伤。失败可在当前章重试，已完成的救援保留。片段入口在巨兽坠落后结束，可以独立重玩。

## 资源

- 用户提供 [Captain America (Age of Ultron)](https://models.spriters-resource.com/mobile/marvelfuturefight/asset/302201/) 压缩包，页面列出的提交者为 Ecelon。本地缩短文件名，运行时按原 OBJ 材质组拆分盾牌与人物，并建立角色骨架。服装为用户选用的第二部版本。
- 用户提供 ironman.glb，沿用上一款为此文件编写的装甲分区与动作。[模型来源说明](https://github.com/TriMPham98/iron-man-flight-simulator/blob/main/public/models/ATTRIBUTION.md)。
- Mint 的 [纽约建筑](https://mint.gg/free-3d-models/new-york-city-building)、[装饰艺术摩天楼](https://mint.gg/free-3d-models/art-deco-skyscraper)、[受损高楼](https://mint.gg/free-3d-models/ruined-skyscraper)、[校车](https://mint.gg/free-3d-models/yellow-school-bus)、[出租车](https://mint.gg/free-3d-models/yellow-taxi-cab)、[救援直升机](https://mint.gg/free-3d-models/coast-guard-rescue-helicopter)。
- Poly Haven 的 [Industrial Sunset](https://polyhaven.com/a/industrial_sunset_puresky) 和 [Asphalt 02](https://polyhaven.com/a/asphalt_02)。[Three.js 许可](vendor/LICENSE)。
- 用户提供同系列的 [雷神](https://models.spriters-resource.com/mobile/marvelfuturefight/asset/302202/)、[浩克](https://models.spriters-resource.com/mobile/marvelfuturefight/asset/299885/)、[黑寡妇](https://models.spriters-resource.com/mobile/marvelfuturefight/asset/300839/)、[鹰眼](https://models.spriters-resource.com/mobile/marvelfuturefight/asset/302200/)。以原始 OBJ 和贴图建立运行时骨架。鹰眼与美队均使用《奥创纪元》造型。
- 用户提供《漫威争锋》[洛基](https://models.spriters-resource.com/pc_computer/marvelrivals/asset/584093/)，使用 The Avengers 外观。将 DAE 顶点、纹理坐标和索引转为本地二进制数据，贴图缩至 512 像素。
- Mint 的[航母](https://mint.gg/free-3d-models/aircraft-carrier)、[涡扇引擎](https://mint.gg/free-3d-models/jet-engine-turbofan)和[集装箱](https://mint.gg/free-3d-models/shipping-container)。
- 游戏代码生成巨兽、平民、能量装置和特效。音乐、警报、风声、雷击和金属碰撞为 Web Audio 实时合成。未使用电影片段或原声。

角色和第三方模型的公开发布、再分发权限尚未核实。本版供本地评审。详见[测试记录](tests/QA.md)。
