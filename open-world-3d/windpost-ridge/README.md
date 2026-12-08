# 风岬邮路 · Windpost Ridge

手机竖屏开放世界 3D H5。玩家驾驶滑翔翼恢复风暴中断的岛屿邮路，在同一张地图上自由选择先去果园还是测风台。

- 拖摇杆转向，轻推慢飞，满推巡航。拖画面可环视。点一下「收翼」保持低速，再点「展翼」恢复速度，也可以长按临时收翼。短暂松开摇杆会沿原航向滑行，在上升风带里松手稍久会盘旋爬升。拨杆或收翼即可退出盘旋，爬到风带顶端也会恢复滑行。
- 点线和落点圈会显示邮件轨迹。低空接近邮筒时，滑翔翼会自动降速。落点和邮筒都亮绿时可以投递。投偏时落地处会打叉，沿邮筒的回转信标可绕回重投。投递成功后，邮箱掀盖、邮旗升起，果园点亮灯笼并放飞邮筝。
- 每座邮筒旁的青色风旗夹出一条开阔的出航路线。贴近地面的箭头沿缓坡绕过山肩，低飞时可以先顺着箭头拉开距离，再转向下一个目标。
- 测风台要依次穿过两道风环。第二道更高，会随风摆动。完成后风轮开始转动，青色气流会通向一处可用的中脊风带。果园与测风台都恢复后，金色上升气流开放，可以爬升至灯塔环。
- 飞近东岬海鸥并跟飞可带它回巢。西侧拱门附近藏着旧邮差的漂流瓶。航图可打开并标记目标。
- 收翼接近地面可安全着陆并重新起飞。撞上岩体或跌入水面后，等起飞道亮起，再点「再起飞」借短阵风离地。已送达的邮件和已经打开的风道会保留。
- 上升气流、收翼、投递和点亮灯塔有不同的音效。背景音乐和风音在点起飞后通过本地 Web Audio 播放。

桌面使用 WASD 或方向键转向，Shift 收翼，空格操作，M 打开航图。

## 本地运行

从本目录启动 HTTP 服务器，打开 [试玩页](http://127.0.0.1:8784/)。

```sh
python3 -m http.server 8784 --bind 127.0.0.1
```

## 素材

- 树木、石桥、海岸建筑、观测塔和灯塔构件取自 Kenney 的 CC0 模型包。[Nature Kit](https://kenney.nl/assets/nature-kit) · [Castle Kit](https://kenney.nl/assets/castle-kit) · [Pirate Kit](https://kenney.nl/assets/pirate-kit) · [GLB 镜像](https://github.com/Hidencod/tge-assets/tree/main/packs)
- 飞行员采用 KayKit Adventurers 的 Rogue Hooded，CC0 许可。本地许可文件为 [KAYKIT-LICENSE.txt](./assets/KAYKIT-LICENSE.txt)。[角色项目](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0)
- 地形、海面、滑翔翼、风带、风环、灯塔灯光与音效为本项目制作。模型和 Three.js 随目录本地加载。
