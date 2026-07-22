# Galaxy Well 需求文档

## 1. Overview

Galaxy Well 是一个 6–10 秒完成一次的单指宇宙感官玩具：玩家按住星盘制造空洞，松手后 75 万颗 GPU 星粒先向指尖坍缩、再发生一次短促释放，并由原始弹簧力恢复成旋臂星系。

## 2. Visual Design

基线必须直接建立在 `dgreenheck/webgpu-galaxy@abe17570b5ec6640a10e49f462c64309a7fca7c2` 的 MIT 源码上，保留 75 万颗 TSL/WebGPU 星粒、5000 片云尘、球形背景星野、蓝色致密区、暖橙稀疏区、60° 相机、原始 Bloom 和差速旋转。默认模式隐藏 Tweakpane、FPS 面板和 Emoji，只保留左上角小标题、底部单句动词提示、指尖周围的蓄力环与 Google Material `touch_app` 幽灵手指。`?baseline=1` 保留原版信息面板、Tweakpane 和自由参数调试。

## 3. Game Mechanics

- 基线星数为 750,000，星系半径 13、厚度 3、双旋臂、旋臂宽度 2.25、随机度 1.8、粒径 0.06；云尘 5,000，Bloom 强度 0.2。
- `idle`：原差速旋转与弹簧回归持续运行，鼠标力关闭。
- `charging`：按住后使用原 `applyMouseForce()`，力强度从 7 线性升至 11，作用半径从 6 升至 10；1.8 秒蓄满，但玩家 0.45 秒后即可松手触发弱版本。
- `collapse`：松手后把同一 `mouseForce` uniform 设为 `-10 - 12×charge`，作用半径为 `9 + 7×charge`，持续 620 毫秒，使附近星粒向最后指针位置坍缩。
- `release`：随后把 `mouseForce` 设为 `18 + 18×charge`，持续 260 毫秒；不创建新粒子，只释放已被吸入的原星粒与云尘。
- `recover`：鼠标力关闭，沿用原星粒 2.0 和云尘 1.0 的弹簧强度恢复，持续 2.2 秒后回到 `idle`。
- 首次 1.1 秒无输入后，幽灵手指在星盘右下象限按住 1.35 秒并松开；演示必须真正改变 GPU uniform 并产生坍缩/释放，首次真实按下立即取消。

## 4. Controls

- Pointer / Touch：`pointerdown` 开始蓄力，`pointermove` 移动引力井，`pointerup/pointercancel` 触发坍缩与释放。
- Mouse：默认模式禁用 OrbitControls，避免拖拽相机和制造引力井冲突；`?baseline=1` 恢复原 OrbitControls。
- Keyboard：按住 `Space` 在屏幕中心蓄力，松开触发完整闭环。
- 页面使用 `touch-action:none`；DOM UI 不拦截指针。

## 5. Win / Lose Conditions

没有失败状态。按住至少 450 毫秒并松开即视为完成一次事件，底部提示依次显示“保持引力 / HOLD GRAVITY”“正在坍缩 / COLLAPSING”“释放 / RELEASE”“星系复原 / REFORMING”。恢复结束自动归零，可无限重玩；蓄力不足 450 毫秒仅产生原版即时排斥，不进入结算事件。

## 6. Sound Effects

- 首次按下：68 Hz 正弦波，音量 0.012，时长 120 毫秒。
- 蓄满：150 Hz 三角波，音量 0.009，时长 80 毫秒，仅播放一次。
- 坍缩开始：95→48 Hz 下滑正弦，音量 0.018，时长 620 毫秒。
- 释放：48→720 Hz 上滑正弦叠加 180 Hz 三角波，音量分别为 0.018/0.010，时长 300 毫秒。
- 恢复无声；AudioContext 只在真实用户手势后创建，幽灵演示静音。

