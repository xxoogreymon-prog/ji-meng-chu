---
name: ji-meng-chu
description: 用「寄梦处」创作可调参的梦幻烟花动画、照片烟花合成、杯中花火、从物体升空再炸开的烟花、烟花棒、曲面流光和透明烟花素材，输出 HTML、PNG 序列、MP4 或 ProRes MOV。Use for illustrated fireworks, rising rockets with timed aerial bursts, sparklers and photo overlays.
---

# 寄梦处

先从创意中找出点火的位置、运动和前后遮挡。把发射点绑定在有意义的地方，例如花蕊、指尖或笔画的末端。保留主体轮廓和留白。没有额外要求时，选一个主花心，配少量异色点缀，先看一帧再定亮度。

## 开始创作

下列命令从本 Skill 根目录执行。把 PROJECT 换成用户工作区中新建的作品目录的绝对路径。含空格的路径加引号。使用 Node.js 20+。预编译引擎随包提供，创建与网页预览无需安装依赖。

```sh
node scripts/create.mjs sparkler "PROJECT"
```

按场景替换 sparkler，只执行所选的一条。目录已存在时直接编辑其中的 config.js 或选择新的目录。

- sparkler 是带丝带的移动烟花棒与暮色海湾。适合从零创作。
- bloom 是深色背景上的错时绽放。可改成持续放射，或接入自己的物体、路径与多发射点。
- meteor 是一颗自绘的星星，沿弧线飞行并拖出粉色尾焰。参考其中的 track 和 window.artwork 实现新物体。
- cup 是 [《杯中花火》](examples/cup/config.js) 照片合成示例。直接创建可复现原图上的三轮六发、水面反光、涟漪和暮色。水面轮廓只匹配随附的杯子照片。
- launch 用于从物体升起、拖尾、再在空中炸开的烟花。新照片用 `node scripts/create.mjs launch "PROJECT" --photo "IMAGE.jpg"`。无照片时默认用海湾夜景。按 [升空编排](references/art.md#升空编排) 分别定位起点和花心，设定发射时间和上升时长。要在现有平面场景中复用，设置 `mode:'launch'`。
- photo 用 `node scripts/create.mjs photo "PROJECT" --photo "IMAGE.jpg"` 内嵌本地照片。可追加 `--front "CUTOUT.png"` 使手、花瓣等前景遮挡烟花。无素材时提供可选图模板，明确海湾是占位图。
- apple 是平安果的正交 3D 镜头与曲面烟花。保留模板完整参数。其他三维形状需要适配曲面，见 [创作参考](references/art.md)。

在 PROJECT/config.js 编辑 window.DREAM。使用 [创作参考](references/art.md) 选择画布、配色、发射方式和轨迹。新主体优先用作品内的 window.artwork 绘制，保留预设引擎。照片坐标以居中裁切后的最终画面为准。交付涉及照片时注意 media.js 含原图数据，不把个人素材放进公共仓库。

## 看效果与交付

双击作品 index.html 可实时调参。检查点火前、最亮帧和结尾，尤其注意过曝、脱离发射源和遮挡错误。升空模式还要在飞行中段和抵达时检查尾迹是否与花心衔接。固定 seed，在相同帧率下比较同一帧。浏览器手调需用「复制配置」写回 config.js 才影响命令行。

需要自动出图或视频时读 [渲染说明](references/render.md)。先用 still 在实际帧号检查，再按用户指定尺寸、时长和格式合成。示例命令如下。

```sh
node scripts/render.mjs "PROJECT" --preset still --start 30 --out "PROJECT/check.png"
node scripts/render.mjs "PROJECT" --preset original --out "PROJECT/movie.mp4"
```

交付可编辑目录、预览入口和请求的成片，说明实际验证的尺寸、帧率、时长和任何缺失素材。
