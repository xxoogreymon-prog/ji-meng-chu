# 创作参考

## 视觉层次

主色带要有宽窄、笔锋和衰减。四角星给出停顿，短线和碎点衬出速度，空心圈偶尔出现。给近景留出横向摆动的余量。竖构图把主花心放在上半部，底部留给手柄、倒影或文字。参考 [烟花棒](../gallery/sparkler.jpg)、[双点绽放](../gallery/bloom.jpg) 和 [平安果](../gallery/apple.jpg)。

五个模板共用「烟花明暗」。花心太白时先把发光强度 fireLight 调到 0.5–0.8，设为 0 可关闭烟花自带的光晕，仍保留色带、星芒和点圈。想让笔触本身变暗，调本体亮度 inkLight（0.35–1.25，默认 1），透明度和寿命保持不变。「画风」里的 glow 控制全画面柔光，照片也会受影响。平面模板要隐藏一个发射源时把它的 density 设为 0。

## 平面场景

从 examples 中的 config.js 起步。单位为秒，坐标原点在左上角，向右和向下为正。支持下列字段。

| 参数 | 用法 |
| --- | --- |
| width / height / fps / duration / seed | 像素、正整数帧率、秒数和整数随机种子。竖屏可用 1080 × 1920 |
| style | dream-paper 使用原版颗粒和纸纹。soft-glow 柔和干净。photo-blend 降低全局柔光，避免抹去照片细节 |
| grain / fiber / glow / grainSize | 覆盖画布预设。前三项通常 0–1.5，粒径 1–5 像素。照片完全不做全局处理时将前三项设为 0 |
| palette | Candy Dream 是奶黄、湖蓝、珊瑚粉（#FF94A8）、藤紫。Moonlight 偏冷，Champagne 偏金，Sakura 偏粉，Aurora 偏薄荷蓝 |
| sun / aqua / coral / violet | 依次覆盖四个槽位，用 #rrggbb。主笔触抽取比例约 29%、22%、25%、24%，中心与星芒额外偏向 sun 和奶白 |
| background | 指定纯色替换海湾。删除该字段恢复海湾，sky 和 dusk 控制天顶和远空。照片优先于纯色 |
| x / y | 0–1，相对画幅宽高。sway 为摇摆强度，静物设 0 |
| radius / density / fireLight | 半径按短边比例计，常用 .2–.45。密度 0–3，强度 0–2 |
| mode / ignite / life | radial 持续发射，burst 就地绽放，launch 先升空再炸开。ignite 为起始秒，life 为炸开后粒子的最长飞行秒数 |
| period | burst 的重复间隔或 launch 的轮次间隔，至少 .3 秒。单次绽放设为片长以上 |
| angle / spread / gravity | 正右 0°，向上 -90°。发散角 360° 为整圆，90° 可做喷泉。gravity 为末端相对半径的下坠量 |
| ribbonWidth / glintSize | 色带宽度与星芒尺寸倍率 |
| extra | 额外发射源数组，继承主参数并可逐项覆盖，如 [{x:.73,y:.6,ignite:1.3,density:.34,sun:'#ffcbd0'}] |

复制配置后，展开的颜色、颗粒、纸纹和柔光会优先于 palette 和 style。想切换整套预设可以点击网页按钮，或删掉对应展开字段。

### 升空编排

[海湾升空](../examples/launch/config.js) 与 [杯中花火](../examples/cup/config.js) 共用同一条轨迹和绽放算法。先在照片里找出起点，再给空中花心留出半径和下坠空间。以下配置让两颗烟花从同一处相隔 0.4 秒升起。

```js
window.DREAM = {
  scene:'photo', mode:'launch', style:'photo-blend', palette:'Sakura',
  width:1080, height:1440, duration:5, fps:30, seed:325,
  launchX:.5, launchY:.76, x:.5, y:.27, radius:.22,
  ignite:.42, rise:1, trail:1.1, life:1.8, period:2.5,
  shots:[
    {offset:[-.18,.04], hue:'coral'},
    {delay:.4, offset:[.18,0], size:.84, hue:'aqua'}
  ]
};
```

