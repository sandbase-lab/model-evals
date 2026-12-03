[English](README.md) | 中文

# 3D 同题对比

10 个 3D 交互 Skill。MiniMax M4、Claude Opus 5.5、Gemini 4 Argon 拿到同一个 Skill 包和同一份需求。

交付：MiniMax M4 10/10，Claude Opus 5.5 10/10，Gemini 4 Argon 9/10。

| 对比 | 前者胜 | 平 | 后者胜 |
|---|---|---|---|
| MiniMax M4 vs Claude Opus 5.5 | 24 | 7 | 9 |
| MiniMax M4 vs Gemini 4 Argon | 18 | 5 | 13 |
| Claude Opus 5.5 vs Gemini 4 Argon | 9 | 9 | 18 |

两个评委（GPT-6.2 Sol 和 Grok 4.7），每组按正反两个顺序各判一次。MiniMax M4 明显胜过 Opus；对 Argon 略占上风，两个评委看法不一（GPT 8 比 8，Grok 10 比 5）。

| 平均分（1 到 10） | 完成度 | 视觉 | 动态 | 符合 Skill |
|---|---|---|---|---|
| MiniMax M4 | 8.74 | 8.46 | 7.28 | 8.26 |
| Claude Opus 5.5 | 8.54 | 8.17 | 7.29 | 7.99 |
| Gemini 4 Argon | 8.51 | 8.31 | 7.01 | 8.11 |

| 费用和耗时 | 总费用 | 每个 Skill | 耗时中位数（分钟） |
|---|---|---|---|
| MiniMax M4 | $2.94 | $0.29 | 14 |
| Claude Opus 5.5 | $31.78 | $3.18 | 14 |
| Gemini 4 Argon | $18.17 | $1.65 | 5 |

**评委可靠性。** 同一件成品和自己比，8 次里 7 次判平。两个评委的判定一致率 54%，交换顺序后胜者不变的比例 73%。看总的倾向，不要拿单个 Skill 下结论。

**注意。** 每个 Skill 的模板定死了场景，所以三家成品很像，很多结果很接近。Argon 交付的是完整的单文件页面，但跳过了 Skill 自带的检查。Opus 和 Argon 的费用是账单总额除以任务数。样本小，只有 10 个 Skill。

文件：`summary.json`、`overview.jpg`（每行一个 Skill，依次为 MiniMax M4、Opus、Argon）、`works/<模型>/<skill>/`。MiniMax M4 的作品在 `../../works/interactive-3d/<skill>/default/`。
