# 小满田园

用 Three.js 制作的可交互微缩农场。六畦菜地围着石砌小屋，三只羊在池塘前的草坡上觅食。可以垂钓、替邻居备菜，用换来的种子种下一茬。

## 试玩

需要支持 WebGL 2 的浏览器。项目使用 Node.js 22.12 或更高版本。

```sh
npm ci
npm run dev
```

打开终端显示的本机地址。发布静态文件可运行 `npm run build`，用 HTTP 服务托管 `dist/`。纹理和引擎随游戏提供。

- 点击底部工具，再点菜地、羊或池塘。数字键 1–6 也可以切换工具。
- 在空地播种，浇水后青菜约 17 秒长成。每畦可收 6 株，田地和菜篮会自动保存在当前浏览器。
- 选择「喂羊」点一只羊。选择「赶羊」点池塘前的草地，三只羊会转身靠近。按住牧区拖动可连续引羊，经过的草叶会弯下再弹回；被啃短的草需要更久恢复。
- 选「钓鱼」点池塘抛线，红漂下沉后再点水面即可收竿。错过咬钩可以继续等。
- 点屋旁木箱或「今日委托」查收来信。第一份委托需要 6 株青菜和 1 尾鲫鱼，交付后获得两包樱桃萝卜种子，一包可种一畦。
- 点小屋选择休息到第二天。浇过水的菜会成熟，次日有新委托。日期、库存、种子和交付记录与田地一起保存在当前浏览器。
- 「自动照料」使用本地规则巡视田地和羊群，处理浇水、收割、补种和喂养。
- 拖动旋转，滚轮或双指缩放。右上角的取景框恢复初始视角。

## 美术与参考

小屋、作物、羊和植被由程序建模。幼苗的折叶随成熟度展开，播种与浇水带有短暂的弹性形变。阵风按世界坐标推进，草尖和树叶受风幅度不同。池塘用低分辨率镜面渲染和逐帧波纹呈现倒影。

风效参考 Sucker Punch 对共享阵风的介绍。[PlayStation Blog](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/)

地面、土层、田土、石墙、瓦片和木板采用 Poly Haven 的 CC0 纹理，已转换为本地 WebP。[草地](https://polyhaven.com/a/leafy_grass) · [土层](https://polyhaven.com/a/excavated_soil_wall) · [田土](https://polyhaven.com/a/farm_soil) · [石墙](https://polyhaven.com/a/plaster_stone_wall_02) · [屋瓦](https://polyhaven.com/a/clay_roof_tiles_02) · [木板](https://polyhaven.com/a/wood_planks_grey)
