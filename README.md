# Château de Lumière / 光之城堡

用 Claude 搭建、以 Three.js 渲染的交互式 3D 微缩庄园。可以在夕阳下登上城堡屋顶，也可以坐上旋转木马，或切换到舞会模式看烟花。建筑、植被和环境音均由代码生成。

**[在线试玩 ↗](https://skylarzzzz.github.io/chateau-de-lumiere/)**

[![夕阳下的光之城堡与微缩花园全景](docs/preview/overview.webp)](https://skylarzzzz.github.io/chateau-de-lumiere/)

## 动态预览

### 夜景 · 第一视角骑木马

![坐在旋转木马上，透过灯串看夜色里的城堡和花园](docs/preview/night-carousel.gif)

| 夕阳 · 屋顶远眺 | 舞会 · 城堡烟花 |
| --- | --- |
| ![镜头从城堡外侧上升到屋顶视角](docs/preview/roof-tour.gif) | ![烟花在夜色中的城堡上方绽放](docs/preview/gala-fireworks.gif) |

## 游览方式

- 拖动环绕庄园，用滚轮或双指缩放。点选场景中的景点，镜头会飞向该景点。
- 用底部导览前往城堡、塔楼、喷泉或玻璃温室。选择「骑木马」体验随木马转动的第一视角。
- 在右上角选择暗景、白天、夕阳或舞会。舞会模式会在城堡上方放烟花。
- 点击右上角胶片图标或按 `T` 开始电影漫游，按 `Esc` 退出。右上角还可以开启环境音、暂停动画或进入全屏。

## 本地运行

安装 Node.js 和 Python 3 后，在项目目录运行以下命令。

```bash
npm ci
npm run build
python -m http.server 5178 --bind 127.0.0.1 --directory dist
```

[打开本地预览](http://127.0.0.1:5178/)

`index.html` 是页面入口，`manor/scene.js` 定义庄园与镜头，`shared/` 提供渲染引擎、几何工具和界面。`build.mjs` 生成 `dist/` 静态站点。

场景灵感来自 Deliane。