- launchX、launchY 是起点，x、y 是空中花心，单位为画幅比例。普通拖动调花心，按 Shift 拖动调起点。track 和 sway 在发射时采样起点，离弦后轨迹独立。用 window.artwork 绘制手持物时，回调的最后一个参数是当前起点。
- rise 控制升空秒数，trail 控制光尾长度和碎星，设为 0 可关闭飞行尾迹。每发到达后绽放外圈，0.19 秒后再开内圈。发射前约 0.19 秒有预亮。为完整收尾，建议片长至少留到最后一次炸开后 life × lifeScale + 0.4 秒。
- 省略 shots 时从 ignite 开始每隔 period 秒发射。只放一次写 `shots:[{}]`。指定数组时只放列出的各发。每发时间为 ignite + round × period + delay，round 从 0 起，delay 单位为秒。可用 from:[x,y] 固定该发起点，用 offset:[dx,dy] 相对主花心错开位置。固定起点不随拖动改变。
- size、riseScale、lifeScale 分别乘以半径、上升时长和粒子寿命，默认 1。hue 取 sun、aqua、coral、violet，影响上升尾迹与内圈。已有平面作品也能在 extra 中添加 `{mode:'launch', launchX:.4, launchY:.7, x:.5, y:.26, shots:[{}]}`。
- [杯中花火](../gallery/cup.jpg) 的三轮分别为单发、双发、三发。杯面反光和涟漪由 src/cup.js 根据同一份发射表计算。换照片时使用 launch 模板，按新照片设置坐标和遮挡，避免沿用杯口轮廓。

### 跟随自定义物体

track 为按秒升序的 [时间, x 偏移, y 偏移]，在关键点之间线性插值。偏移是相对 x、y 的画幅比例，端点外保持不变。飞出的粒子保留发射时的位置。以下示例可直接替换 bloom 作品的 config.js，让一颗流星带着向左喷出的尾焰飞过夜空。

```js
window.DREAM = {
  scene:'bloom', background:'#171837', palette:'Moonlight', style:'dream-paper',
  width:1080, height:1080, duration:5, fps:30, seed:92,
  x:.22, y:.58, track:[[0,0,0],[2,.28,-.21],[5,.59,-.14]],
  angle:165, spread:60, radius:.22, density:.65, life:.85, gravity:.1
};
window.artwork = {
  front(g,t,c,w,h,[x,y]) {
    g.save();
    g.translate(x,y);
    g.rotate(t*.35);
    g.fillStyle='#fff8cb';
    g.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, r=i%2?17:42;
      g.lineTo(r*Math.sin(a),-r*Math.cos(a));
    }
    g.closePath();
    g.fill();
    g.restore();
  }
};
```

behind 在烟花之前绘制，front 在烟花之后绘制。g 是 Canvas 2D 上下文，短边为 1000 单位，w、h 是同一单位下的画幅尺寸，末项是主发射源的实时坐标。使用给定的 t，避免 Math.random() 和依赖上一帧的状态。window.artwork 写在 window.DREAM 之后，粘贴手调配置时保留这段函数。

### 照片合成

先匹配照片长宽比。图像按 cover 居中裁切，设原图宽高为 W,H，画布为 w,h，缩放 k=max(w/W,h/H)，则原图横坐标 X 对应 x=.5+(X-W/2)*k/w，纵向同理。前景使用与原照片完全对齐的透明 PNG，保留需要遮挡的主体，其余区域透明。没有前景图时可用 front 绘制。选择文件替换图片只影响当前页面，同时解除旧前景遮挡。命令行版用 create 的 --photo 和 --front 固化素材。网页不上传图片。

## 曲面

apple 使用独立的正交相机、果皮材质、弧长采样、前景飞行和入场星芒。调 rays（10–112）、flowTime（1.2–3.1 秒）、interval（.8–2.4 秒）、ribbonWidth、glintRate、dashRate、dotRate、flyRate。点火独立于推镜。focusX/Y 为从中心算起的像素偏移，向上为正。苹果原版按 1242 × 1660 构图，改尺寸需重新检查主体大小和镜头位置。

如需新曲面，复制一份引擎源码再开发。src/scene.js 的 profile 输出三维点，网格列从发射极沿表面指向另一极，measurePaths 按弧长建立 pathProgress，glints.js 依赖相同的规则网格。保持 UV 接缝连续，并同步替换主体材质、遮挡模板、相机焦点和果柄相关逻辑。通用平面发射器没有任意模型自动贴合功能。
