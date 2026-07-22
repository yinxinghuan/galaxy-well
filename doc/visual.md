# Galaxy Well 视觉方向

## 方向

“手指压进一座活星系”。视觉奇观完全来自原作者的 WebGPU 粒子和 Bloom：星盘像一块有弹性的发光织物，被指尖掏空、吸紧、弹开，再自行长回双旋臂。界面必须退到几乎消失，避免科学演示面板遮住星系。

## 原版基线合同

- 源码：`https://github.com/dgreenheck/webgpu-galaxy`，固定 commit `abe17570b5ec6640a10e49f462c64309a7fca7c2`，MIT。
- 保留：75 万星粒、TSL instancedArray、GPU compute 初始化和更新、差速旋转、鼠标力、弹簧恢复、云尘、背景星野、PostProcessing Bloom、原色彩与相机。
- `?baseline=1`：显示原 `#info`、Tweakpane 与原交互；默认模式也必须保留 OrbitControls，只隐藏开发面板。
- 禁止用 Canvas 2D 粒子、视频、静态星系贴图或 CPU 粒子替换原 WebGPU 系统。

## 色彩与材质

- 背景 `#000000`；致密星 `#1885ff`；稀疏星 `#ffb28a`；云尘 `#ffdace`，全部保持上游默认值。
- UI 主色 `rgba(245,246,255,.86)`，弱文字 `.46`；蓄力环为冷白到淡蓝，不增加彩虹或第二套霓虹色。
- release 峰值只把原 Bloom strength 从 .2 推至最大 .62，320 毫秒内回落；不闪白全屏。

## 排版与布局

- 系统等宽字体 `ui-monospace, SFMono-Regular, Menlo, monospace`。
- 左上角安全区标题 `GALAXY WELL`，11 px、字距 .18em；次行 `STUDY 04 / 750K BODY FIELD`，9 px、透明度 .46。
- 底部居中只显示“双指按住星盘”这一条隐藏手势提示，10 px、字距 .14em，首次有效使用后淡出；没有面板、胶囊按钮、设备外框或常驻数字 HUD。
- 指尖蓄力环 54 px，线宽 1.5 px；release 时扩张到 146 px 并淡出。

## 动效与反馈

- 不自动演示单指动作；双指是隐藏交互，用一行文字说明即可。成功接管后，蓄力环始终跟随双指中点并真正驱动星盘空洞。
- 状态转换严格为 charging 1.8 秒、collapse 620 毫秒、release 260 毫秒、recover 2.2 秒。
- release 只改变原 mouse force 和 Bloom；禁止额外碎片、光线爆炸、镜头抖动或屏幕震动。

## 响应式与性能

- 目标尺寸 390×844 和 320×568，星盘应占画面短边至少 1.25 倍，中央亮核不得被标题遮住。
- WebGPU 不可用时显示居中的双语兼容提示，不伪装运行；可用设备沿用 750,000 星粒，若初始化超过 4 秒则将首次生成档降至 400,000，但不改变算法。
- 页面固定全屏、不可滚动；DPR 最大 2，移动端沿原浏览器 WebGPU 能力运行。
- `prefers-reduced-motion` 下 release Bloom 峰值降至 .38；所有模式都不自动演示。

## 反模式

- 不加入分数、倒计时、收集星星或飞船。
- 不把 Tweakpane 改皮后继续留在产品界面。
- 不在星盘上叠加巨大营销标题、按钮、进度卡或手机框。
- 不用“更多粒子特效”补强 release；完成感必须来自已有 75 万颗星的力场反转。
