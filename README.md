# 寄梦处 · Ji Meng Chu

把一点烟花放在苹果的梗洼、丝带上方，或某张照片里。给 AI Agent 一句创意，得到一份能逐帧修改的动画。

<p>
  <img src="gallery/apple.jpg" alt="平安果曲面烟花" width="32%">
  <img src="gallery/sparkler.jpg" alt="海湾烟花棒" width="32%">
  <img src="gallery/cup.jpg" alt="杯中花火照片合成" width="32%">
</p>

## 先看效果

下载整个仓库，在本地用 Chrome 或 Edge 打开任意示例的 index.html。无需启动服务器。浏览器需支持 WebGL 2。空格播放，方向键逐帧，Home 从头播放。右侧可改运动、画风和烟花，双击滑轨重置单项。

| 作品 | 本地入口 | 可以试试 |
| --- | --- | --- |
| 平安果 | [apple](examples/apple/index.html) | 点「01 抛入」，看相机推近后，光束沿果皮流向背面 |
| 海湾烟花棒 | [sparkler](examples/sparkler/index.html) | 拖动花心，看它和棒尖一起移动，试试 Sakura 色板 |
| 照片烟花 | [photo](examples/photo/index.html) | 选一张照片替换海湾，点击照片设置发射点 |
| 杯中花火 | [cup](examples/cup/index.html) | 水面泛起涟漪，火星分三轮升空炸开，拖动调整花心 |
| 海湾升空 | [launch](examples/launch/index.html) | 按 Shift 拖动设置起点，普通拖动设置炸开位置 |
| 双点绽放 | [bloom](examples/bloom/index.html) | 调整点火时刻、周期、方向与发散角 |
| 粉色流星 | [meteor](examples/meteor/index.html) | 自定义主体沿弧线飞行，把尾焰换成月光色 |

「烟花」里的「发光强度」单独调节烟花周围的光晕，调到零也能看见彩色笔触。「本体亮度」改变笔触颜色的明暗，保持原来的不透明度。若使用早期配置，原来的 fireLight 现在控制发光强度。

## 交给 Agent

仓库根目录就是一个完整的 Skill。克隆或解压到名为 `ji-meng-chu` 的文件夹，保留所有子目录。支持本地 Skill 的 Agent 可按其加载方式安装整个文件夹。例如 Codex 可放在用户的 `~/.codex/skills/ji-meng-chu/` 下。其他能读取文件并运行 Node.js 的 Agent 可直接指定 [SKILL.md](SKILL.md) 的本地路径，无需自动发现。

> 请用 $ji-meng-chu，让金色烟花从照片里花束的中央绽放，别遮住手指。给我 6 秒竖版 MP4 和可以继续改颜色的网页。

> 阅读这个目录里的 SKILL.md，做一颗横穿夜空的流星，沿途留下粉色星芒。带一点纸纹，给我一个透明的烟花图层。

## 自己动手

在仓库根目录用 Node.js 20+ 创建一个新目录。下列命令任选一条，带 --photo 的命令需要替换实际照片路径。

```sh
node scripts/create.mjs sparkler ./my-sparkler
node scripts/create.mjs photo ./my-photo --photo "./flower.jpg"
node scripts/create.mjs cup ./my-cup
node scripts/create.mjs launch ./my-sky
node scripts/create.mjs launch ./my-launch --photo "./rooftop.jpg"
```

打开新目录里的 index.html。修改 config.js 后刷新。网页手调会保存在当前浏览器中，点「重置」回到文件版本。「复制配置」可将手调值写回配置，粘贴时保留自己添加的 window.artwork 函数。网页选图仅当前页面有效。通过 --photo 导入的照片保存在作品的 media.js 内，分享作品时留意原图隐私。

**在其他作品中复用升空效果**时，可把平面场景的 mode 设为 launch。launchX、launchY 决定起点，x、y 决定炸开位置。上升时长、光尾长度和轮次间隔在「运动」面板里调整。[升空编排](references/art.md#升空编排) 说明如何从多个起点错时发射。

网页可以直接下载 PNG 或序列 ZIP。要自动导出视频，准备好 Chrome 或 Edge 和 FFmpeg，在仓库根目录执行以下命令。

```sh
npm ci
node scripts/render.mjs ./my-sparkler --preset original
```

输出 ./my-sparkler/original.mp4。其他预设包含静帧、PNG 序列、预览 MP4、ProRes 4444，以及平面烟花透明 MOV。用 [渲染说明](references/render.md) 查看选项。覆盖同名文件会被拒绝。

## 如何扩展

- [创作参考](references/art.md) 包含色板、纸纹、照片裁切、轨迹、自定义绘图和曲面说明。
- src/bloom.js 负责平面发射源与配色。src/harbor.js 绘制海湾和烟花棒。
- src/launch.js 负责起飞、拖尾、升空和双层绽放。src/cup.js 负责杯中照片的水面反光、涟漪与暮色。
- src/scene.js、fireworks.js、glints.js 和 flyby.js 负责苹果曲面、星芒与迎面飞行。
- src/canvas.js 和 paint.js 在两个场景共用同一套纸纹与柔光处理。
- 修改源码后执行 `npm run build`，然后 `npm test`。运行 `node scripts/gallery.mjs` 可重绘画廊。已经创建的作品保留当时的 studio.js 版本。

本仓库附带预编译的 Three.js 与 fflate，相关声明见 [THIRD-PARTY.txt](THIRD-PARTY.txt)。仓库包含《杯中花火》示例照片与预览图。FFmpeg、浏览器和使用者自行导入的照片不随包分发。
