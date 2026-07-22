# Galaxy Well 技术文档

## 1. 技术栈

- Vite 5.4.21，原生 JavaScript ES Modules。
- Three.js 0.181.1 的 `WebGPURenderer`、TSL 与 GPU Compute；Tweakpane 4.0.5 仅用于原版基线模式。
- 750,000 个星粒使用 `instancedArray` 储存位置、原始位置、速度与密度，5,000 个云尘实例使用同一套 GPU 力场。
- Three.js `PostProcessing` 与 TSL `BloomNode` 负责原版辉光；Web Audio API 提供用户手势后的轻量合成音效。

## 2. 目录结构

- `main.js`：创建原版场景、相机、WebGPU 渲染器、GPU 星系、Bloom、基线面板与主循环。
- `galaxy.js`：上游 GPU 星粒和云尘的初始化、差速旋转、鼠标力与弹簧恢复计算。
- `helpers.js`：上游 TSL hash、旋转、鼠标力和弹簧力函数。
- `ui.js`：上游 Tweakpane 参数面板，仅在 `?baseline=1` 中实例化。
- `experience.js`：产品模式的指针输入、幽灵演示、状态机、双语提示和音频反馈。
- `styles.css`：原版面板样式与产品模式的极简标题、引力环、Material 幽灵手指和兼容提示。
- `public/cloud.png`：上游云尘纹理；`public/poster.png` 为发布海报。
- `doc/`：需求、视觉与技术文档；`THIRD_PARTY_NOTICES.md` 记录上游来源和许可证。

## 3. 核心模块

`main.js` 读取 `?baseline=1` 选择模式。基线模式保留原作 OrbitControls、鼠标排斥、FPS 面板与 Tweakpane；产品模式禁用相机拖拽并创建 `GalaxyWellExperience`。每一帧体验状态机只返回 `active / force / radius / bloom`，主循环把它们写回原作 uniform，再调用未替换的 `GalaxySimulation.update()`。

体验状态依次为 `idle → charging → collapse → release → recover → idle`。`charging` 使用原正向鼠标力；`collapse` 仅把同一个 `mouseForce` 设为负值；`release` 再切回较强正值；`recover` 关闭鼠标力并让原弹簧计算完成复原。幽灵手指必须等 `renderer.init()` 和首次 GPU 初始化完成后才启动，所以演示画面与实际效果同步。

屏幕坐标通过 Three.js Raycaster 投射到 y=0 的星系平面。移动端 DPR 上限为 2，页面固定全屏、无滚动。WebGPU 初始化最多重试 3 次，仍失败才显示双语兼容提示。音频只在真实 Pointer 或 Space 手势后创建，自动演示保持静音。语言优先读取 `localStorage.game_locale`，否则按浏览器语言选择 zh/en。

## 4. 扩展点

- 改交互时序、力强度、作用半径或音效：编辑 `experience.js`。
- 调星数、旋臂、颜色、云尘和 Bloom 默认值：编辑 `main.js` 的 `config`；修改原始 GPU 算法则编辑 `galaxy.js` / `helpers.js`。
- 调标题、提示、引力环或幽灵手指：编辑 `index.html` 与 `styles.css`。
- 增加保存、统计或平台接口：在 `experience.js` 的 `finishCharge()` 和状态转移处发事件，不要阻塞第一层 GPU 反馈。
- 对照上游：访问 `?baseline=1`，不得删除此模式或用产品参数覆盖原版默认值。

