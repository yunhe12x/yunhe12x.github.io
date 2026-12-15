# 周涵韬 · AI Systems Engineer

[个人主页](https://yunhe12x.github.io/) · [公开简历](https://yunhe12x.github.io/resume/)

本站是静态入口，直接使用 HTML、CSS 和 JavaScript。主页发布在 https://yunhe12x.github.io/。站内文件用相对路径，独立专题使用各自的 Pages 地址。

![个人主页与四个工程入口](assets/portfolio.png)

## 四个工程入口

| 首页锚点 | 主要问题 | 主页面 |
|---|---|---|
| [#training](index.html#training) | 从提交作业到第一次更新，怎样调度集群和验证梯度？ | [GPU 集群与研究作业](https://yunhe12x.github.io/training-systems-fieldnotes/systems/cluster.html) · [训练系统 101](https://yunhe12x.github.io/training-systems-fieldnotes/systems/training-101.html) · [框架源码](https://yunhe12x.github.io/training-systems-fieldnotes/systems/sources.html) |
| [#post-training](index.html#post-training) | 什么样的样本可用于策略更新？ | [击球决策](https://yunhe12x.github.io/post-training-101/?lang=zh#multimodal) · [双臂插接](https://yunhe12x.github.io/post-training-101/?lang=zh#robotics) · [RLPD 源码](https://yunhe12x.github.io/post-training-101/?lang=zh#rlpd) |
| [#inference](index.html#inference) | 动作、输入帧和注意力输出各自怎么验收？ | [美的 VLA 推理 3×](systems/inference/vla.html) · [端侧硬件](systems/inference/index.html#sensor) · [Wavefill](systems/inference/index.html#measure) |
| [#agent-runtime](index.html#agent-runtime) | 检修报告没收到，哪一步能重做？ | [企业智能体案例](https://yunhe12x.github.io/agentic-systems-fieldnotes/#case) · [检修排查](https://yunhe12x.github.io/agentic-systems-fieldnotes/#investigation) |

`#research` 展示论文与开源记录。`#writing` 深链到各专题原文和实验。`#lab` 包括 [Factory](factory/index.html) 与 [Harbor](harbor/index.html) 等个人作品。`#about` 区分任职和合作项目。旧版的 `#capabilities`、`#engineering` 和 `#experience` 由 `assets/main.js` 转到相应位置。

## 维护

- `index.html` 维护首页文案与深链接，`assets/diagrams.js` 绘制四幅等距示意图。正文和导航不依赖绘图脚本。
- `assets/style.css` 定义主题与布局。`assets/main.js` 同步系统主题、菜单和旧链接。
- `resume/index.html` 是独立公开简历，浏览器打印样式按 A4 设计。
- `systems/inference/` 维护推理实验。客户端计时和内核微基准单独计算。每个长度保留四个引擎、每个引擎三轮请求，单位为毫秒。内核记录的单位为微秒。切换 KV 分片的波次图使用独立的数学模型。

### VLA 复算

[VLA 案例](systems/inference/vla.html)中，3 倍加速的比较对象是未开启 `torch.compile` 的原生推理。独立脚本使用构造输入，复算十步动作更新的舍入误差和注意力行覆盖范围。它不读取项目权重，也不测项目加速比。页面直接读取 [vla-data.js](systems/inference/vla-data.js)。

在单独的 Python 3.12 环境中，从本仓库根目录运行前两行即可复算 CPU 实验。后两行还需要兼容的 NVIDIA GPU 和驱动。重新生成的数据先写到临时文件，检查 Python、PyTorch、显卡型号和数值后再决定是否替换页面数据。

```sh
python -m pip install torch==2.8.0
python systems/inference/vla_replay.py
python -m pip install nvidia-cuda-nvrtc-cu12==12.8.93
python systems/inference/vla_replay.py --gpu --output vla-check.js
```

### Wavefill 数据

更新 Wavefill 数据时，在此仓库的同级目录放置 `wavefill/`，从当前仓库运行下列命令。页面直接读取生成的 `measurements.js`，无需下载模型或访问 GPU。

```sh
node systems/inference/import-results.mjs
node systems/inference/import-results.mjs --check
```

数据依据见[同条件 HTTP 实验](https://github.com/yunhe12x/wavefill/blob/main/docs/wavefill/engine-comparison.zh-CN.md)与[内核日志](https://github.com/yunhe12x/wavefill/blob/main/docs/wavefill/results/agent_append_attention.txt)。

## 本地预览

在本仓库使用任意静态 HTTP 服务即可。单独预览时，其他专题链接访问其线上版本。多仓库联调时，从上一级工作区运行 `node portfolio-preview.mjs`，使用终端显示的回环地址。
