# 渲染与合成

在 Skill 根目录运行命令。Windows PowerShell 若禁止 npm.ps1，使用 npm.cmd。预览需要支持 WebGL 2 的现代 Chrome 或 Edge。自动渲染需要 Node.js 20+，在可写的 Skill 副本运行一次 npm ci 安装锁定依赖。若没有系统 Edge、Chrome 或 Playwright Chromium，将 CHROME_PATH 指向浏览器可执行文件。视频还需 FFmpeg（含 libx264 和 prores_ks），可用 FFMPEG_PATH 指定。仅打开网页、网页单帧和 ZIP 导出无需这些命令行工具。

```sh
node scripts/render.mjs "PROJECT" --preset preview
node scripts/render.mjs "PROJECT" --preset original
node scripts/render.mjs "PROJECT" --preset master
node scripts/render.mjs "PROJECT" --preset transparent
node scripts/render.mjs "PROJECT" --preset frames --start 0 --count 12 --out "PROJECT/frames"
node scripts/render.mjs "PROJECT" --preset still --alpha --start 36 --out "PROJECT/light.png"
```

- preview 输出长边至多 720 像素的 H.264 MP4。original 使用原尺寸，MP4 宽高须为偶数。竖屏发布先在平面模板设置 1080 × 1920，检查构图。
- master 输出 ProRes 4444 MOV 完整画面。transparent 仅输出平面烟花的透明 ProRes 4444 MOV，排除背景、手柄、绘图钩子，保留 --front 的遮挡。苹果的贴面颜料和果皮一体，使用完整画面。
- frames 输出 PNG 目录。still 输出一帧 PNG。两者可加 --alpha 单独导出平面烟花。网页也能直接导出 PNG 序列 ZIP，长片建议命令行以免浏览器内存不足。
- 总帧数 round(duration × fps)。--start 从 0 计，--count 是帧数。still 默认第 0 帧，通常还未点火。视频通过 PNG 管道逐帧传给 FFmpeg，按配置帧率编码，无音轨。输出默认位于作品目录，以预设命名。已有文件不会覆盖，用 --out 换路径。
- 命令行只读作品文件，忽略浏览器手调缓存。网页「复制配置」后把 window.DREAM 赋值写回 config.js，保留自定义函数。网页「重置」可清除本地覆盖。
- 用 ffprobe 检查帧数、分辨率、帧率和编码。透明片还需看实际 alpha 图，例如 `ffmpeg -i transparent.mov -vf alphaextract -ss 1 -frames:v 1 mask.png`。交付前检查画面没有包含界面，路径、遮挡和点火符合创意。
