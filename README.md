<h1 align="center">寄梦处 · Ji Meng Chu</h1>

<p align="center">让烟花沿着苹果弧面流动，跟着手里的烟花棒摇摆，或从照片里的水杯升起。</p>

<p align="center"><strong>中文</strong> · <a href="README.en.md">English</a> · <a href="SKILL.md">Agent 指南</a> · <a href="references/art.md">创作参考</a> · <a href="references/render.md">视频导出</a></p>

<p align="center">
  <img src="gallery/apple.gif" alt="平安果抛入，镜头推近，彩色光束沿果皮流动" width="32%">
  <img src="gallery/sparkler.gif" alt="暮色海湾边，一支系着丝带的烟花棒在闪烁" width="32%">
  <img src="gallery/cup.gif" alt="水面泛起涟漪，三颗火星从照片里的杯中升空绽放" width="32%">
</p>

**寄梦处** 是一个创作烟花动画的 AI Agent Skill。把想法和照片交给 Agent，得到一份可以继续修改的网页。拖动花心、切换色板、逐帧查看，再导出视频或透明烟花素材。

**想先看效果？** 下载并解压整个仓库，用支持 WebGL 2 的 Chrome 或 Edge 打开 `examples/cup/index.html`，按 **Home** 从头播放。预览和网页导出 PNG 都可以离线使用。

## 从一句话到第一支视频

### 1 · 安装并打开预览

把本仓库的链接或 ZIP 连同下面这段话交给能读写本地文件、运行命令的 Agent。支持本地 Skill 的工具可以加载整个 `ji-meng-chu` 文件夹。也可以直接让 Agent 读取根目录的 [SKILL.md](SKILL.md)。

```text
请用我提供的仓库链接或 ZIP 安装「寄梦处」Skill，保留整个目录。
如果当前工具不支持安装 Skill，就在本地解压或克隆，读取根目录的 SKILL.md。

用 sparkler 模板在我的工作区新建独立项目，保留 Candy Dream 配色、
纸纹画布、实时调参面板、时间轴和导出功能。
打开本地预览，告诉我项目和配置文件在哪里，等我给出创意。
```

### 2 · 给出创意，手调画面

```text
请在刚才的项目里，把场景换成我上传的照片。
用 launch 模式让金色火星从花束中心升起，拖着细小的星光，
先在左上方炸开一朵粉色烟花，0.4 秒后再在右边开一朵。
保留照片原来的颜色，避开人物的脸。做成 6 秒，给我可调参预览。
```

![寄梦处调参界面，左侧预览海湾烟花棒，右侧可调整亮度、半径、密度和色板](gallery/studio.jpg)

- **定位**　升空模板里，按住 Shift 拖动设置起点，直接拖动设置炸开位置。《杯中花火》的起点固定在水面。
- **调光**　花心太白时先调低「发光强度」。要压暗彩线，调低「本体亮度」，笔触仍保持原来的不透明度。
- **看节奏**　空格播放或暂停，左右键逐帧，双击滑轨还原单项。「重置」清除当前项目的手调值。

### 3 · 保存手调结果，导出成片

**手调后先点「复制配置」**，把复制的内容和下面这条指令一起发给 Agent。网页会在当前浏览器保留手调值，命令行渲染读取项目文件。若在网页临时换了照片，也请把照片交给 Agent。

```text
请将我粘贴的 window.DREAM 写回当前项目的 config.js，保留自定义绘图函数。
确认使用的是预览里的照片，按当前尺寸、帧率和时长逐帧渲染。
先检查升空和绽放两帧，再用 original 预设导出不含界面的 MP4。
核对分辨率、帧率和时长，交付视频和可继续编辑的项目。
```

## 七个起点

点击名称可查看配置。要运行示例，请在本地打开对应文件夹里的 `index.html`。

| 模板 | 适合的创意 | 可以试试 |
| --- | --- | --- |
| [cup · 杯中花火](examples/cup/config.js) | 实拍照片与动画合成 | 调水面涟漪和三轮烟花的间隔 |
| [launch · 海湾升空](examples/launch/config.js) | 从一个物体升起，在另一个位置绽放 | 换成自己的照片，分别定位起点与花心 |
| [photo · 照片烟花](examples/photo/config.js) | 在花蕊、手心等位置直接绽放 | 选择照片，点击画面定位 |
| [sparkler · 海湾烟花棒](examples/sparkler/config.js) | 持续喷射，跟随物体移动 | 把色板换成 Sakura |
| [apple · 平安果](examples/apple/config.js) | 立体曲面上的流光与推镜 | 调整色带宽度和迎面飞来的星芒 |
| [bloom · 双点绽放](examples/bloom/config.js) | 多处错时绽放 | 改变两朵烟花的大小、角度和时间差 |
| [meteor · 粉色流星](examples/meteor/config.js) | 自绘主体与运动路径 | 改写星星飞过的弧线 |

## 用命令行创作

在仓库根目录运行。**创建项目**需要 Node.js 20+，预编译引擎已随包提供。下面任选一条，作品目录须为新目录。

```sh
node scripts/create.mjs cup ../my-cup
node scripts/create.mjs launch ../my-sky
node scripts/create.mjs launch ../my-photo --photo "./flower.jpg"
```

**渲染视频**需要 Chrome 或 Edge、FFmpeg 和项目依赖。下面以第一条创建的项目为例，输出为 `../my-cup/original.mp4`。Windows PowerShell 如限制脚本执行，可用 `npm.cmd`。

```sh
npm ci
node scripts/render.mjs ../my-cup --preset original
```

| 需要的文件 | 预设 |
| --- | --- |
| 快速预览、原尺寸 MP4 | `preview`、`original` |
| 高清后期母版、透明烟花 MOV | `master`、`transparent` |
| 单帧、PNG 序列 | `still`、`frames`，平面场景可加 `--alpha` |

导出为无声视频。平安果只能导出完整画面。已有文件会保留，重新渲染时用 `--out` 指定新路径。详见[渲染与合成](references/render.md)。

## 继续创作

[创作参考](references/art.md) 里有配色、遮挡、多轮升空和自定义轨迹的代码。新作品优先编辑自己的 `config.js`。修改引擎源码后运行 `npm run build` 和 `npm test`。运行 `npm run gallery` 更新画廊，`npm run bundle` 打包 Skill。已创建的作品保留原有引擎版本。

## 许可与照片

项目代码和文档采用 [MIT 许可证](LICENSE)。随包分发的 Three.js 和 fflate 保留[第三方许可声明](THIRD-PARTY.txt)。

《杯中花火》的原始照片及含该照片的预览图单独保留权利，不在代码的 MIT 授权范围内。通过 `--photo` 和 `--front` 导入的素材会以完整数据写进作品的 `media.js`。分享前请检查该文件和素材授权。
