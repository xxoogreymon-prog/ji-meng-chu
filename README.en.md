<h1 align="center">Ji Meng Chu · 寄梦处</h1>

<p align="center">Trace the curves of an apple, light a sparkler by the sea, or launch fireworks from a cup in a photograph.</p>

<p align="center"><a href="README.md">中文</a> · <strong>English</strong> · <a href="SKILL.md">Agent instructions</a> · <a href="references/art.md">Art guide (中文)</a> · <a href="references/render.md">Rendering (中文)</a></p>

<p align="center">
  <img src="gallery/apple.gif" alt="Ribbons of light flow over a rotating apple" width="32%">
  <img src="gallery/sparkler.gif" alt="A sparkler sways above a bay at dusk" width="32%">
  <img src="gallery/cup.gif" alt="Fireworks rise from a cup in a photograph" width="32%">
</p>

**Ji Meng Chu** is an AI agent skill for making illustrated fireworks animations. Describe a scene or supply a photo. Your agent creates an editable web project where you can move the sparks, change the palette and scrub through the animation before rendering a video.

**Try it offline.** Extract the full repository, open `examples/cup/index.html` in Chrome or Edge with WebGL 2 enabled, and press **Home**. The preview and PNG export work without a server or dependency installation. The editor controls are in Chinese.

## Make your first video

### 1 · Set up a project

Send your agent the repository link or ZIP with the prompt below. The agent needs local file access and the ability to run commands. Keep the entire folder together.

```text
Install the Ji Meng Chu skill from the repository link or ZIP I provided.
If local skills are unavailable, clone or extract it and read SKILL.md at the root.

Create a new sparkler project in my workspace. Keep the Candy Dream palette,
paper texture, editable controls, timeline and export tools.
Open the local preview and show me where to find the project and config.js.
Wait for my creative brief.
```

### 2 · Direct the animation

```text
Use the photo I attached as the background for this project.
In launch mode, send two gold sparks up from the center of the bouquet.
Let one burst into a pink firework in the upper left and the other open
on the right 0.4 seconds later. Keep the face clear and preserve the
colors in the photograph. Give me a six-second editable preview.
```

![Preview with a sparkler over the bay and controls for color, brightness, size and timing](gallery/studio.jpg)

- **Position**　In the launch template, Shift-drag to move the launch point. Drag normally to position the burst. The cup example anchors each launch to the water.
- **Light**　Reduce 发光强度 to soften the halo. Reduce 本体亮度 to dim the strokes while preserving opacity.
- **Playback**　Space toggles playback. The arrow keys step through frames. Double-click a slider to reset it, or use 重置 to clear this project's overrides.

### 3 · Save your settings and render

Click **复制配置** (Copy config) after adjusting the preview. Paste the settings alongside this prompt. The browser saves local changes separately from the files that the renderer reads. If you selected a new photo in the editor, supply that file too.

```text
Save the window.DREAM settings I pasted into config.js. Preserve my custom
drawing functions. Check that the project includes the photo in the preview.
Inspect a frame during ascent and another at the burst, then render an MP4
with the original preset at the configured resolution, frame rate and duration.
Verify those properties and return the video and the editable project.
```

## Seven starting points

Each link opens the example configuration. Run the example by opening its local `index.html`.

| Template | Scene | Try this |
| --- | --- | --- |
| [cup](examples/cup/config.js) | A photographic composite | Adjust the ripples and timing of three volleys |
| [launch](examples/launch/config.js) | A rising spark followed by an aerial burst | Position the launch and burst separately on your photo |
| [photo](examples/photo/config.js) | Fireworks on a still image | Select a photo and click to place the emitter |
| [sparkler](examples/sparkler/config.js) | A moving handheld sparkler | Switch to the Sakura palette |
| [apple](examples/apple/config.js) | A 3D surface with an orbiting camera | Adjust ribbon width and foreground stars |
| [bloom](examples/bloom/config.js) | Two staggered bursts | Change the delay, size and spread |
| [meteor](examples/meteor/config.js) | A hand-drawn star on a custom path | Edit the keyframes in track |

## Command line

Run these commands from the repository root with Node.js 20+. Pick one example and use a new output directory. The prebuilt engine is included.

```sh
node scripts/create.mjs cup ../my-cup
node scripts/create.mjs launch ../my-sky
node scripts/create.mjs launch ../my-photo --photo "./flower.jpg"
```

For a cutout that sits in front of the sparks, add `--front "./cutout.png"` to the photo command. Match the cutout dimensions to the original photo. Use launchX and launchY for the starting point and x and y for the burst. All coordinates are fractions of the frame measured from the top left.

To render the cup example, install Chrome or Edge and FFmpeg, then run the following. The video is written to `../my-cup/original.mp4`. In Windows PowerShell you can use `npm.cmd`.

```sh
npm ci
node scripts/render.mjs ../my-cup --preset original
```

| Output | Preset |
| --- | --- |
| Small preview or full-size H.264 MP4 | `preview` or `original` |
| ProRes 4444 MOV or transparent fireworks MOV | `master` or `transparent` |
| Single PNG or PNG sequence | `still` or `frames`, with optional `--alpha` for flat scenes |

Videos are silent. The 3D apple renders as a complete scene only. Use `--out` to select a new path if a file already exists. Frame numbers start at zero. Use `--start 60 --count 30` for a short test. Set CHROME_PATH or FFMPEG_PATH to the executable if needed.

## Customization

Edit the project's `config.js` to change the scene. See [the art guide](references/art.md) for code samples. After changing the engine, run `npm run build` and `npm test`. Use `npm run gallery` to render the previews and `npm run bundle` to package the skill. Existing projects keep their copy of the engine.

## License and photographs

The code and documentation use the [MIT License](LICENSE). The bundled Three.js and fflate libraries retain their [third-party notices](THIRD-PARTY.txt).

The original cup photograph and previews containing it are excluded from the MIT license. The project stores complete files supplied via `--photo` and `--front` in `media.js`. Check the embedded assets and their permissions before sharing a project.
