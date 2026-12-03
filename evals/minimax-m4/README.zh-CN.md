[English](README.md) | 中文

# MiniMax M4 评测

2026 年 12 月在 [SandBase](https://www.sandbase.ai) 上测试，测试时模型尚未发布（用的是预发布 ID，正式发布为 `minimax/minimax-m4`）。这里所有作品都是模型原始输出，未经人工修改。

在线浏览和挑选作品：https://sandbase-lab.github.io/model-evals/showcase/minimax-m4/  
完整评测文章：[report/MiniMax-M4-评测.md](report/MiniMax-M4-评测.md)

## 结果

**在 SandBase Agents 上跑 Skill。** 给模型一个已发布的 Skill 和一份通用需求，模型按 Skill 的流程和检查做完，交付一件成品。

| 配置 | 交付 / 启动 | 单件费用中位数 | 耗时中位数 |
|---|---|---|---|
| 默认推理强度 | 206 / 291 | $0.43 | 23 分钟 |
| max 推理强度 | 33 / 40 | $0.40 | 20 分钟 |
| max 推理强度，指定主题 | 48 / 64 | $0.59 | 23 分钟 |

**单文件创作（直接调 API）。** 默认推理强度、输出上限 32K 时，4 道 SVG 绘画和 4 个网页应用一个都没交出来，全部输出都花在了推理上。max 推理强度、上限 128K 时，8 道全部交付，每道用 4 万到 12.9 万 token。长篇创作类输出大约需要 128K 的输出空间。

**对比评测**

| | 结果 |
|---|---|
| [3D 同题对比](comparisons/3d-head-to-head/README.zh-CN.md) | 同样 10 个 Skill、同一份需求。M4 对 Claude Opus 5.5 是 24 胜 7 平 9 负，对 Gemini 4 Argon 是 18 胜 5 平 13 负，费用约为两者的 1/11 和 1/6 |
| [与官方参考作品对比](comparisons/vs-reference/README.zh-CN.md) | 195 个 Skill 里，M4 的成品有 131 个被评委认为好于官方示例，15 个打平 |
| [核心补测](comparisons/core-evals/README.zh-CN.md) | high 推理强度和 max 正确率一样，token 只用约 73%；工具调用 26/26；70 万 token 输入下 4 个针全部找到 |
| [文本竞技场](comparisons/text-arena/README.zh-CN.md) | 10 道开放题，40 场里 Opus 胜 31、M4 胜 23、Argon 胜 6 |
| [速度](comparisons/speed/README.zh-CN.md) | 首字延迟中位数 2.2 秒，输出 87 token/秒 |

评委是大模型（GPT-6.2 Sol，加上 Grok 4.7 或 Gemini 4 Argon）。各对比的 README 里写了评委一致率和噪声对照。

## 目录

- `works/<方向>/<Skill>/<版本>/`：成品（`index.html` 或 `drawing.svg`）、`preview.mp4`、封面，以及记录耗时、token 和费用的 `info.json`。版本有：`default`（默认）、`max`、`max-example-<n>`（指定主题）、`launch-brief`（发布主题），SVG 和网页应用另有 `low` 和 `max-128k`。
- `comparisons/<主题>/`：说明、`summary.json`，以及参与对比的其他模型的作品。
- `data/results.json`：每个启动的任务一行，没交付的也在里面。
- `report/`：最终版评测文章（Markdown、HTML、PDF）。

费用按标价计算：每百万 token 输入 $0.80、缓存输入 $0.05、输出 $3.10。原画质视频：每件作品的 `info.json` 里有 `original_video` 链接，放在 `static.sandbase.ai`；完整清单见 `data/original-videos.json`。
